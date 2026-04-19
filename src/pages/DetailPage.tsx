import { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRecordStore } from '../stores/useRecordStore';
import StarRating from '../components/record/StarRating';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { readFile, getPhotoPath, getVoiceClipPath, deleteFile } from '../services/filesystem';
import { deletePhoto as deletePhotoFromDB } from '../services/database';
import { generateTags } from '../services/tagger';
import { exportCSV, exportJSON, exportPDF, downloadFileWeb } from '../services/export';
import { PHOTO_TYPE_LABELS } from '../utils/constants';
import { formatDate, formatDuration } from '../utils/date';

/** 풀스크린 사진 뷰어 — 좌우 스와이프 + 핀치줌 */
const FullscreenViewer = ({
  photos,
  photoSrcs,
  initialId,
  onClose,
}: {
  photos: { id: string; type: string }[];
  photoSrcs: Map<string, string>;
  initialId: string;
  onClose: () => void;
}) => {
  const [currentIdx, setCurrentIdx] = useState(photos.findIndex((p) => p.id === initialId) || 0);
  const [scale, setScale] = useState(1);
  const touchStartX = useRef(0);
  const lastDistance = useRef(0);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchStartX.current = e.touches[0].clientX;
    } else if (e.touches.length === 2) {
      lastDistance.current = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (lastDistance.current > 0) {
        const newScale = Math.max(1, Math.min(4, scale * (dist / lastDistance.current)));
        setScale(newScale);
      }
      lastDistance.current = dist;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.changedTouches.length === 1 && scale <= 1) {
      const dx = e.changedTouches[0].clientX - touchStartX.current;
      if (dx < -60 && currentIdx < photos.length - 1) setCurrentIdx(currentIdx + 1);
      if (dx > 60 && currentIdx > 0) setCurrentIdx(currentIdx - 1);
    }
    lastDistance.current = 0;
    if (scale < 1.1) setScale(1);
  };

  const current = photos[currentIdx];
  const src = photoSrcs.get(current?.id ?? '');
  const typeLabel = PHOTO_TYPE_LABELS[current?.type as keyof typeof PHOTO_TYPE_LABELS] ?? current?.type;

  return (
    <div className="fixed inset-0 z-[100] bg-black photo-viewer-overlay flex flex-col" onClick={onClose}>
      {/* 상단 바 */}
      <div className="flex items-center justify-between px-4 pt-12 pb-3 bg-gradient-to-b from-black/60 to-transparent relative z-10">
        <span className="text-white/80 text-sm font-medium">{typeLabel}</span>
        <span className="text-white/60 text-xs">{currentIdx + 1} / {photos.length}</span>
        <button onClick={onClose} className="text-white/80 text-lg active:opacity-60">✕</button>
      </div>

      {/* 이미지 */}
      <div
        className="flex-1 flex items-center justify-center overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {src ? (
          <img
            src={src}
            alt={typeLabel}
            className="max-w-full max-h-full object-contain photo-viewer-image transition-transform"
            style={{ transform: `scale(${scale})` }}
          />
        ) : (
          <span className="text-white/40 text-lg">사진을 불러올 수 없습니다</span>
        )}
      </div>

      {/* 하단 썸네일 네비게이션 */}
      {photos.length > 1 && (
        <div className="flex justify-center gap-2 pb-8 pt-3 bg-gradient-to-t from-black/60 to-transparent" onClick={(e) => e.stopPropagation()}>
          {photos.map((p, idx) => (
            <button
              key={p.id}
              onClick={() => { setCurrentIdx(idx); setScale(1); }}
              className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                idx === currentIdx ? 'border-white scale-110' : 'border-white/20 opacity-50'
              }`}
            >
              {photoSrcs.get(p.id) ? (
                <img src={photoSrcs.get(p.id)} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-white/10" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const DetailPage = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { currentRecord, loadRecord, deleteRecord } = useRecordStore();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [fullscreenPhotoId, setFullscreenPhotoId] = useState<string | null>(null);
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

  const handleDeletePhoto = async (photoId: string) => {
    await deletePhotoFromDB(photoId);
    await deleteFile(getPhotoPath(photoId));
    setPhotoSrcs((prev) => { const next = new Map(prev); next.delete(photoId); return next; });
    setSelectedPhoto(null);
    useRecordStore.setState((state) => {
      if (!state.currentRecord) return state;
      return {
        currentRecord: {
          ...state.currentRecord,
          photos: state.currentRecord.photos.filter((p) => p.id !== photoId),
        },
      };
    });
  };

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
    // 제품/간판/카탈로그 사진에서만 태그 분석 (명함, QR은 제외)
    const tagTargetTypes = ['product', 'sign', 'catalog'];
    const productPhoto = tagTargetTypes.reduce<typeof currentRecord.photos[0] | undefined>(
      (found, type) => found || currentRecord.photos.find((p) => p.type === type),
      undefined,
    );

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
      <div className="min-h-screen bg-bg-primary pb-8">
        <div className="header-spacer" />
        <div className="px-5 pt-4 space-y-4">
          <div className="skeleton h-6 w-40 rounded" />
          <div className="skeleton h-4 w-64 rounded" />
          <div className="grid grid-cols-3 gap-2">
            <div className="skeleton aspect-square rounded-xl" />
            <div className="skeleton aspect-square rounded-xl" />
            <div className="skeleton aspect-square rounded-xl" />
          </div>
          <div className="space-y-2">
            <div className="skeleton h-16 rounded-xl" />
            <div className="skeleton h-16 rounded-xl" />
            <div className="skeleton h-16 rounded-xl" />
          </div>
        </div>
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
              className="bg-accent-gold text-bg-primary text-sm font-bold px-5 py-3 rounded-lg active:opacity-80 shadow-lg shadow-accent-gold/25 flex items-center gap-2"
            >
              <img src="/icons/edit.png" alt="수정" className="w-6 h-6 object-contain" />
              수정
            </button>
            <button
              onClick={() => setShowDeleteDialog(true)}
              className="bg-accent-red/15 text-accent-red text-sm font-bold px-5 py-3 rounded-lg border border-accent-red/25 active:bg-accent-red/25 flex items-center gap-2"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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

          {/* 그리드 갤러리 — 탭: 선택, 더블탭: 풀스크린 */}
          <div className="grid grid-cols-3 gap-2">
            {allPhotos.map((photo, idx) => {
              const src = photoSrcs.get(photo.id);
              const typeLabel = PHOTO_TYPE_LABELS[photo.type as keyof typeof PHOTO_TYPE_LABELS] || photo.type;
              return (
                <button
                  key={photo.id}
                  onClick={() => setSelectedPhoto(selectedPhoto === photo.id ? null : photo.id)}
                  onDoubleClick={() => setFullscreenPhotoId(photo.id)}
                  className={`relative aspect-square rounded-xl overflow-hidden border-2 transition-all active:scale-95 stagger-item ${
                    selectedPhoto === photo.id ? 'border-accent-gold' : 'border-border'
                  }`}
                  style={{ animationDelay: `${idx * 80}ms` }}
                >
                  {src ? (
                    <>
                      <img src={src} alt={typeLabel} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                    </>
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-bg-elevated text-2xl">📷</div>
                  )}
                  {/* 타입 라벨 */}
                  <span className="absolute bottom-0 left-0 right-0 text-[10px] text-white font-semibold text-center py-1.5 z-10">
                    {typeLabel}
                  </span>
                  {/* 확대 아이콘 */}
                  <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white/70">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                    </svg>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-text-muted text-center mt-1.5">사진을 두 번 탭하면 크게 볼 수 있습니다</p>

          {/* 선택된 사진 큰 프리뷰 + 분석 버튼 */}
          {selectedPhoto && photoSrcs.get(selectedPhoto) && (() => {
            const selectedPhotoObj = currentRecord.photos.find((p) => p.id === selectedPhoto);
            const isCardOrSign = selectedPhotoObj?.type === 'card' || selectedPhotoObj?.type === 'sign';

            return (
              <div className="mt-3">
                <div className="rounded-2xl overflow-hidden border border-border card-glow">
                  <img
                    src={photoSrcs.get(selectedPhoto)!}
                    alt="확대 보기"
                    className="w-full object-contain max-h-[400px] bg-bg-surface"
                  />
                </div>
                {/* 삭제 버튼 */}
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={() => handleDeletePhoto(selectedPhoto)}
                    className="flex-1 py-3 rounded-xl bg-accent-red/15 border border-accent-red/20 text-sm font-bold text-accent-red active:bg-accent-red/25 flex items-center justify-center gap-1.5"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                    삭제
                  </button>
                </div>

                {isCardOrSign ? (
                  /* 명함/간판 → OCR 회사정보 분석 */
                  <button
                    onClick={async () => {
                      const src = photoSrcs.get(selectedPhoto);
                      if (!src) return;
                      setIsTagging(true);
                      setTagError('');
                      try {
                        const base64 = src.replace(/^data:image\/jpeg;base64,/, '');
                        const ocrType = selectedPhotoObj?.type === 'sign' ? 'sign' : 'card';
                        const { processOCR, replaceWithOCRResult } = await import('../services/ocr');
                        const ocrResult = await processOCR(base64, ocrType as 'sign' | 'card');
                        if (ocrResult) {
                          // 명함이면 QR코드도 디코딩하여 위챗 ID 추출
                          if (ocrType === 'card' && !ocrResult.wechat) {
                            try {
                              const { decodeQR } = await import('../services/qrcode');
                              const { extractWechatId } = await import('../services/qrcode');
                              const qrData = await decodeQR(base64);
                              if (qrData) {
                                const wechatId = extractWechatId(qrData);
                                if (wechatId) ocrResult.wechat = wechatId;
                              }
                            } catch {}
                          }
                          // 기존 정보를 메모에 백업하고 새 정보로 교체
                          const merged = replaceWithOCRResult(
                            {
                              company: currentRecord.company,
                              booth: currentRecord.booth,
                              contact: currentRecord.contact,
                              phone: currentRecord.phone,
                              email: currentRecord.email,
                              wechat: currentRecord.wechat,
                              website: currentRecord.website,
                              products: currentRecord.products,
                              address: currentRecord.address,
                              memo: currentRecord.memo,
                            },
                            ocrResult,
                          );
                          await updateCurrentRecord(merged);
                          setTagError('');
                          setTagInput('');
                          setTagError('✅ 회사정보 업데이트 완료! 이전 담당자는 메모에 저장됨');
                          setTimeout(() => setTagError(''), 3000);
                        } else {
                          setTagError('OCR 분석에 실패했습니다. 다시 시도해주세요.');
                          setTimeout(() => setTagError(''), 4000);
                        }
                      } catch (err) {
                        setTagError(err instanceof Error ? err.message : 'OCR 분석 실패');
                        setTimeout(() => setTagError(''), 4000);
                      } finally {
                        setIsTagging(false);
                      }
                    }}
                    disabled={isTagging}
                    className="w-full mt-2 py-3 rounded-xl bg-accent-blue/10 border border-accent-blue/20 text-sm font-bold text-accent-blue active:bg-accent-blue/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isTagging ? (
                      <>
                        <div className="w-4 h-4 border-2 border-accent-blue border-t-transparent rounded-full animate-spin" />
                        회사정보 분석 중...
                      </>
                    ) : (
                      <>💳 이 {selectedPhotoObj?.type === 'card' ? '명함' : '간판'}으로 회사정보 분석</>
                    )}
                  </button>
                ) : (
                  /* 제품/카탈로그 → AI 태그 생성 */
                  <button
                    onClick={async () => {
                      const src = photoSrcs.get(selectedPhoto);
                      if (!src) return;
                      setIsTagging(true);
                      setTagError('');
                      try {
                        const base64 = src.replace(/^data:image\/jpeg;base64,/, '');
                        const newTags = await generateTags(base64);
                        const merged = [...new Set([...tags, ...newTags])];
                        await saveTags(merged);
                      } catch (err) {
                        setTagError(err instanceof Error ? err.message : 'AI 분석 실패');
                        setTimeout(() => setTagError(''), 4000);
                      } finally {
                        setIsTagging(false);
                      }
                    }}
                    disabled={isTagging}
                    className="w-full mt-2 py-3 rounded-xl bg-accent-gold/10 border border-accent-gold/20 text-sm font-bold text-accent-gold active:bg-accent-gold/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isTagging ? (
                      <>
                        <div className="w-4 h-4 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
                        이 사진 분석 중...
                      </>
                    ) : (
                      <>✨ 이 사진으로 AI 태그 생성</>
                    )}
                  </button>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* 내보내기 - 상세 정보 위에 배치 */}
      <div className="px-5 mb-4">
        <h3 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          이 기록 내보내기
        </h3>
        <div className="flex gap-2">
          <button
            onClick={() => exportPDF([currentRecord])}
            className="flex-1 py-3 rounded-lg bg-bg-surface border border-border text-sm font-bold text-accent-red active:bg-bg-elevated flex items-center justify-center gap-1.5"
          >
            📄 PDF
          </button>
          <button
            onClick={() => {
              const csv = exportCSV([currentRecord]);
              downloadFileWeb(csv, `${currentRecord.company || 'record'}.csv`, 'text/csv');
            }}
            className="flex-1 py-3 rounded-lg bg-bg-surface border border-border text-sm font-bold text-accent-green active:bg-bg-elevated flex items-center justify-center gap-1.5"
          >
            📊 CSV
          </button>
          <button
            onClick={() => {
              const json = exportJSON([currentRecord]);
              downloadFileWeb(json, `${currentRecord.company || 'record'}.json`, 'application/json');
            }}
            className="flex-1 py-3 rounded-lg bg-bg-surface border border-border text-sm font-bold text-accent-blue active:bg-bg-elevated flex items-center justify-center gap-1.5"
          >
            💾 JSON
          </button>
        </div>
      </div>

      {/* 상세 정보 */}
      <div className="px-5 mb-4">
        <h3 className="text-sm font-bold text-text-primary mb-3 flex items-center gap-2">
          <img src="/icons/bizinfo.png" alt="기업정보" className="w-5 h-5 object-contain" />
          기업정보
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

      {/* 풀스크린 사진 뷰어 */}
      {fullscreenPhotoId && (
        <FullscreenViewer
          photos={allPhotos}
          photoSrcs={photoSrcs}
          initialId={fullscreenPhotoId}
          onClose={() => setFullscreenPhotoId(null)}
        />
      )}
    </div>
  );
};

export default DetailPage;
