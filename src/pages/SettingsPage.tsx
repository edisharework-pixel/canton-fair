import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { createBackup, restoreBackup, downloadBackup, pickBackupFile } from '../services/backup';
import { getAllRecords } from '../services/database';
import { useThemeStore } from '../stores/useThemeStore';

const STORAGE_KEY_PROVIDER = 'cfs_ocr_provider';
const STORAGE_KEY_CLAUDE = 'cfs_claude_api_key';
const STORAGE_KEY_GOOGLE = 'cfs_google_api_key';

type OCRProvider = 'claude' | 'google';

const SettingsPage = () => {
  const navigate = useNavigate();
  const [ocrProvider, setOcrProvider] = useState<OCRProvider>('claude');
  const [claudeKey, setClaudeKey] = useState('');
  const [googleKey, setGoogleKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  const { theme, toggleTheme } = useThemeStore();

  // 백업 관련 상태
  const [backupStatus, setBackupStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [backupMessage, setBackupMessage] = useState('');
  const [recordCount, setRecordCount] = useState(0);

  useEffect(() => {
    const provider = localStorage.getItem(STORAGE_KEY_PROVIDER) as OCRProvider | null;
    if (provider) setOcrProvider(provider);
    setClaudeKey(localStorage.getItem(STORAGE_KEY_CLAUDE) ?? '');
    setGoogleKey(localStorage.getItem(STORAGE_KEY_GOOGLE) ?? '');

    // 기록 수 로드
    getAllRecords().then((records) => setRecordCount(records.length));
  }, []);

  const saveAll = useCallback(() => {
    localStorage.setItem(STORAGE_KEY_PROVIDER, ocrProvider);
    localStorage.setItem(STORAGE_KEY_CLAUDE, claudeKey);
    localStorage.setItem(STORAGE_KEY_GOOGLE, googleKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }, [ocrProvider, claudeKey, googleKey]);

  const handleProviderChange = (p: OCRProvider) => {
    setOcrProvider(p);
    localStorage.setItem(STORAGE_KEY_PROVIDER, p);
  };

  const handleBackup = async () => {
    setBackupStatus('loading');
    setBackupMessage('백업 파일 생성 중...');
    try {
      const json = await createBackup();
      downloadBackup(json);
      setBackupStatus('done');
      setBackupMessage('백업 파일이 다운로드되었습니다');
      setTimeout(() => setBackupStatus('idle'), 3000);
    } catch {
      setBackupStatus('error');
      setBackupMessage('백업 생성에 실패했습니다');
      setTimeout(() => setBackupStatus('idle'), 3000);
    }
  };

  const handleRestore = async () => {
    try {
      const json = await pickBackupFile();
      setBackupStatus('loading');
      setBackupMessage('데이터 복원 중...');

      const result = await restoreBackup(json);
      setBackupStatus('done');
      setBackupMessage(
        `복원 완료: 기록 ${result.records}건, 사진 ${result.photos}장, 녹음 ${result.voiceClips}개`
      );

      // 기록 수 갱신
      const records = await getAllRecords();
      setRecordCount(records.length);

      setTimeout(() => setBackupStatus('idle'), 4000);
    } catch (err) {
      setBackupStatus('error');
      setBackupMessage(err instanceof Error ? err.message : '복원에 실패했습니다');
      setTimeout(() => setBackupStatus('idle'), 3000);
    }
  };

  const activeKey = ocrProvider === 'claude' ? claudeKey : googleKey;
  const hasKey = activeKey.length > 5;

  return (
    <div className="min-h-screen bg-bg-primary pb-24">
      {/* 상단 여백 */}
      <div className="header-spacer" />

      {/* Header */}
      <header className="sticky top-0 z-30 px-5 pt-6 pb-4">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1.5 text-text-secondary text-sm active:opacity-70 transition-opacity"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
            돌아가기
          </button>
          <span className="text-[10px] text-text-muted tracking-widest uppercase">Canton Sourcer</span>
        </div>
        <h1 className="text-2xl font-bold text-text-primary tracking-tight">설정</h1>
        <p className="text-sm text-text-secondary mt-1">OCR 및 앱 환경을 설정합니다</p>
      </header>

      <div className="px-5 pt-2 pb-8 flex flex-col gap-5">

        {/* 연결 상태 배너 */}
        <div className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl border ${
          hasKey
            ? 'bg-accent-green/8 border-accent-green/20'
            : 'bg-accent-red/8 border-accent-red/20'
        }`}>
          <div className={`w-3 h-3 rounded-full shrink-0 ${
            hasKey ? 'bg-accent-green shadow-[0_0_8px_rgba(45,212,160,0.4)]' : 'bg-accent-red shadow-[0_0_8px_rgba(240,96,96,0.4)]'
          }`} />
          <div>
            <p className={`text-sm font-bold ${hasKey ? 'text-accent-green' : 'text-accent-red'}`}>
              {hasKey ? `${ocrProvider === 'claude' ? 'Claude' : 'Google Gemini'} 연결됨` : 'API 키 미설정'}
            </p>
            <p className="text-xs text-text-muted mt-0.5">
              {hasKey ? '명함·간판 촬영 시 자동 텍스트 추출 활성화' : '아래에서 API 키를 입력해주세요'}
            </p>
          </div>
        </div>

        {/* 테마 설정 */}
        <div className="card-glow bg-bg-surface rounded-2xl overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between">
            <div>
              <p className="text-base text-text-primary font-bold">화면 모드</p>
              <p className="text-xs text-text-muted mt-0.5">
                {theme === 'dark' ? '다크 모드 사용 중' : '라이트 모드 사용 중'}
              </p>
            </div>
            <button
              onClick={toggleTheme}
              className={`relative w-14 h-8 rounded-full transition-colors ${
                theme === 'dark' ? 'bg-accent-gold' : 'bg-bg-overlay'
              }`}
            >
              <div className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow-md transition-transform flex items-center justify-center text-xs ${
                theme === 'dark' ? 'translate-x-7' : 'translate-x-1'
              }`}>
                {theme === 'dark' ? '🌙' : '☀️'}
              </div>
            </button>
          </div>
        </div>

        {/* OCR 제공자 선택 */}
        <div className="card-glow bg-bg-surface rounded-2xl overflow-hidden">
          <div className="px-5 pt-5 pb-3">
            <p className="text-base text-text-primary font-bold">OCR 엔진</p>
            <p className="text-xs text-text-muted mt-1">텍스트 인식에 사용할 AI를 선택하세요</p>
          </div>

          <div className="px-5 pb-5">
            <div className="flex gap-2 bg-bg-primary rounded-xl p-1.5">
              <button
                onClick={() => handleProviderChange('claude')}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${
                  ocrProvider === 'claude'
                    ? 'bg-accent-gold text-bg-primary shadow-lg shadow-accent-gold/20'
                    : 'text-text-muted hover:text-text-secondary'
                }`}
              >
                Claude
              </button>
              <button
                onClick={() => handleProviderChange('google')}
                className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${
                  ocrProvider === 'google'
                    ? 'bg-accent-gold text-bg-primary shadow-lg shadow-accent-gold/20'
                    : 'text-text-muted hover:text-text-secondary'
                }`}
              >
                Google Gemini
              </button>
            </div>
          </div>
        </div>

        {/* API 키 입력 */}
        <div className="card-glow bg-bg-surface rounded-2xl overflow-hidden">
          <div className="px-5 pt-5 pb-3">
            <p className="text-base text-text-primary font-bold">
              {ocrProvider === 'claude' ? 'Claude API 키' : 'Google Gemini API 키'}
            </p>
          </div>

          <div className="px-5 pb-4">
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                className="w-full bg-bg-primary border border-border-light rounded-xl px-4 py-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-gold/40 focus:ring-1 focus:ring-accent-gold/20 font-mono transition-all"
                placeholder={ocrProvider === 'claude' ? 'sk-ant-...' : 'AIza...'}
                value={ocrProvider === 'claude' ? claudeKey : googleKey}
                onChange={(e) => {
                  if (ocrProvider === 'claude') {
                    setClaudeKey(e.target.value);
                  } else {
                    setGoogleKey(e.target.value);
                  }
                }}
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted text-xs px-3 py-1.5 bg-bg-elevated rounded-lg active:bg-bg-overlay transition-colors"
              >
                {showKey ? '숨기기' : '보기'}
              </button>
            </div>
            <p className="text-xs text-text-muted mt-3 leading-relaxed">
              {ocrProvider === 'claude'
                ? '→ console.anthropic.com 에서 발급'
                : '→ aistudio.google.com 에서 발급 (무료)'}
            </p>
          </div>

          {/* 저장 버튼 */}
          <div className="px-5 pb-5">
            <button
              onClick={saveAll}
              className={`w-full py-4 rounded-xl font-bold text-base transition-all active:scale-[0.98] ${
                saved
                  ? 'bg-accent-green text-white shadow-lg shadow-accent-green/20'
                  : hasKey
                    ? 'bg-accent-gold text-bg-primary shadow-lg shadow-accent-gold/25'
                    : 'bg-bg-elevated text-text-muted border border-border-light'
              }`}
            >
              {saved ? '저장 완료' : 'API 키 저장'}
            </button>
          </div>
        </div>

        {/* === 백업 / 복원 섹션 === */}
        <div className="card-glow bg-bg-surface rounded-2xl overflow-hidden">
          <div className="px-5 pt-5 pb-3">
            <p className="text-base text-text-primary font-bold">데이터 백업</p>
            <p className="text-xs text-text-muted mt-1">
              기록 {recordCount}건 · 사진과 녹음 포함
            </p>
          </div>

          {/* 백업 상태 메시지 */}
          {backupStatus !== 'idle' && (
            <div className={`mx-5 mb-3 px-4 py-3 rounded-xl flex items-center gap-2.5 ${
              backupStatus === 'loading' ? 'bg-accent-blue/10 border border-accent-blue/20' :
              backupStatus === 'done' ? 'bg-accent-green/10 border border-accent-green/20' :
              'bg-accent-red/10 border border-accent-red/20'
            }`}>
              {backupStatus === 'loading' && (
                <div className="w-4 h-4 border-2 border-accent-blue border-t-transparent rounded-full animate-spin shrink-0" />
              )}
              <p className={`text-xs font-semibold ${
                backupStatus === 'loading' ? 'text-accent-blue' :
                backupStatus === 'done' ? 'text-accent-green' :
                'text-accent-red'
              }`}>
                {backupMessage}
              </p>
            </div>
          )}

          <div className="px-5 pb-5 flex flex-col gap-3">
            {/* 백업 다운로드 */}
            <button
              onClick={handleBackup}
              disabled={backupStatus === 'loading'}
              className="w-full py-4 rounded-xl font-bold text-sm bg-accent-blue text-white shadow-lg shadow-accent-blue/20 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              백업 파일 다운로드
            </button>

            {/* 복원 */}
            <button
              onClick={handleRestore}
              disabled={backupStatus === 'loading'}
              className="w-full py-4 rounded-xl font-bold text-sm bg-bg-elevated text-text-primary border border-border-light active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              백업 파일에서 복원
            </button>
          </div>
        </div>

        {/* 앱 정보 */}
        <div className="card-glow bg-bg-surface rounded-2xl px-5 py-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-text-secondary">앱 버전</span>
            <span className="text-sm text-text-primary font-mono">v1.0</span>
          </div>
          <div className="border-t border-border mt-3 pt-3 flex items-center justify-between">
            <span className="text-sm text-text-secondary">개발</span>
            <span className="text-sm text-text-primary">에디톨로지(주)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
