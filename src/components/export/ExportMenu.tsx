import { useState } from 'react';

interface ExportMenuProps {
  onExportCSV: () => void;
  onExportJSON: () => void;
  onExportPDF: () => void;
  onExportDetailCSV?: () => void;
  onExportDetailPDF?: () => void;
}

const ExportMenu = ({ onExportCSV, onExportJSON, onExportPDF, onExportDetailCSV, onExportDetailPDF }: ExportMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 text-sm font-bold text-text-secondary px-4 py-2.5 bg-bg-elevated border border-border rounded-xl active:bg-bg-overlay transition-colors"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        내보내기
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-12 z-50 bg-bg-surface border border-border rounded-2xl shadow-2xl overflow-hidden min-w-[240px] card-glow">

            {/* 일반 목록 */}
            <div className="px-4 py-2.5 border-b border-border">
              <p className="text-xs text-text-muted font-bold">일반 목록</p>
            </div>
            <button
              onClick={() => { onExportPDF(); setIsOpen(false); }}
              className="w-full px-4 py-3.5 text-left flex items-center gap-3 active:bg-bg-elevated border-b border-border"
            >
              <span className="text-lg">📄</span>
              <div>
                <p className="text-sm font-bold text-accent-red">PDF</p>
                <p className="text-[10px] text-text-muted">기본 정보만 포함</p>
              </div>
            </button>
            <button
              onClick={() => { onExportCSV(); setIsOpen(false); }}
              className="w-full px-4 py-3.5 text-left flex items-center gap-3 active:bg-bg-elevated border-b border-border"
            >
              <span className="text-lg">📊</span>
              <div>
                <p className="text-sm font-bold text-accent-green">CSV</p>
                <p className="text-[10px] text-text-muted">엑셀 호환</p>
              </div>
            </button>
            <button
              onClick={() => { onExportJSON(); setIsOpen(false); }}
              className="w-full px-4 py-3.5 text-left flex items-center gap-3 active:bg-bg-elevated border-b border-border"
            >
              <span className="text-lg">💾</span>
              <div>
                <p className="text-sm font-bold text-accent-blue">JSON</p>
                <p className="text-[10px] text-text-muted">데이터 원본</p>
              </div>
            </button>

            {/* 상세 내역 포함 */}
            <div className="px-4 py-2.5 border-b border-border bg-bg-elevated/50">
              <p className="text-xs text-accent-gold font-bold">상세 내역 포함</p>
            </div>
            <button
              onClick={() => { (onExportDetailPDF || onExportPDF)(); setIsOpen(false); }}
              className="w-full px-4 py-3.5 text-left flex items-center gap-3 active:bg-bg-elevated border-b border-border"
            >
              <span className="text-lg">📋</span>
              <div>
                <p className="text-sm font-bold text-accent-red">PDF (상세)</p>
                <p className="text-[10px] text-text-muted">메모, 태그, 주소 등 전체 정보</p>
              </div>
            </button>
            <button
              onClick={() => { (onExportDetailCSV || onExportCSV)(); setIsOpen(false); }}
              className="w-full px-4 py-3.5 text-left flex items-center gap-3 active:bg-bg-elevated"
            >
              <span className="text-lg">📑</span>
              <div>
                <p className="text-sm font-bold text-accent-green">CSV (상세)</p>
                <p className="text-[10px] text-text-muted">전체 필드 포함 엑셀</p>
              </div>
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default ExportMenu;
