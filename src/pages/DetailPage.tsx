import { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRecordStore } from '../stores/useRecordStore';
import StarRating from '../components/record/StarRating';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { readFile, getPhotoPath, getVoiceClipPath } from '../services/filesystem';
import { generateTags } from '../services/tagger';
import { PHOTO_TYPE_LABELS } from '../utils/constants';
import { formatDate, formatDuration } from '../utils/date';

const DetailPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { currentRecord, loadRecord, deleteRecord } = useRecordStore();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [photoSrcs, setPhotoSrcs] = useState<Map<string, string>>(new Map());
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isTagging, setIsTagging] = useState(false);
  const [tagError, setTagError] = useState('');

  const playClip = async (clipId: string) => {
    if (playingClipId === clipId && audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
      setPlayingClipId(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    try {
      const base64 = await readFile(getVoiceClipPath(clipId));
      const audio = new Audio(`data:audio/webm;base64,${base64}`);
      audioRef.current = audio;
      setPlayingClipId(clipId);
      audio.onended = () => { setPlayingClipId(null); audioRef.current = null; };
      await audio.play();
    } catch { setPlayingClipId(null); }
  };

  useEffect(() => {
    if (id) loadRecord(id);
  }, [id, loadRecord]);

  // 언마운트 시 오디오 정리
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // 태그 로드
  useEffect(() => {
    if (!currentRecord) return;
    const saved = (currentRecord.tags ?? '').trim();
    setTags(saved ? saved.split(',').map((t) => t.trim()).filter(Boolean) : []);
  }, [currentRecord]);

  const { updateCurrentRecord } = useRecordStore();

  const saveTags = async (newTags: string[]) => {
    setTags(newTags);
    if (currentRecord) {
      await updateCurrentRecord({ tags: newTags.join(',') });
    }
  };

  const addTag = () => {
    const val = tagInput.trim();
    if (val && !tags.includes(val)) {
      saveTags([...tags, val]);
    }
    setTagInput('');
  };

  const removeTag = (tag: string) => {
    saveTags(tags.filter((t) => t !== tag));
  };

  const autoGenerateTags = async () => {
    if (!currentRecord) return;
    // 제품 사진 찾기
    const productPhoto = currentRecord.photos.find((p) => p.type === 'product')
      || currentRecord.photos.find((p) => p.type === 'sign')
      || currentRecord.photos[0];

    if (!productPhoto) {
      setTagError('분석할 사진이 없습니다');
      setTimeout(() => setTagError(''), 3000);
      return;
    }

    setIsTagging(true);
    setTagError('');
    try {
      const base64 = await readFile(getPhotoPath(productPhoto.id));
      const newTags = await generateTags(base64);
      // 기존 태그에 중복 없이 추가
      const merged = [...new Set([...tags, ...newTags])];
      await saveTags(merged);
    } catch (err) {
      setTagError(err instanceof Error ? err.message : '태그 생성 실패');
      setTimeout(() => setTagError(''), 4000);
    } finally {
      setIsTagging(false);
    }
  };

  useEffect(() => {
    if (!currentRecord || currentRecord.photos.length === 0) return;
    const loadPhotos = async () => {
      const srcMap = new Map<string, string>();
      for (const photo of currentRecord.photos) {
        try {
          const base64 = await readFile(getPhotoPath(photo.id));
          srcMap.set(photo.id, `data:image/jpeg;base64,${base64}`);
        } catch {}
      }
      setPhotoSrcs(srcMap);
    };
    loadPhotos();
  }, [currentRecord]);

  if (!currentRecord) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const handleDelete = async () => {
    await deleteRecord(currentRecord.id);
    navigate('/');
  };

  const hasOcr = currentRecord.photos.some((p) => p.ocrStatus === 'done');

  // 갤러리용 전체 사진 목록
  const allPhotos = currentRecord.photos;

  const fields = [
    { label: '회사명', value: currentRecord.company },
    { label: '부스번호', value: currentRecord.booth, color: 'text-accent-green' },
    { label: '담당자', value: currentRecord.contact },
    { label: '전화', value: currentRecord.phone, linkPrefix: 'tel:' },
    { label: '이메일', value: currentRecord.email, linkPrefix: 'mailto:' },
    { label: '위챗', value: currentRecord.wechat, color: 'text-accent-blue' },
    { label: '웹사이트', value: currentRecord.website, isLink: true },
    { label: '카탈로그', value: currentRecord.catalogUrl ?? '', isLink: true },
    { label: '주소', value: currentRecord.address },
    { label: '취급 제품', value: currentRecord.products },
    { label: '메모', value: currentRecord.memo },
  ].filter((f) => f.value);

  return (
    <div className="min-h-screen bg-bg-primary pb-8">
      <div className="header-spacer" />

      {/* Header */}
      <header className="sticky top-0 z-30 bg-bg-primary/95 backdrop-blur-xl px-5 pt-4 pb-3">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate('/')} className="flex items-center gap-1 text-text-secondary text-sm active:opacity-70">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
            뒤로
          </button>
          <div className="flex gap-2">
            <button
              onClick={() => navigate(`/capture/${currentRecord.id}`)}
              className="bg-accent-gold text-bg-primary text-sm font-bold px-4 py-2.5 rounded-xl active:opacity-80 shadow-lg shadow-accent-gold/25 flex items-center gap-1.5"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
              수정
            </button>
            <button
              onClick={() => setShowDeleteDialog(true)}
              className="text-accent-red text-sm font-semibold px-3 py-2.5 rounded-xl border border-accent-red/20 active:bg-accent-red/10 flex items-center gap-1.5"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              삭제
            </button>
          </div>
        </div>
      </header>

      {/* 회사 정보 헤더 */}
      <div className="px-5 pt-2 pb-4">
        <h2 className="text-xl font-bold text-text-primary tracking-tight">
          {currentRecord.company || '업체명 미입력'}
        </h2>
        <div className="flex items-center gap-3 mt-1.5 flex-wrap">
          {currentRecord.products && (
            <p className="text-sm text-text-secondary">{currentRecord.products}</p>
          )}
        </div>
        <div className="flex items-center gap-3 mt-2">
          {currentRecord.booth && (
            <span className="text-sm text-accent-green font-medium">📍 {currentRecord.booth}</span>
          )}
          {currentRecord.category && (
            <span className="px-2 py-0.5 rounded-full bg-accent-blue/15 text-accent-blue text-[10px] font-semibold">
              {currentRecord.category}
            </span>
          )}
          {hasOcr && (
            <span className="badge-complete text-[9px] font-bold px-2 py-0.5 rounded-full">분석완료</span>
          )}
        </div>
        <div className="flex items-center gap-3 mt-2">
          <StarRating value={currentRecord.rating} readOnly size="sm" />
          <span className="text-xs text-text-muted">{formatDate(currentRecord.date)} {currentRecord.time}</span>
        </div>
      </div>

      {/* === 상품 태그 === */}
      <div className="px-5 mb-4">
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
              <line x1="7" y1="7" x2="7.01" y2="7" />
            </svg>
            상품 태그
          </h3>
          <button
            onClick={autoGenerateTags}
            disabled={isTagging}
            className="text-[11px] font-bold text-accent-gold bg-accent-gold/10 border border-accent-gold/20 px-3 py-1.5 rounded-lg active:bg-accent-gold/20 disabled:opacity-50 flex items-center gap-1.5"
          >
            {isTagging ? (
              <>
                <div className="w-3 h-3 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
                분석중...
              </>
            ) : (
              <>✨ AI 태그 생성</>
            )}
          </button>
        </div>

        {/* 태그 에러 */}
        {tagError && (
          <p className="text-xs text-accent-red mb-2">{tagError}</p>
        )}

        {/* 태그 목록 */}
        <div className="flex flex-wrap gap-2 mb-3">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 bg-accent-gold/10 border border-accent-gold/20 text-accent-gold text-xs font-semibold px-2.5 py-1.5 rounded-lg"
            >
              {tag}
              <button
                onClick={() => removeTag(tag)}
                className="text-accent-gold/60 hover:text-accent-gold ml-0.5"
              >
                ✕
              </button>
            </span>
          ))}
          {tags.length === 0 && !isTagging && (
            <span className="text-xs text-text-muted">태그 없음 — AI 생성 또는 직접 입력</span>
          )}
        </div>

        {/* 수동 태그 입력 */}
        <div className="flex gap-2">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') addTag(); }}
            placeholder="태그 직접 입력"
            className="flex-1 bg-bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-gold/40"
          />
          <button
            onClick={addTag}
            className="px-4 py-2 bg-bg-elevated border border-border rounded-lg text-sm text-text-secondary font-semibold active:bg-bg-overlay"
          >
            추가
          </button>
        </div>
      </div>

      {/* === 사진 갤러리 === */}
      {allPhotos.length > 0 && (
        <div className="px-5 mb-5">
          <h3 className="text-sm font-bold text-text-primary mb-3">
            사진 갤러리 ({allPhotos.length})
          </h3>

          {/* 그리드 갤러리 */}
          <div className="grid grid-cols-3 gap-2">
            {allPhotos.map((photo) => {
              const src = photoSrcs.get(photo.id);
              const typeLabel = PHOTO_TYPE_LABELS[photo.type as keyof typeof PHOTO_TYPE_LABELS] || photo.type;
              return (
                <button
                  key={photo.id}
                  onClick={() => setSelectedPhoto(selectedPhoto === photo.id ? null : photo.id)}
                  className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all active:scale-95 ${
                    selectedPhoto === photo.id ? 'border-accent-gold' : 'border-border'
                  }`}
                >
                  {src ? (
                    <img src={src} alt={typeLabel} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-bg-elevated text-2xl">📷</div>
                  )}
                  {/* 타입 라벨 */}
                  <span className="absolute bottom-0 left-0 right-0 bg-bg-primary/70 backdrop-blur-sm text-[10px] text-text-primary font-semibold text-center py-1">
                    {typeLabel}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 선택된 사진 큰 프리뷰 */}
          {selectedPhoto && photoSrcs.get(selectedPhoto) && (
            <div className="mt-3 rounded-2xl overflow-hidden border border-border card-glow">
              <img
                src={photoSrcs.get(selectedPhoto)!}
                alt="확대 보기"
                className="w-full object-contain max-h-[400px] bg-bg-surface"
              />
            </div>
          )}
        </div>
      )}

      {/* 상세 정보 */}
      <div className="px-5 mb-4">
        <h3 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
          </svg>
          상세 정보
        </h3>
        <div className="flex flex-col gap-2">
          {fields.map((field) => (
            <div key={field.label} className="bg-bg-surface border border-border rounded-xl px-4 py-3 card-glow">
              <p className="text-[10px] text-text-muted uppercase tracking-wider font-semibold mb-0.5">
                {field.label}
              </p>
              {field.isLink ? (
                <a
                  href={field.value.startsWith('http') ? field.value : `https://${field.value}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-accent-blue underline break-all flex items-center gap-1.5"
                >
                  {field.value}
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                </a>
              ) : field.linkPrefix ? (
                <a
                  href={`${field.linkPrefix}${field.value}`}
                  className="text-sm text-accent-blue underline break-all"
                >
                  {field.value}
                </a>
              ) : (
                <p className={`text-sm ${field.color ?? 'text-text-primary'} whitespace-pre-wrap leading-relaxed`}>
                  {field.value}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 음성 메모 */}
      {currentRecord.voiceClips.length > 0 && (
        <div className="px-5 mb-4">
          <h3 className="text-sm font-bold text-text-primary mb-3">
            🎙 음성 메모 ({currentRecord.voiceClips.length})
          </h3>
          <div className="flex flex-col gap-2">
            {currentRecord.voiceClips.map((clip, i) => {
              const isPlaying = playingClipId === clip.id;
              return (
                <button
                  key={clip.id}
                  onClick={() => playClip(clip.id)}
                  className={`flex items-center gap-3 bg-bg-surface border rounded-xl px-4 py-3 card-glow w-full text-left active:scale-[0.98] transition-all ${
                    isPlaying ? 'border-accent-blue' : 'border-border'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                    isPlaying ? 'bg-accent-blue text-white' : 'bg-accent-blue/15 text-accent-blue'
                  }`}>
                    <span className="text-sm">{isPlaying ? '⏹' : '▶'}</span>
                  </div>
                  <div className="flex-1">
                    <span className="text-sm text-text-primary font-medium">클립{i + 1} · {formatDuration(clip.duration)}</span>
                    {isPlaying && <p className="text-[10px] text-accent-blue mt-0.5">재생 중...</p>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showDeleteDialog}
        title="기록 삭제"
        message="이 기록을 삭제하시겠습니까? 사진과 음성도 함께 삭제됩니다."
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteDialog(false)}
      />
    </div>
  );
};

export default DetailPage;
