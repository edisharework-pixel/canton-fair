interface EmptyStateProps {
  message: string;
  icon?: string;
  actionLabel?: string;
  onAction?: () => void;
}

/** SVG 일러스트 — 빈 문서 */
const EmptyIllustration = () => (
  <svg width="120" height="120" viewBox="0 0 120 120" fill="none" className="animate-float">
    {/* 배경 원 */}
    <circle cx="60" cy="60" r="50" fill="var(--color-bg-elevated)" />
    {/* 문서 */}
    <rect x="38" y="28" width="44" height="56" rx="4" fill="var(--color-bg-surface)" stroke="var(--color-border)" strokeWidth="1.5" />
    {/* 줄 */}
    <rect x="46" y="40" width="28" height="3" rx="1.5" fill="var(--color-border)" />
    <rect x="46" y="48" width="22" height="3" rx="1.5" fill="var(--color-border)" opacity="0.6" />
    <rect x="46" y="56" width="26" height="3" rx="1.5" fill="var(--color-border)" opacity="0.4" />
    {/* 플러스 아이콘 */}
    <circle cx="78" cy="74" r="14" fill="var(--color-accent-gold)" opacity="0.9" />
    <rect x="76" y="66" width="4" height="16" rx="2" fill="var(--color-bg-primary)" />
    <rect x="70" y="72" width="16" height="4" rx="2" fill="var(--color-bg-primary)" />
  </svg>
);

/** SVG 일러스트 — 검색 결과 없음 */
const SearchIllustration = () => (
  <svg width="100" height="100" viewBox="0 0 100 100" fill="none" className="animate-float">
    <circle cx="50" cy="50" r="40" fill="var(--color-bg-elevated)" />
    {/* 돋보기 */}
    <circle cx="44" cy="44" r="16" stroke="var(--color-border)" strokeWidth="3" fill="none" />
    <line x1="55" y1="55" x2="68" y2="68" stroke="var(--color-border)" strokeWidth="3" strokeLinecap="round" />
    {/* X 표시 */}
    <line x1="38" y1="38" x2="50" y2="50" stroke="var(--color-accent-red)" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
    <line x1="50" y1="38" x2="38" y2="50" stroke="var(--color-accent-red)" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
  </svg>
);

const EmptyState = ({ message, icon, actionLabel, onAction }: EmptyStateProps) => {
  const isSearch = icon === '🔍';

  return (
    <div className="flex flex-col items-center justify-center py-16 px-8">
      {isSearch ? <SearchIllustration /> : <EmptyIllustration />}
      <p className="text-text-muted text-center text-sm leading-relaxed mt-5 whitespace-pre-line">
        {message}
      </p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-4 px-5 py-2.5 bg-accent-gold text-bg-primary text-sm font-bold rounded-xl shadow-lg shadow-accent-gold/25 active:opacity-80 transition-opacity"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
