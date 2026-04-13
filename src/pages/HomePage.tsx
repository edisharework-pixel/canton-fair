import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRecordStore } from '../stores/useRecordStore';
import SearchBar from '../components/common/SearchBar';
import EmptyState from '../components/common/EmptyState';
import RecordCard from '../components/record/RecordCard';
import ExportMenu from '../components/export/ExportMenu';
import CategoryPicker from '../components/record/CategoryPicker';
import { exportCSV, exportJSON, exportPDF, downloadFileWeb } from '../services/export';
import { formatDate } from '../utils/date';

const HomePage = () => {
  const navigate = useNavigate();
  const {
    records,
    isLoading,
    searchQuery,
    filterCategory,
    loadRecords,
    setSearchQuery,
    setFilterCategory,
    getRecordsByDate,
    getFilteredRecords,
  } = useRecordStore();

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const recordsByDate = getRecordsByDate();
  const filteredRecords = getFilteredRecords();

  const handleExportCSV = () => {
    const csv = exportCSV(filteredRecords);
    downloadFileWeb(csv, `canton-sourcer-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
  };

  const handleExportJSON = () => {
    const json = exportJSON(filteredRecords);
    downloadFileWeb(json, `canton-sourcer-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
  };

  const handleExportPDF = () => {
    exportPDF(filteredRecords);
  };

  const hasApiKey = !!(
    localStorage.getItem('cfs_claude_api_key') ||
    localStorage.getItem('cfs_google_api_key')
  );

  return (
    <div className="min-h-screen bg-bg-primary pb-24">
      <div className="header-spacer" />

      {/* Header */}
      <header className="px-5 pt-5 pb-2">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-text-primary tracking-tight">Canton Sourcer</h1>
          <ExportMenu onExportCSV={handleExportCSV} onExportJSON={handleExportJSON} onExportPDF={handleExportPDF} />
        </div>
      </header>

      {/* API key warning */}
      {!hasApiKey && (
        <button
          onClick={() => navigate('/settings')}
          className="mx-5 mt-2 mb-1 px-4 py-3 rounded-2xl bg-accent-gold/8 border border-accent-gold/15 flex items-center gap-3 w-[calc(100%-2.5rem)] active:bg-accent-gold/12 transition-colors"
        >
          <div className="w-8 h-8 rounded-xl bg-accent-gold/15 flex items-center justify-center shrink-0">
            <span className="text-sm">🔑</span>
          </div>
          <span className="text-xs text-accent-gold font-semibold text-left leading-relaxed">
            API 키를 설정하면 OCR 자동 추출이 가능합니다
          </span>
        </button>
      )}

      {/* Search */}
      <SearchBar
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="회사명, 제품, 태그, 담당자 등 검색"
      />

      {/* Category filter pills */}
      <div className="px-5 pb-3">
        <CategoryPicker value={filterCategory} onChange={setFilterCategory} />
      </div>

      {/* Records header */}
      {records.length > 0 && (
        <div className="px-5 flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-text-primary">소싱 기록</h2>
          <span className="text-xs text-text-muted uppercase tracking-wider font-semibold">
            {filteredRecords.length}건
          </span>
        </div>
      )}

      {/* Records list */}
      <div className="px-5 pb-8">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-accent-gold border-t-transparent rounded-full animate-spin" />
          </div>
        ) : records.length === 0 ? (
          <EmptyState
            icon="📝"
            message={`아직 기록이 없습니다.\n하단 카메라 버튼으로 시작하세요`}
          />
        ) : filteredRecords.length === 0 ? (
          <EmptyState icon="🔍" message="검색 결과가 없습니다" />
        ) : (
          Array.from(recordsByDate.entries()).map(([date, dateRecords]) => (
            <div key={date} className="mb-5">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-bold text-text-muted tracking-wide">
                  {formatDate(date)}
                </h3>
                <span className="text-[10px] text-text-muted">
                  {dateRecords.length}건
                </span>
              </div>
              <div className="flex flex-col gap-2.5">
                {dateRecords.map((record) => (
                  <RecordCard key={record.id} record={record} />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default HomePage;
