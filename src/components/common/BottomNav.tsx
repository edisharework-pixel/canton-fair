import { useNavigate, useLocation } from 'react-router-dom';
import { useRecordStore } from '../../stores/useRecordStore';

const BottomNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;

  if (path.startsWith('/capture') || path.startsWith('/detail') || path === '/help') return null;

  const isHome = path === '/';
  const isSettings = path === '/settings';

  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 h-20 bg-bg-primary/90 backdrop-blur-2xl border-t border-border-light shadow-[0_-4px_20px_-5px_rgba(0,0,0,0.05)] rounded-t-xl safe-area-bottom">
      {/* 목록 */}
      <button
        onClick={() => navigate('/')}
        className={`flex flex-col items-center justify-center pt-2 w-full ${
          isHome ? 'text-accent-gold border-t-2 border-accent-gold' : 'text-text-muted'
        }`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill={isHome ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8">
          <path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z" />
          <line x1="7" y1="8" x2="17" y2="8" /><line x1="7" y1="12" x2="17" y2="12" /><line x1="7" y1="16" x2="12" y2="16" />
        </svg>
        <span className="text-[10px] uppercase tracking-widest font-semibold mt-1">목록</span>
      </button>

      {/* 카메라 FAB */}
      <div className="relative -mt-8">
        <button
          onClick={async () => {
            const id = await useRecordStore.getState().createNewRecord();
            navigate(`/capture/${id}`);
          }}
          className="w-16 h-16 rounded-full fab-gradient flex items-center justify-center text-on-primary active:scale-95 transition-transform"
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
        </button>
      </div>

      {/* 설정 */}
      <button
        onClick={() => navigate('/settings')}
        className={`flex flex-col items-center justify-center pt-2 w-full ${
          isSettings ? 'text-accent-gold border-t-2 border-accent-gold' : 'text-text-muted'
        }`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
        <span className="text-[10px] uppercase tracking-widest font-semibold mt-1">설정</span>
      </button>
    </nav>
  );
};

export default BottomNav;
