import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { readFile, getPhotoPath } from '../../services/filesystem';
import type { FullRecord } from '../../services/database';

interface RecordCardProps {
  record: FullRecord;
}

const RecordCard = ({ record }: RecordCardProps) => {
  const navigate = useNavigate();
  const [productSrc, setProductSrc] = useState<string | null>(null);
  const [cardSrc, setCardSrc] = useState<string | null>(null);

  useEffect(() => {
    if (record.photos.length === 0) return;

    // 제품 사진 (product > sign > catalog 순서)
    const productPhoto =
      record.photos.find((p) => p.type === 'product') ||
      record.photos.find((p) => p.type === 'sign') ||
      record.photos.find((p) => p.type === 'catalog');

    // 명함 사진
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

  // 클릭하면 상세 갤러리 페이지로
  const handleTap = () => navigate(`/detail/${record.id}`);

  // 롱프레스하면 클립보드 복사
  const handleLongPress = () => {
    const text = [record.company, record.wechat].filter(Boolean).join(' / ');
    if (text && navigator.clipboard) navigator.clipboard.writeText(text);
  };

  const pressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didLongPressRef = useRef(false);

  const onTouchStart = () => {
    didLongPressRef.current = false;
    pressTimerRef.current = setTimeout(() => {
      didLongPressRef.current = true;
      handleLongPress();
    }, 600);
  };

  const onTouchEnd = () => {
    if (pressTimerRef.current) clearTimeout(pressTimerRef.current);
  };

  const onClick = () => {
    if (!didLongPressRef.current) handleTap();
  };

  const hasOcr = record.photos.some((p) => p.ocrStatus === 'done');
  const isProcessing = record.photos.some((p) => p.ocrStatus === 'processing');

  return (
    <div
      onClick={onClick}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
      className="bg-bg-surface border border-border rounded-2xl px-3.5 py-3 flex items-center gap-3 active:bg-bg-elevated active:scale-[0.99] transition-all cursor-pointer card-glow"
    >
      {/* 썸네일 2장 */}
      <div className="flex gap-1.5 shrink-0">
        {/* 제품 사진 */}
        <div className="w-12 h-12 rounded-lg bg-bg-elevated overflow-hidden border border-border-light">
          {productSrc ? (
            <img src={productSrc} alt="제품" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-base text-text-muted">
              📦
            </div>
          )}
        </div>
        {/* 명함 사진 */}
        <div className="w-12 h-12 rounded-lg bg-bg-elevated overflow-hidden border border-border-light">
          {cardSrc ? (
            <img src={cardSrc} alt="명함" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-base text-text-muted">
              💳
            </div>
          )}
        </div>
      </div>

      {/* 정보 */}
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-bold text-text-primary truncate">
          {record.company || '업체명 미입력'}
        </h3>
        {record.products && (
          <p className="text-xs text-text-secondary mt-0.5 truncate">{record.products}</p>
        )}
        <p className="text-[11px] text-text-muted mt-1">
          {record.date} · {record.time}
          {record.booth && <span className="text-accent-green ml-2">📍{record.booth}</span>}
        </p>
      </div>

      {/* 상태 배지 */}
      <div className="flex flex-col items-end gap-1.5 shrink-0">
        {hasOcr && (
          <span className="badge-complete text-[9px] font-bold px-2 py-1 rounded-full whitespace-nowrap">
            분석완료
          </span>
        )}
        {isProcessing && (
          <span className="badge-processing text-[9px] font-bold px-2 py-1 rounded-full whitespace-nowrap">
            분석중
          </span>
        )}
        {record.category && (
          <span className="text-[9px] text-text-muted bg-bg-elevated px-2 py-0.5 rounded-full">
            {record.category}
          </span>
        )}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-text-muted">
          <path d="M9 18l6-6-6-6" />
        </svg>
      </div>
    </div>
  );
};

export default RecordCard;
