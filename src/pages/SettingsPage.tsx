import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { createBackup, restoreBackup, downloadBackup, pickBackupFile } from '../services/backup';
import { downloadHTMLReport } from '../services/htmlReport';
import { getAllRecords } from '../services/database';
import { useThemeStore } from '../stores/useThemeStore';
import { getSyncServerUrl, setSyncServerUrl, syncToServer, testServerConnection } from '../services/sync';

const STORAGE_KEY_PROVIDER = 'cfs_ocr_provider';
const STORAGE_KEY_CLAUDE = 'cfs_claude_api_key';
const STORAGE_KEY_GOOGLE = 'cfs_google_api_key';
const STORAGE_KEY_OPENAI = 'cfs_openai_api_key';

type OCRProvider = 'claude' | 'google' | 'openai';

const PROVIDERS: { key: OCRProvider; label: string; desc: string; placeholder: string; help: string }[] = [
  { key: 'claude', label: 'Claude', desc: 'Anthropic', placeholder: 'sk-ant-...', help: '→ console.anthropic.com 에서 발급' },
  { key: 'google', label: 'Gemini', desc: 'Google', placeholder: 'AIza...', help: '→ aistudio.google.com 에서 발급 (무료)' },
  { key: 'openai', label: 'ChatGPT', desc: 'OpenAI', placeholder: 'sk-proj-...', help: '→ platform.openai.com 에서 발급' },
];

const SettingsPage = () => {
  const navigate = useNavigate();
  const [ocrProvider, setOcrProvider] = useState<OCRProvider>('claude');
  const [claudeKey, setClaudeKey] = useState('');
  const [googleKey, setGoogleKey] = useState('');
  const [openaiKey, setOpenaiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  const { theme, toggleTheme } = useThemeStore();

  const [backupStatus, setBackupStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [backupMessage, setBackupMessage] = useState('');
  const [recordCount, setRecordCount] = useState(0);

  // 동기화 관련
  const [syncUrl, setSyncUrl] = useState('');
  const [syncStatus, setSyncStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [syncMessage, setSyncMessage] = useState('');
  const [serverConnected, setServerConnected] = useState(false);

  useEffect(() => {
    const provider = localStorage.getItem(STORAGE_KEY_PROVIDER) as OCRProvider | null;
    if (provider) setOcrProvider(provider);
    setClaudeKey(localStorage.getItem(STORAGE_KEY_CLAUDE) ?? '');
    setGoogleKey(localStorage.getItem(STORAGE_KEY_GOOGLE) ?? '');
    setOpenaiKey(localStorage.getItem(STORAGE_KEY_OPENAI) ?? '');
    getAllRecords().then((records) => setRecordCount(records.length));

    // 동기화 서버 URL 로드 + 연결 테스트
    const savedUrl = getSyncServerUrl();
    setSyncUrl(savedUrl);
    if (savedUrl) {
      testServerConnection().then((r) => setServerConnected(r.connected));
    }
  }, []);

  const saveAll = useCallback(() => {
    localStorage.setItem(STORAGE_KEY_PROVIDER, ocrProvider);
    localStorage.setItem(STORAGE_KEY_CLAUDE, claudeKey);
    localStorage.setItem(STORAGE_KEY_GOOGLE, googleKey);
    localStorage.setItem(STORAGE_KEY_OPENAI, openaiKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }, [ocrProvider, claudeKey, googleKey, openaiKey]);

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
      setBackupMessage(`복원 완료: 기록 ${result.records}건, 사진 ${result.photos}장, 녹음 ${result.voiceClips}개`);
      const records = await getAllRecords();
      setRecordCount(records.length);
      setTimeout(() => setBackupStatus('idle'), 4000);
    } catch (err) {
      setBackupStatus('error');
      setBackupMessage(err instanceof Error ? err.message : '복원에 실패했습니다');
      setTimeout(() => setBackupStatus('idle'), 3000);
    }
  };

  const currentProvider = PROVIDERS.find((p) => p.key === ocrProvider)!;
  const activeKey = ocrProvider === 'claude' ? claudeKey : ocrProvider === 'google' ? googleKey : openaiKey;
  const hasKey = activeKey.length > 5;

  const setActiveKey = (val: string) => {
    if (ocrProvider === 'claude') setClaudeKey(val);
    else if (ocrProvider === 'google') setGoogleKey(val);
    else setOpenaiKey(val);
  };

  return (
    <div className="min-h-screen bg-bg-primary pb-24">
      <div className="header-spacer" />

      <header className="sticky top-0 z-30 px-5 pt-6 pb-4">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate('/')} className="flex items-center gap-1.5 text-text-secondary text-sm active:opacity-70">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
            돌아가기
          </button>
          <span className="text-[10px] text-text-muted tracking-widest uppercase">Canton Sourcer</span>
        </div>
        <h1 className="text-2xl font-bold text-text-primary tracking-tight">설정</h1>
        <p className="text-sm text-text-secondary mt-1">AI 엔진 및 앱 환경을 설정합니다</p>
      </header>

      <div className="px-5 pt-2 pb-8 flex flex-col gap-5">

        {/* 연결 상태 배너 */}
        <div className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl border ${
          hasKey ? 'bg-accent-green/8 border-accent-green/20' : 'bg-accent-red/8 border-accent-red/20'
        }`}>
          <div className={`w-3 h-3 rounded-full shrink-0 ${
            hasKey ? 'bg-accent-green shadow-[0_0_8px_rgba(45,212,160,0.4)]' : 'bg-accent-red shadow-[0_0_8px_rgba(240,96,96,0.4)]'
          }`} />
          <div>
            <p className={`text-sm font-bold ${hasKey ? 'text-accent-green' : 'text-accent-red'}`}>
              {hasKey ? `${currentProvider.label} 연결됨` : 'API 키 미설정'}
            </p>
            <p className="text-xs text-text-muted mt-0.5">
              {hasKey ? 'OCR · 태그 · 제품 분석 활성화' : '아래에서 AI를 선택하고 API 키를 입력해주세요'}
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

        {/* AI 엔진 선택 */}
        <div className="card-glow bg-bg-surface rounded-2xl overflow-hidden">
          <div className="px-5 pt-5 pb-3">
            <p className="text-base text-text-primary font-bold">AI 엔진 선택</p>
            <p className="text-xs text-text-muted mt-1">OCR, 태그 생성, 제품 분석에 사용할 AI</p>
          </div>

          <div className="px-5 pb-5">
            <div className="flex gap-2 bg-bg-primary rounded-xl p-1.5">
              {PROVIDERS.map((p) => (
                <button
                  key={p.key}
                  onClick={() => handleProviderChange(p.key)}
                  className={`flex-1 py-3 rounded-xl text-center transition-all ${
                    ocrProvider === p.key
                      ? 'bg-accent-gold text-bg-primary shadow-lg shadow-accent-gold/20'
                      : 'text-text-muted hover:text-text-secondary'
                  }`}
                >
                  <p className="text-sm font-bold">{p.label}</p>
                  <p className={`text-[9px] mt-0.5 ${ocrProvider === p.key ? 'text-bg-primary/70' : 'text-text-muted'}`}>{p.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* API 키 입력 */}
        <div className="card-glow bg-bg-surface rounded-2xl overflow-hidden">
          <div className="px-5 pt-5 pb-3">
            <p className="text-base text-text-primary font-bold">
              {currentProvider.label} API 키
            </p>
          </div>

          <div className="px-5 pb-4">
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                className="w-full bg-bg-primary border border-border-light rounded-xl px-4 py-4 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-gold/40 focus:ring-1 focus:ring-accent-gold/20 font-mono transition-all"
                placeholder={currentProvider.placeholder}
                value={activeKey}
                onChange={(e) => setActiveKey(e.target.value)}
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
              {currentProvider.help}
            </p>
          </div>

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

        {/* 백업 / 복원 */}
        <div className="card-glow bg-bg-surface rounded-2xl overflow-hidden">
          <div className="px-5 pt-5 pb-3">
            <p className="text-base text-text-primary font-bold">데이터 백업</p>
            <p className="text-xs text-text-muted mt-1">기록 {recordCount}건 · 사진과 녹음 포함</p>
          </div>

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
                backupStatus === 'done' ? 'text-accent-green' : 'text-accent-red'
              }`}>{backupMessage}</p>
            </div>
          )}

          <div className="px-5 pb-5 flex flex-col gap-3">
            <button onClick={handleBackup} disabled={backupStatus === 'loading'}
              className="w-full py-4 rounded-xl font-bold text-sm bg-accent-blue text-white shadow-lg shadow-accent-blue/20 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
              백업 파일 다운로드
            </button>
            <button onClick={handleRestore} disabled={backupStatus === 'loading'}
              className="w-full py-4 rounded-xl font-bold text-sm bg-bg-elevated text-text-primary border border-border-light active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></svg>
              백업 파일에서 복원
            </button>

            {/* 웹 리포트 */}
            <button
              onClick={async () => {
                setBackupStatus('loading');
                setBackupMessage('웹 리포트 생성 중...');
                try {
                  await downloadHTMLReport((msg) => setBackupMessage(msg));
                  setBackupStatus('done');
                  setBackupMessage('HTML 리포트가 다운로드되었습니다');
                  setTimeout(() => setBackupStatus('idle'), 3000);
                } catch {
                  setBackupStatus('error');
                  setBackupMessage('리포트 생성 실패');
                  setTimeout(() => setBackupStatus('idle'), 3000);
                }
              }}
              disabled={backupStatus === 'loading'}
              className="w-full py-4 rounded-xl font-bold text-sm bg-accent-gold/15 text-accent-gold border border-accent-gold/20 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              웹 리포트 (이미지 포함 HTML)
            </button>
          </div>
        </div>

        {/* PC 실시간 동기화 */}
        <div className="card-glow bg-bg-surface rounded-2xl overflow-hidden">
          <div className="px-5 pt-5 pb-3">
            <p className="text-base text-text-primary font-bold">PC 실시간 동기화</p>
            <p className="text-xs text-text-muted mt-1">같은 Wi-Fi에서 PC 브라우저로 데이터 확인</p>
          </div>

          {/* 서버 연결 상태 */}
          <div className={`mx-5 mb-3 px-4 py-2.5 rounded-xl flex items-center gap-2.5 ${
            serverConnected ? 'bg-accent-green/8 border border-accent-green/20' : 'bg-bg-elevated border border-border'
          }`}>
            <div className={`w-2.5 h-2.5 rounded-full ${serverConnected ? 'bg-accent-green' : 'bg-text-muted'}`} />
            <span className={`text-xs font-semibold ${serverConnected ? 'text-accent-green' : 'text-text-muted'}`}>
              {serverConnected ? '서버 연결됨' : '서버 미연결'}
            </span>
          </div>

          {/* 서버 URL 입력 */}
          <div className="px-5 pb-3">
            <label className="text-xs font-semibold text-text-secondary mb-1 block">서버 주소</label>
            <div className="flex gap-2">
              <input
                type="url"
                className="flex-1 bg-bg-primary border border-border-light rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-gold/40 font-mono"
                placeholder="http://192.168.0.10:3300"
                value={syncUrl}
                onChange={(e) => setSyncUrl(e.target.value)}
              />
              <button
                onClick={() => {
                  setSyncServerUrl(syncUrl);
                  testServerConnection().then((r) => {
                    setServerConnected(r.connected);
                    setSyncMessage(r.connected ? `연결 성공! 서버에 ${r.records}건 저장됨` : '연결 실패. 주소를 확인하세요.');
                    setSyncStatus(r.connected ? 'done' : 'error');
                    setTimeout(() => setSyncStatus('idle'), 3000);
                  });
                }}
                className="px-4 py-3 bg-bg-elevated rounded-xl text-sm font-bold text-text-secondary active:bg-bg-overlay"
              >
                테스트
              </button>
            </div>
          </div>

          {/* 동기화 상태 메시지 */}
          {syncStatus !== 'idle' && (
            <div className={`mx-5 mb-3 px-4 py-3 rounded-xl ${
              syncStatus === 'loading' ? 'bg-accent-blue/10 border border-accent-blue/20' :
              syncStatus === 'done' ? 'bg-accent-green/10 border border-accent-green/20' :
              'bg-accent-red/10 border border-accent-red/20'
            }`}>
              <p className={`text-xs font-semibold ${
                syncStatus === 'loading' ? 'text-accent-blue' :
                syncStatus === 'done' ? 'text-accent-green' : 'text-accent-red'
              }`}>{syncMessage}</p>
            </div>
          )}

          {/* 동기화 버튼 */}
          <div className="px-5 pb-5">
            <button
              onClick={async () => {
                setSyncStatus('loading');
                setSyncMessage('동기화 중...');
                try {
                  const msg = await syncToServer((m) => setSyncMessage(m));
                  setSyncStatus('done');
                  setSyncMessage(msg);
                  setTimeout(() => setSyncStatus('idle'), 4000);
                } catch (err) {
                  setSyncStatus('error');
                  setSyncMessage(err instanceof Error ? err.message : '동기화 실패');
                  setTimeout(() => setSyncStatus('idle'), 4000);
                }
              }}
              disabled={syncStatus === 'loading' || !syncUrl}
              className="w-full py-4 rounded-xl font-bold text-sm bg-accent-gold text-on-primary shadow-lg shadow-accent-gold/20 active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {syncStatus === 'loading' ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  동기화 중...
                </>
              ) : '📡 PC로 동기화'}
            </button>
          </div>
        </div>

        {/* 도움말 */}
        <button
          onClick={() => navigate('/help')}
          className="card-glow bg-bg-surface rounded-2xl overflow-hidden w-full text-left active:bg-bg-elevated transition-colors"
        >
          <div className="px-5 py-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-accent-gold/15 flex items-center justify-center shrink-0">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-gold">
                <circle cx="12" cy="12" r="10" />
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-base text-text-primary font-bold">도움말</p>
              <p className="text-xs text-text-muted mt-0.5">사용법, 따라하기, 자주 묻는 질문</p>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-text-muted">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </div>
        </button>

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
