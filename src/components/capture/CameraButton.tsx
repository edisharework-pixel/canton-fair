import type { PhotoType } from '../../utils/constants';
import { PHOTO_TYPE_LABELS } from '../../utils/constants';

interface CameraButtonProps {
  type: PhotoType;
  onCapture: (type: PhotoType) => void;
  count?: number;
}

const ICONS: Record<string, React.ReactNode> = {
  product: (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  ),
  sign: (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="3" y1="15" x2="21" y2="15" />
      <line x1="9" y1="3" x2="9" y2="21" />
      <line x1="15" y1="3" x2="15" y2="21" />
    </svg>
  ),
  card: (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  catalog: (
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
};

const CameraButton = ({ type, onCapture, count = 0 }: CameraButtonProps) => {
  return (
    <button
      type="button"
      onClick={() => onCapture(type)}
      className="relative flex flex-col items-center justify-center gap-3 bg-bg-surface border border-border rounded-2xl min-h-[130px] active:bg-bg-elevated active:scale-[0.97] transition-all card-glow"
    >
      {/* 아이콘 원형 배경 */}
      <div className="w-14 h-14 rounded-xl bg-bg-elevated border border-border-light flex items-center justify-center text-accent-gold">
        {ICONS[type] || <span className="text-2xl">{PHOTO_TYPE_LABELS[type]}</span>}
      </div>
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
