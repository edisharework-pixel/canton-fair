import { db } from './database';
import { readFile, getPhotoPath } from './filesystem';
import type { FullRecord } from './database';

export const generateHTMLReport = async (
  onProgress?: (msg: string) => void,
): Promise<string> => {
  onProgress?.('기록 로딩 중...');
  const records = await db.records.orderBy('date').reverse().toArray();
  const allPhotos = await db.photos.toArray();
  const allClips = await db.voiceClips.toArray();

  const fullRecords: FullRecord[] = records.map((r) => ({
    ...r,
    photos: allPhotos.filter((p) => p.recordId === r.id),
    voiceClips: allClips.filter((c) => c.recordId === r.id),
  }));

  onProgress?.(`사진 ${allPhotos.length}장 로딩 중...`);
  const photoDataMap = new Map<string, string>();
  for (const photo of allPhotos) {
    try {
      const base64 = await readFile(getPhotoPath(photo.id));
      photoDataMap.set(photo.id, base64);
    } catch {}
  }

  onProgress?.('HTML 생성 중...');
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const recordCards = fullRecords.map((r) => {
    const photos = r.photos.map((p) => {
      const data = photoDataMap.get(p.id);
      if (!data) return '';
      const filename = p.filename || `${p.id}.jpg`;
      return `<div class="photo-item">
        <img src="data:image/jpeg;base64,${data}" alt="${esc(filename)}" loading="lazy" onclick="openViewer(this.src, '${esc(filename)}')" />
        <div class="photo-overlay">
          <span class="photo-label">${esc(filename)}</span>
          <a class="photo-download" href="data:image/jpeg;base64,${data}" download="${esc(filename)}">💾</a>
        </div>
      </div>`;
    }).filter(Boolean).join('');

    const tags = (r.tags ?? '').split(',').filter(Boolean).map(
      (t) => `<span class="tag">${esc(t.trim())}</span>`
    ).join('');

    const fields = [
      { label: '부스번호', value: r.booth },
      { label: '담당자', value: r.contact },
      { label: '전화', value: r.phone, link: `tel:${r.phone}` },
      { label: '이메일', value: r.email, link: `mailto:${r.email}` },
      { label: '위챗', value: r.wechat },
      { label: '웹사이트', value: r.website, link: r.website?.startsWith('http') ? r.website : `https://${r.website}` },
      { label: '주소', value: r.address },
      { label: '카탈로그', value: r.catalogUrl ?? '', link: (r.catalogUrl ?? '').startsWith('http') ? r.catalogUrl : `https://${r.catalogUrl ?? ''}` },
      { label: '취급 제품', value: r.products },
      { label: '메모', value: r.memo },
    ].filter((f) => f.value).map((f) => {
      const val = f.link && f.value
        ? `<a href="${esc(f.link)}" target="_blank">${esc(f.value)}</a>`
        : esc(f.value);
      return `<div class="field"><span class="field-label">${f.label}</span><span class="field-value">${val}</span></div>`;
    }).join('');

    const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);

    return `<div class="record-card" id="record-${r.id}">
      <div class="card-header">
        <h2>${esc(r.company) || '<em>업체명 미입력</em>'}</h2>
        <span class="date">${r.date} ${r.time}</span>
      </div>
      ${r.products ? `<p class="products">${esc(r.products)}</p>` : ''}
      <div class="meta-row">
        <span class="stars">${stars}</span>
        ${r.category ? `<span class="category">${esc(r.category)}</span>` : ''}
        ${r.booth ? `<span class="booth">📍 ${esc(r.booth)}</span>` : ''}
      </div>
      ${tags ? `<div class="tags">${tags}</div>` : ''}
      ${photos ? `<div class="photo-section"><h3>📷 사진 (${r.photos.length})</h3><div class="photo-grid">${photos}</div></div>` : ''}
      <div class="fields">${fields}</div>
      ${r.voiceClips.length > 0 ? `<div class="voice-info">🎙 음성 메모 ${r.voiceClips.length}개</div>` : ''}
    </div>`;
  }).join('\n');

  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Canton Sourcer - 소싱 기록</title>
<style>
  :root { --bg: #fbf8ff; --card: #edecfe; --text: #191b27; --sub: #585d75; --muted: #847560; --accent: #7e5700; --accent-bg: #ffb300; --border: #d6c4ac; --elevated: #e1e1f3; }
  @media (prefers-color-scheme: dark) {
    :root { --bg: #0b0f1a; --card: #131825; --text: #edeef2; --sub: #c1c5e1; --muted: #585d75; --accent: #ffb300; --accent-bg: #ffb300; --border: #1c2236; --elevated: #1a2035; }
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Inter', -apple-system, sans-serif; background: var(--bg); color: var(--text); max-width: 900px; margin: 0 auto; padding: 20px; }
  h1 { font-family: 'Manrope', sans-serif; font-size: 28px; color: var(--accent); margin-bottom: 4px; }
  .subtitle { color: var(--sub); font-size: 14px; margin-bottom: 8px; }
  .toolbar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 20px; }
  .toolbar button { padding: 8px 16px; border-radius: 8px; border: 1px solid var(--border); background: var(--card); color: var(--text); font-size: 13px; font-weight: 600; cursor: pointer; }
  .toolbar button:hover { background: var(--accent-bg); color: #281900; }
  .search-box { width: 100%; padding: 12px 16px; border-radius: 10px; background: var(--elevated); border: 1px solid var(--border); color: var(--text); font-size: 14px; margin-bottom: 16px; outline: none; }
  .search-box:focus { border-color: var(--accent); }
  .stats { display: flex; gap: 12px; margin-bottom: 16px; color: var(--sub); font-size: 13px; flex-wrap: wrap; }
  .stats span { background: var(--card); padding: 6px 14px; border-radius: 8px; border: 1px solid var(--border); }
  .record-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 20px; margin-bottom: 16px; }
  .card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 6px; }
  .card-header h2 { font-family: 'Manrope', sans-serif; font-size: 18px; font-weight: 700; }
  .card-header em { color: var(--muted); font-weight: 400; }
  .date { color: var(--muted); font-size: 12px; white-space: nowrap; }
  .products { color: var(--sub); font-size: 13px; margin-bottom: 6px; }
  .meta-row { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
  .stars { color: var(--accent); font-size: 14px; }
  .category { background: var(--elevated); color: var(--sub); font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px; padding: 3px 10px; border-radius: 4px; }
  .booth { color: #006875; font-size: 12px; font-weight: 600; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
  .tag { background: rgba(255,179,0,0.12); color: var(--accent); border: 1px solid rgba(255,179,0,0.2); font-size: 11px; font-weight: 600; padding: 4px 10px; border-radius: 6px; }
  .photo-section h3 { font-size: 13px; font-weight: 600; margin-bottom: 8px; color: var(--sub); }
  .photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; margin-bottom: 16px; }
  .photo-item { position: relative; border-radius: 10px; overflow: hidden; aspect-ratio: 1; background: var(--elevated); cursor: pointer; }
  .photo-item img { width: 100%; height: 100%; object-fit: cover; transition: transform 0.2s; }
  .photo-item:hover img { transform: scale(1.05); }
  .photo-overlay { position: absolute; bottom: 0; left: 0; right: 0; background: linear-gradient(transparent, rgba(0,0,0,0.7)); padding: 6px 8px; display: flex; justify-content: space-between; align-items: center; }
  .photo-label { color: white; font-size: 10px; font-weight: 600; }
  .photo-download { text-decoration: none; font-size: 16px; filter: brightness(1.2); }
  .fields { display: flex; flex-direction: column; gap: 6px; }
  .field { background: var(--elevated); border-radius: 8px; padding: 10px 14px; }
  .field-label { display: block; font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 1px; font-weight: 600; margin-bottom: 2px; }
  .field-value { font-size: 14px; word-break: break-all; }
  .field-value a { color: #006875; text-decoration: underline; }
  .voice-info { color: #006875; font-size: 13px; margin-top: 12px; padding: 8px 12px; background: var(--elevated); border-radius: 8px; }
  /* 이미지 뷰어 */
  .viewer-overlay { display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.9); z-index: 1000; flex-direction: column; align-items: center; justify-content: center; padding: 20px; }
  .viewer-overlay.active { display: flex; }
  .viewer-overlay img { max-width: 100%; max-height: 70vh; object-fit: contain; border-radius: 8px; }
  .viewer-info { color: white; margin-top: 16px; text-align: center; }
  .viewer-info p { font-size: 14px; margin-bottom: 12px; }
  .viewer-buttons { display: flex; gap: 10px; }
  .viewer-buttons a, .viewer-buttons button { padding: 10px 20px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; text-decoration: none; border: none; }
  .viewer-close { background: #333; color: white; }
  .viewer-save { background: #ffb300; color: #281900; }
</style>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
</head>
<body>
<h1>Canton Sourcer</h1>
<p class="subtitle">소싱 기록 리포트 · ${new Date().toLocaleDateString('ko-KR')} · ${fullRecords.length}건</p>
<div class="stats">
  <span>📋 ${fullRecords.length}건</span>
  <span>📷 ${allPhotos.length}장</span>
  <span>🎙 ${allClips.length}개</span>
</div>
<div class="toolbar">
  <button onclick="downloadAllPhotos()">📷 모든 사진 다운로드</button>
  <button onclick="window.print()">🖨 인쇄</button>
</div>
<input type="text" class="search-box" placeholder="회사명, 제품, 태그 검색..." oninput="filterCards(this.value)" />
${recordCards}

<!-- 이미지 뷰어 -->
<div class="viewer-overlay" id="viewer" onclick="closeViewer(event)">
  <img id="viewer-img" src="" alt="" />
  <div class="viewer-info">
    <p id="viewer-name"></p>
    <div class="viewer-buttons">
      <a id="viewer-download" href="" download="" class="viewer-save">💾 사진 저장</a>
      <button onclick="closeViewer()" class="viewer-close">닫기</button>
    </div>
  </div>
</div>

<script>
function filterCards(q) {
  const cards = document.querySelectorAll('.record-card');
  const keywords = q.toLowerCase().split(/\\s+/).filter(Boolean);
  cards.forEach(card => {
    const text = card.textContent.toLowerCase();
    card.style.display = keywords.length === 0 || keywords.every(kw => text.includes(kw)) ? '' : 'none';
  });
}

function openViewer(src, name) {
  const viewer = document.getElementById('viewer');
  document.getElementById('viewer-img').src = src;
  document.getElementById('viewer-name').textContent = name;
  const dl = document.getElementById('viewer-download');
  dl.href = src;
  dl.download = name;
  viewer.classList.add('active');
}

function closeViewer(e) {
  if (!e || e.target.id === 'viewer') {
    document.getElementById('viewer').classList.remove('active');
  }
}

function downloadAllPhotos() {
  const items = document.querySelectorAll('.photo-download');
  let i = 0;
  const interval = setInterval(() => {
    if (i >= items.length) { clearInterval(interval); alert('모든 사진 다운로드 완료!'); return; }
    items[i].click();
    i++;
  }, 300);
}
</script>
</body>
</html>`;

  return html;
};

export const downloadHTMLReport = async (
  onProgress?: (msg: string) => void,
): Promise<void> => {
  const html = await generateHTMLReport(onProgress);
  const date = new Date().toISOString().slice(0, 10);
  const filename = `canton-sourcer-${date}.html`;

  const { Capacitor } = await import('@capacitor/core');

  if (Capacitor.isNativePlatform()) {
    try {
      const { Filesystem, Directory } = await import('@capacitor/filesystem');
      const { Share } = await import('@capacitor/share');

      const base64Content = btoa(unescape(encodeURIComponent(html)));
      await Filesystem.writeFile({
        path: `export/${filename}`,
        data: base64Content,
        directory: Directory.Cache,
        recursive: true,
      });
      const uriResult = await Filesystem.getUri({
        path: `export/${filename}`,
        directory: Directory.Cache,
      });
      await Share.share({
        title: filename,
        url: uriResult.uri,
        dialogTitle: '웹 리포트 저장/공유',
      });
    } catch {
      // 폴백: 웹 방식
      downloadFileWeb(html, filename);
    }
  } else {
    downloadFileWeb(html, filename);
  }
};

const downloadFileWeb = (content: string, filename: string): void => {
  const blob = new Blob([content], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
