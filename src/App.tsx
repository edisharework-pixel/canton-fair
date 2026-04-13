import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/common/Toast';
import BottomNav from './components/common/BottomNav';
import HomePage from './pages/HomePage';
import CapturePage from './pages/CapturePage';
import DetailPage from './pages/DetailPage';
import SettingsPage from './pages/SettingsPage';
// 테마 초기화 (import만으로 실행)
import './stores/useThemeStore';

const App = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/capture" element={<CapturePage />} />
          <Route path="/capture/:id" element={<CapturePage />} />
          <Route path="/detail/:id" element={<DetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
        <BottomNav />
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
