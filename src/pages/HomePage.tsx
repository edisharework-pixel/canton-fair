import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRecordStore } from '../stores/useRecordStore';
import SearchBar from '../components/common/SearchBar';
import EmptyState from '../components/common/EmptyState';
import RecordCard from '../components/record/RecordCard';
import ExportMenu from '../components/export/ExportMenu';
import CategoryPicker from '../components/record/CategoryPicker';
import { exportCSV, exportJSON, exportPDF, exportDetailCSV, exportDetailPDF, downloadFileWeb } from '../services/export';
import { formatDate } from '../utils/date';

/** 스켈레톤 카드 */
const SkeletonCard = () => (
  <div className="bg-bg-surface rounded-lg p-4 flex gap-4 items-start card-glow">
    <div className="skeleton shrink-0 w-24 h-24 rounded-lg" />
    <div className="flex-1 space-y-2.5">
      <div className="skeleton h-4 w-3/4 rounded" />
      <div className="skeleton h-3 w-1/2 rounded" />
      <div className="flex gap-2">
        <div className="skeleton h-5 w-16 rounded-full" />
        <div className="skeleton h-5 w-12 rounded-full" />
      </div>
    </div>
    <div className="skeleton shrink-0 w-12 h-12 rounded-lg" />
  </div>
);

/** 대시보드 통계 */
const DashboardStats = ({ records }: { records: { category: string; rating: number; date: string }[] }) => {
  const today = new Date().toISOString().slice(0, 10);
  const todayCount = records.filter((r) => r.date === today).length;
  const totalCount = records.length;

  // 카테고리 분포 (상위 3개)
  const catMap = new Map<string, number>();
  records.forEach((r) => {
    if (r.category) catMap.set(r.category, (catMap.get(r.category) || 0) + 1);
  });
  const topCategories = Array.from(catMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  // 평균 관심도
  const rated = records.filter((r) => r.rating > 0);
  const avgRating = rated.length > 0 ? (rated.reduce((s, r) => s + r.rating, 0) / rated.length).toFixed(1) : '-';

  return (
    <div className="grid grid-cols-3 gap-2.5 mb-4 stagger-item">
      <div className="stat-card text-center">
        <p className="text-2xl font-bold text-accent-gold font-headline">{todayCount}</p>
        <p className="text-[10px] text-text-muted uppercase tracking-wider font-semibold mt-1">오늘</p>
      </div>
      <div className="stat-card text-center">
        <p className="text-2xl font-bold text-text-primary font-headline">{totalCount}</p>
        <p className="text-[10px] text-text-muted uppercase tracking-wider font-semibold mt-1">전체</p>
      </div>
      <div className="stat-card text-center">
        <p className="text-2xl font-bold text-accent-blue font-headline">{avgRating}</p>
        <p className="text-[10px] text-text-muted uppercase tracking-wider font-semibold mt-1">평균 관심</p>
      </div>
      {topCategories.length > 0 && (
        <div className="col-span-3 stat-card flex items-center gap-2 overflow-x-auto">
          <span className="text-[10px] text-text-muted uppercase tracking-wider font-semibold shrink-0">TOP</span>
          {topCategories.map(([cat, count]) => (
            <span key={cat} className="inline-flex items-center gap-1 bg-accent-gold/10 text-accent-gold text-[11px] font-semibold px-2.5 py-1 rounded-full whitespace-nowrap">
              {cat} <span className="text-text-muted">{count}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

const HomePage = () => {
  const navigate = useNavigate();
  const {
    records, isLoading, searchQuery, filterCategory,
    loadRecords, setSearchQuery, setFilterCategory,
    getRecordsByDate, getFilteredRecords,
  } = useRecordStore();

  useEffect(() => { loadRecords(); }, [loadRecords]);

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
  const handleExportPDF = () => { exportPDF(filteredRecords); };
  const handleExportDetailCSV = () => {
    const csv = exportDetailCSV(filteredRecords);
    downloadFileWeb(csv, `canton-sourcer-detail-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv');
  };
  const handleExportDetailPDF = () => { exportDetailPDF(filteredRecords); };

  const hasApiKey = !!(localStorage.getItem('cfs_claude_api_key') || localStorage.getItem('cfs_google_api_key') || localStorage.getItem('cfs_openai_api_key'));

  return (
    <div className="min-h-screen bg-bg-primary pb-24">
      {/* Header */}
      <header className="bg-bg-primary/80 backdrop-blur-xl border-b border-border-light sticky top-0 z-40 w-full">
        <div className="header-spacer" />
        <div className="flex items-center justify-between px-5 py-3">
          <h1 className="font-headline font-bold text-2xl tracking-tight text-accent-gold">Archives</h1>
          <ExportMenu
            onExportCSV={handleExportCSV}
            onExportJSON={handleExportJSON}
            onExportPDF={handleExportPDF}
            onExportDetailCSV={handleExportDetailCSV}
            onExportDetailPDF={handleExportDetailPDF}
          />
        </div>

        {/* Search */}
        <div className="px-5 pb-3">
          <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Search archives..." />
        </div>

        {/* Category filter */}
        <div className="px-5 pb-3">
          <CategoryPicker value={filterCategory} onChange={setFilterCategory} />
        </div>
      </header>

      {/* API key warning */}
      {!hasApiKey && (
        <button
          onClick={() => navigate('/settings')}
          className="mx-5 mt-3 mb-1 px-4 py-3 rounded-lg bg-accent-gold/8 border border-accent-gold/15 flex items-center gap-3 w-[calc(100%-2.5rem)] active:bg-accent-gold/12"
        >
          <span className="text-sm">🔑</span>
          <span className="text-xs text-accent-gold font-semibold">API 키를 설정하면 OCR 자동 추출이 가능합니다</span>
        </button>
      )}

      {/* Records */}
      <main className="px-5 py-4 max-w-3xl mx-auto space-y-6">
        {isLoading ? (
          /* 스켈레톤 로딩 */
          <div className="space-y-3">
            <div className="skeleton h-4 w-24 rounded mb-4" />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : records.length === 0 ? (
          <EmptyState
            icon="📝"
            message={`아직 기록이 없습니다.\n하단 카메라 버튼을 눌러 첫 번째 소싱 기록을 시작하세요!`}
            actionLabel="새 기록 시작"
            onAction={async () => {
              const id = await useRecordStore.getState().createNewRecord();
              navigate(`/capture/${id}`);
            }}
          />
        ) : filteredRecords.length === 0 ? (
          <EmptyState icon="🔍" message="검색 결과가 없습니다" />
        ) : (
          <>
            {/* 대시보드 통계 */}
            {!searchQuery && !filterCategory && (
              <DashboardStats records={records} />
            )}

            {Array.from(recordsByDate.entries()).map(([date, dateRecords]) => (
              <section key={date} className="space-y-3 stagger-item">
                <h2 className="font-headline font-semibold text-sm text-text-primary tracking-tight border-b border-bg-overlay pb-2">
                  {formatDate(date)}
                  <span className="ml-2 text-text-muted font-normal text-xs">{dateRecords.length}건</span>
                </h2>
                {dateRecords.map((record, idx) => (
                  <RecordCard key={record.id} record={record} index={idx} />
                ))}
              </section>
            ))}
          </>
        )}
      </main>
    </div>
  );
};

export default HomePage;
