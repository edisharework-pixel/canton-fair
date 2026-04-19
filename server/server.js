const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const os = require('os');

const app = express();
const PORT = 3300;

// 데이터 저장 경로
const DATA_DIR = path.join(__dirname, 'data');
const PHOTOS_DIR = path.join(DATA_DIR, 'photos');
const DB_FILE = path.join(DATA_DIR, 'records.json');

// 폴더 생성
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(PHOTOS_DIR)) fs.mkdirSync(PHOTOS_DIR, { recursive: true });

// DB 초기화
const loadDB = () => {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  } catch {
    return { records: [], photos: [], voiceClips: [], lastSync: null };
  }
};

const saveDB = (data) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
};

app.use(cors({ origin: '*', methods: '*', allowedHeaders: '*' }));
app.use(express.json({ limit: '200mb' }));

// 모든 요청 로그
app.use((req, res, next) => {
  console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url} from ${req.ip}`);
  next();
});

// 정적 파일 (웹 뷰어)
app.use(express.static(path.join(__dirname, 'public')));

// 사진 파일 서빙
app.use('/photos', express.static(PHOTOS_DIR));

// === API ===

// 전체 데이터 동기화 (핸드폰 → 서버)
app.post('/api/sync', (req, res) => {
  try {
    const { records, photos, voiceClips } = req.body;
    const db = loadDB();

    let newRecords = 0, newPhotos = 0, updatedRecords = 0;

    // 기록 동기화
    if (records) {
      for (const record of records) {
        const existing = db.records.findIndex(r => r.id === record.id);
        if (existing >= 0) {
          // 업데이트 시간 비교하여 최신 데이터로 교체
          if (record.updatedAt > db.records[existing].updatedAt) {
            db.records[existing] = record;
            updatedRecords++;
          }
        } else {
          db.records.push(record);
          newRecords++;
        }
      }
    }

    // 사진 메타데이터 + 파일 저장
    if (photos) {
      for (const photo of photos) {
        const existingIdx = db.photos.findIndex(p => p.id === photo.id);
        const { data, ...meta } = photo;

        if (existingIdx < 0) {
          db.photos.push(meta);
          newPhotos++;
        }

        // base64 데이터가 있으면 파일로 저장
        if (data) {
          const filePath = path.join(PHOTOS_DIR, `${photo.id}.jpg`);
          if (!fs.existsSync(filePath)) {
            fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
          }
        }
      }
    }

    // 음성 클립 메타데이터
    if (voiceClips) {
      for (const clip of voiceClips) {
        const existingIdx = db.voiceClips.findIndex(c => c.id === clip.id);
        if (existingIdx < 0) {
          const { data, ...meta } = clip;
          db.voiceClips.push(meta);
          // 음성 파일 저장
          if (data) {
            const filePath = path.join(PHOTOS_DIR, `${clip.id}.webm`);
            if (!fs.existsSync(filePath)) {
              fs.writeFileSync(filePath, Buffer.from(data, 'base64'));
            }
          }
        }
      }
    }

    db.lastSync = new Date().toISOString();
    saveDB(db);

    res.json({
      success: true,
      message: `동기화 완료: 새 기록 ${newRecords}건, 업데이트 ${updatedRecords}건, 새 사진 ${newPhotos}장`,
      totalRecords: db.records.length,
      totalPhotos: db.photos.length,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 전체 데이터 조회
app.get('/api/records', (req, res) => {
  const db = loadDB();
  const records = db.records.map(r => ({
    ...r,
    photos: db.photos.filter(p => p.recordId === r.id),
    voiceClips: db.voiceClips.filter(c => c.recordId === r.id),
  }));
  res.json({ records, lastSync: db.lastSync });
});

// 개별 기록 조회
app.get('/api/records/:id', (req, res) => {
  const db = loadDB();
  const record = db.records.find(r => r.id === req.params.id);
  if (!record) return res.status(404).json({ error: 'not found' });
  const photos = db.photos.filter(p => p.recordId === record.id);
  const voiceClips = db.voiceClips.filter(c => c.recordId === record.id);
  res.json({ ...record, photos, voiceClips });
});

// === 다운로드 API ===

// 전체 데이터 CSV 다운로드
app.get('/api/download/csv', (req, res) => {
  const db = loadDB();
  const BOM = '\uFEFF';
  const headers = ['회사명','부스번호','담당자','전화','이메일','위챗','웹사이트','주소','취급제품','카테고리','관심도','태그','메모','날짜','시간'];
  const rows = db.records.map(r => [
    r.company, r.booth, r.contact, r.phone, r.email, r.wechat, r.website,
    r.address, r.products, r.category, r.rating, r.tags, r.memo, r.date, r.time,
  ].map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(','));

  const csv = BOM + headers.join(',') + '\n' + rows.join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="canton-sourcer-${new Date().toISOString().slice(0,10)}.csv"`);
  res.send(csv);
});

// 전체 데이터 JSON 다운로드
app.get('/api/download/json', (req, res) => {
  const db = loadDB();
  const records = db.records.map(r => ({
    ...r,
    photos: db.photos.filter(p => p.recordId === r.id),
    voiceClips: db.voiceClips.filter(c => c.recordId === r.id),
  }));
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="canton-sourcer-${new Date().toISOString().slice(0,10)}.json"`);
  res.json({ records, exportedAt: new Date().toISOString() });
});

// 전체 사진 ZIP 다운로드
app.get('/api/download/photos', async (req, res) => {
  const archiver = (() => { try { return require('archiver'); } catch { return null; } })();
  if (!archiver) {
    return res.status(500).json({ error: 'archiver 패키지가 필요합니다. 서버에서 npm install archiver를 실행하세요.' });
  }

  const db = loadDB();
  const archive = archiver('zip', { zlib: { level: 5 } });

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="canton-sourcer-photos-${new Date().toISOString().slice(0,10)}.zip"`);
  archive.pipe(res);

  // 회사별 폴더로 사진 정리
  for (const record of db.records) {
    const photos = db.photos.filter(p => p.recordId === record.id);
    const folderName = (record.company || record.id).replace(/[/\\?%*:|"<>]/g, '_');
    for (const photo of photos) {
      const filePath = path.join(PHOTOS_DIR, `${photo.id}.jpg`);
      if (fs.existsSync(filePath)) {
        archive.file(filePath, { name: `${folderName}/${photo.filename || photo.id + '.jpg'}` });
      }
    }
  }

  await archive.finalize();
});

// 개별 기록 상세 다운로드 (사진 포함 ZIP)
app.get('/api/download/record/:id', async (req, res) => {
  const archiver = (() => { try { return require('archiver'); } catch { return null; } })();
  if (!archiver) {
    return res.status(500).json({ error: 'archiver 패키지 필요' });
  }

  const db = loadDB();
  const record = db.records.find(r => r.id === req.params.id);
  if (!record) return res.status(404).json({ error: 'not found' });

  const photos = db.photos.filter(p => p.recordId === record.id);
  const archive = archiver('zip', { zlib: { level: 5 } });
  const folderName = (record.company || record.id).replace(/[/\\?%*:|"<>]/g, '_');

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(folderName)}.zip"`);
  archive.pipe(res);

  // 기록 정보 텍스트 파일
  const info = [
    `회사명: ${record.company || ''}`,
    `부스번호: ${record.booth || ''}`,
    `담당자: ${record.contact || ''}`,
    `전화: ${record.phone || ''}`,
    `이메일: ${record.email || ''}`,
    `위챗: ${record.wechat || ''}`,
    `웹사이트: ${record.website || ''}`,
    `주소: ${record.address || ''}`,
    `취급제품: ${record.products || ''}`,
    `카테고리: ${record.category || ''}`,
    `태그: ${record.tags || ''}`,
    `메모: ${record.memo || ''}`,
    `날짜: ${record.date} ${record.time}`,
  ].join('\n');
  archive.append(info, { name: `${folderName}/정보.txt` });

  // 사진 파일
  for (const photo of photos) {
    const filePath = path.join(PHOTOS_DIR, `${photo.id}.jpg`);
    if (fs.existsSync(filePath)) {
      archive.file(filePath, { name: `${folderName}/${photo.filename || photo.id + '.jpg'}` });
    }
  }

  await archive.finalize();
});

// 서버 상태
app.get('/api/status', (req, res) => {
  const db = loadDB();
  res.json({
    status: 'online',
    records: db.records.length,
    photos: db.photos.length,
    lastSync: db.lastSync,
  });
});

// IP 주소 찾기
const getLocalIP = () => {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) return iface.address;
    }
  }
  return 'localhost';
};

app.listen(PORT, '0.0.0.0', () => {
  const ip = getLocalIP();
  console.log('');
  console.log('  ╔══════════════════════════════════════╗');
  console.log('  ║   Canton Sourcer 동기화 서버 실행!    ║');
  console.log('  ╚══════════════════════════════════════╝');
  console.log('');
  console.log(`  📱 핸드폰 앱 설정에서 서버 주소 입력:`);
  console.log(`     http://${ip}:${PORT}`);
  console.log('');
  console.log(`  💻 PC 브라우저에서 데이터 확인:`);
  console.log(`     http://localhost:${PORT}`);
  console.log('');
  console.log('  종료하려면 Ctrl+C를 누르세요');
  console.log('');
});
