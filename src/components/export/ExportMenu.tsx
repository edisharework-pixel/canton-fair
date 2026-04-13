import { useState } from 'react';

interface ExportMenuProps {
  onExportCSV: () => void;
  onExportJSON: () => void;
  onExportPDF: () => void;
}

const ExportMenu = ({ onExportCSV, onExportJSON, onExportPDF }: ExportMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const items = [
    { label: 'PDF', desc: '보고서 형식', icon: '📄', action: onExportPDF, color: 'text-accent-red' },
    { label: 'CSV', desc: '엑셀 호환', icon: '📊', action: onExportCSV, color: 'text-accent-green' },
    { label: 'JSON', desc: '데이터 원본', icon: '💾', action: onExportJSON, color: 'text-accent-blue' },
  ];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 text-xs text-text-secondary px-3 py-2 bg-bg-elevated border border-border rounded-xl active:bg-bg-overlay transition-colors"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        내보내기
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-10 z-50 bg-bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden min-w-[180px] card-glow">
            <div className="px-4 py-2.5 border-b border-border">
              <p className="text-[10px] text-text-muted uppercase tracking-wider font-bold">내보내기 형식</p>
            </div>
            {items.map((item, i) => (
              <button
                key={item.label}
                onClick={() => {
                  item.action();
                  setIsOpen(false);
                }}
                className={`w-full px-4 py-3 text-left flex items-center gap-3 active:bg-bg-elevated transition-colors ${
                  i < items.length - 1 ? 'border-b border-border' : ''
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <div>
                  <p className={`text-sm font-bold ${item.color}`}>{item.label}</p>
                  <p className="text-[10px] text-text-muted">{item.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default ExportMenu;
