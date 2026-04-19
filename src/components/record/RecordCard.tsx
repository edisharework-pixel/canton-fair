import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { readFile, getPhotoPath } from '../../services/filesystem';
import type { FullRecord } from '../../services/database';

interface RecordCardProps {
  record: FullRecord;
  index?: number;
  onDelete?: (id: string) => void;
}

const RecordCard = ({ record, index = 0, onDelete }: RecordCardProps) => {
  const navigate = useNavigate();
  const [productSrc, setProductSrc] = useState<string | null>(null);
  const [cardSrc, setCardSrc] = useState<string | null>(null);
  const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didLongPressRef = useRef(false);

  // 스와이프 상태
  const [swipeX, setSwipeX] = useState(0);
  const touchStartX = useRef(0);
  const isSwiping = useRef(false);

  useEffect(() => {
    if (record.photos.length === 0) return;

    const productPhoto =
      record.photos.find((p) => p.type === 'product') ||
      record.photos.find((p) => p.type === 'sign') ||
      record.photos.find((p) => p.type === 'catalog');

    const cardPhoto = record.photos.find((p) => p.type === 'card');

    if (productPhoto) {
      readFile(getPhotoPath(productPhoto.id))
        .then((b64) => setProductSrc(`data:image/jpeg;base64,${b64}`))
        .catch(() => {});
    }
    if (cardPhoto && cardPhoto.id !== productPhoto?.id) {
      readFile(getPhotoPath(cardPhoto.id))
        .then((b64) => setCardSrc(`data:image/jpeg;base64,${b64}`))
        .catch(() => {});
    }
  }, [record.photos]);

  const handleTap = () => navigate(`/detail/${record.id}`);
  const handleLongPress = () => {
    const text = [record.company, record.wechat].filter(Boolean).join(' / ');
    if (text && navigator.clipboard) navigator.clipboard.writeText(text);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    didLongPressRef.current = false;
    touchStartX.current = e.touches[0].clientX;
    isSwiping.current = false;
    pressTimerRef.current = setTimeout(() => { didLongPressRef.current = true; handleLongPress(); }, 600);
  };
  const onTouchMove = (e: React.TouchEvent) => {
    const dx = e.touches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 10) {
      if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
      isSwiping.current = true;
    }
    if (isSwiping.current && dx < 0) {
      setSwipeX(Math.max(dx, -100));
    }
  };
  const onTouchEnd = () => {
    if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
    if (swipeX < -60) {
      setSwipeX(-100);
    } else {
      setSwipeX(0);
    }
  };
  const onClick = () => {
    if (didLongPressRef.current || isSwiping.current) return;
    if (swipeX < -30) { setSwipeX(0); return; }
    handleTap();
  };

  const hasOcr = record.photos.some((p) => p.ocrStatus === 'done');
  const isProcessing = record.photos.some((p) => p.ocrStatus === 'processing');

  return (
    <div
      className="relative overflow-hidden rounded-lg stagger-item"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {/* 스와이프 시 노출되는 액션 버튼 */}
      <div className="absolute right-0 top-0 bottom-0 flex items-center gap-2 pr-3">
        <button
          onClick={() => navigate(`/capture/${record.id}`)}
          className="w-11 h-11 rounded-xl bg-accent-blue flex items-center justify-center text-white active:scale-90 transition-transform"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
        {onDelete && (
          <button
            onClick={() => onDelete(record.id)}
            className="w-11 h-11 rounded-xl bg-accent-red flex items-center justify-center text-white active:scale-90 transition-transform"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
          </button>
        )}
      </div>

      {/* 카드 본체 */}
      <article
        onClick={onClick}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        className="bg-bg-surface rounded-lg p-4 flex gap-4 items-start card-glow cursor-pointer active:scale-[0.99] card-swipe relative z-10"
        style={{ transform: `translateX(${swipeX}px)` }}
      >
        {/* 제품 썸네일 (큰 이미지) + 그라데이션 오버레이 */}
        <div className="shrink-0 w-24 h-24 bg-bg-elevated rounded-lg overflow-hidden relative">
          {productSrc ? (
            <>
              <img src={productSrc} alt={record.company} className="w-full h-full object-cover" />
              {/* 그라데이션 오버레이 */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <img src="/icons/product.png" alt="제품" className="w-10 h-10 object-contain opacity-30" />
            </div>
          )}
          {hasOcr && (
            <div className="absolute bottom-1 right-1 bg-accent-green/90 backdrop-blur-sm rounded-full w-5 h-5 flex items-center justify-center">
              <span className="text-white text-[10px] font-bold">✓</span>
            </div>
          )}
        </div>

        {/* 정보 */}
        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start mb-1">
            <h3 className={`font-headline font-semibold text-sm truncate ${
              record.company ? 'text-text-primary' : 'text-text-muted italic'
            }`}>
              {record.company || '업체명 미입력'}
            </h3>
            <span className="text-xs text-text-muted whitespace-nowrap ml-2">{record.time}</span>
          </div>
          {record.products && (
            <p className="text-xs text-text-secondary mb-1.5 line-clamp-2">{record.products}</p>
          )}
          <div className="flex flex-wrap gap-1.5">
            {record.category && (
              <span className="inline-flex items-center gap-1 bg-bg-elevated text-text-secondary px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-semibold">
                {record.category}
              </span>
            )}
            {record.booth && (
              <span className="inline-flex items-center gap-1 bg-accent-green/10 text-accent-green px-2 py-0.5 rounded-full text-[10px] font-semibold">
                📍 {record.booth}
              </span>
            )}
            {isProcessing && (
              <span className="badge-processing text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                <div className="w-2.5 h-2.5 border border-current border-t-transparent rounded-full animate-spin" />
                분석중
              </span>
            )}
            {!record.company && (
              <span className="inline-flex items-center bg-accent-red/10 text-accent-red px-2 py-0.5 rounded-full text-[10px] font-semibold">
                정보 없음
              </span>
            )}
          </div>
        </div>

        {/* 명함 썸네일 (작은 이미지) */}
        <div className="shrink-0 w-12 h-12 bg-bg-elevated rounded-lg overflow-hidden border border-border-light">
          {cardSrc ? (
            <img src={cardSrc} alt="명함" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <img src="/icons/card.png" alt="명함" className="w-7 h-7 object-contain opacity-20" />
            </div>
          )}
        </div>
      </article>
    </div>
  );
};

export default RecordCard;
