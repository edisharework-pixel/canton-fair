import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { useEffect, useState, type ReactNode } from 'react';
import { ToastProvider } from './components/common/Toast';
import BottomNav from './components/common/BottomNav';
import HomePage from './pages/HomePage';
import CapturePage from './pages/CapturePage';
import DetailPage from './pages/DetailPage';
import SettingsPage from './pages/SettingsPage';
import HelpPage from './pages/HelpPage';
// 테마 초기화 (import만으로 실행)
import './stores/useThemeStore';

/** 페이지 전환 애니메이션 래퍼 */
const PageTransition = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const [displayKey, setDisplayKey] = useState(location.key);

  useEffect(() => {
    setDisplayKey(location.key);
  }, [location.key]);

  return (
    <div key={displayKey} className="page-transition">
      {children}
    </div>
  );
};

const AppRoutes = () => {
  return (
    <PageTransition>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/capture" element={<CapturePage />} />
        <Route path="/capture/:id" element={<CapturePage />} />
        <Route path="/detail/:id" element={<DetailPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/help" element={<HelpPage />} />
      </Routes>
    </PageTransition>
  );
};

const App = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AppRoutes />
        <BottomNav />
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
