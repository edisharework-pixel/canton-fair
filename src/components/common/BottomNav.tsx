import { useNavigate, useLocation } from 'react-router-dom';
import { useRecordStore } from '../../stores/useRecordStore';

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;

  // 캡처/상세 페이지에서는 숨김
  if (path.startsWith('/capture') || path.startsWith('/detail')) return null;

  const isHome = path === '/';
  const isSettings = path === '/settings';

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 safe-area-bottom">
      <div className="bg-bg-surface/95 backdrop-blur-xl border-t border-border">
        <div className="flex items-end justify-around max-w-md mx-auto px-2 pt-1 pb-2">
          {/* HOME */}
          <button
            onClick={() => navigate('/')}
            className={`flex flex-col items-center gap-0.5 py-2 px-5 rounded-xl transition-all ${
              isHome ? 'text-accent-gold bg-accent-gold/10' : 'text-text-muted active:text-text-secondary'
            }`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill={isHome ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            </svg>
            <span className="text-[10px] font-bold tracking-wide">목록</span>
          </button>

          {/* 가운데 카메라 FAB */}
          <button
            onClick={async () => {
              const id = await useRecordStore.getState().createNewRecord();
              navigate(`/capture/${id}`);
            }}
            className="relative -mt-5 w-14 h-14 rounded-full bg-accent-gold text-bg-primary flex items-center justify-center shadow-xl shadow-accent-gold/30 active:scale-90 transition-transform"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
          </button>

          {/* SETTINGS */}
          <button
            onClick={() => navigate('/settings')}
            className={`flex flex-col items-center gap-0.5 py-2 px-5 rounded-xl transition-all ${
              isSettings ? 'text-accent-gold bg-accent-gold/10' : 'text-text-muted active:text-text-secondary'
            }`}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span className="text-[10px] font-bold tracking-wide">SETTINGS</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;
