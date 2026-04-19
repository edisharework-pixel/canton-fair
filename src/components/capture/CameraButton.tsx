import type { PhotoType } from '../../utils/constants';
import { PHOTO_TYPE_LABELS } from '../../utils/constants';

interface CameraButtonProps {
  type: PhotoType;
  onCapture: (type: PhotoType) => void;
  count?: number;
}

// 3D 아이콘 이미지 매핑
const ICON_IMAGES: Partial<Record<PhotoType, string>> = {
  product: '/icons/product.png',
  card: '/icons/card.png',
  catalog: '/icons/memo.png',
};

const CameraButton = ({ type, onCapture, count = 0 }: CameraButtonProps) => {
  const iconSrc = ICON_IMAGES[type];

  return (
    <button
      type="button"
      onClick={() => onCapture(type)}
      className="relative flex flex-col items-center justify-center gap-3 bg-bg-surface border border-border rounded-2xl min-h-[130px] active:bg-bg-elevated active:scale-[0.97] transition-all card-glow"
    >
      {iconSrc ? (
        <img src={iconSrc} alt={PHOTO_TYPE_LABELS[type]} className="w-14 h-14 object-contain" />
      ) : (
        <div className="w-14 h-14 rounded-xl bg-bg-elevated border border-border-light flex items-center justify-center text-accent-gold">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
            <line x1="3" y1="9" x2="21" y2="9" />
            <line x1="9" y1="3" x2="9" y2="21" />
          </svg>
        </div>
      )}
      <span className="text-sm font-bold text-text-secondary">
        {PHOTO_TYPE_LABELS[type]}
      </span>
      {count > 0 && (
        <span className="absolute top-3 right-3 min-w-[22px] h-[22px] rounded-full bg-accent-gold text-bg-primary text-[11px] font-bold flex items-center justify-center px-1 shadow-md">
          {count}
        </span>
      )}
    </button>
  );
};

export default CameraButton;
