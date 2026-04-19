import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface Section {
  id: string;
  icon: string;
  title: string;
  content: React.ReactNode;
}

const HelpPage = () => {
  const navigate = useNavigate();
  const [openId, setOpenId] = useState<string | null>('start');

  const toggle = (id: string) => setOpenId(openId === id ? null : id);

  const sections: Section[] = [
    {
      id: 'start',
      icon: '🚀',
      title: '시작하기',
      content: (
        <div className="flex flex-col gap-3">
          <Step n={1} text="앱을 열면 목록 화면이 보입니다" />
          <Step n={2} text="하단 SETTINGS 버튼을 누르세요" />
          <Step n={3} text="AI 엔진을 선택하세요 (Claude / Gemini / ChatGPT)" />
          <Step n={4} text="API 키를 입력하고 저장하세요" />
          <Step n={5} text="'연결됨' 표시가 나오면 준비 완료!" />
          <Tip text="API 키가 없어도 사진 촬영과 수동 입력은 가능해요" />
        </div>
      ),
    },
    {
      id: 'tutorial',
      icon: '📖',
      title: '따라하기: 소싱 기록 만들기',
      content: (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-accent-gold font-bold">예시: KINGTEC사 마사지건 소싱</p>
          <Step n={1} text="하단 카메라 버튼을 눌러 새 기록 시작" />
          <Step n={2} text="명함 버튼 → 명함 촬영 → AI가 회사정보 자동 입력" />
          <Step n={3} text="제품 버튼 → 상품 촬영 → AI가 '마사지건' 이름 자동 지정" />
          <Step n={4} text="정보 탭에서 메모 입력: 'MOQ 500개, 단가 $12'" />
          <Step n={5} text="저장 버튼을 누르면 완료!" />
        </div>
      ),
    },
    {
      id: 'camera',
      icon: '📷',
      title: '사진 촬영',
      content: (
        <div className="flex flex-col gap-2.5">
          <FeatureRow icon="📦" label="제품" desc="상품 사진 → AI가 제품명 자동 추출" />
          <FeatureRow icon="🏢" label="간판" desc="부스 간판 → OCR로 회사정보 추출" />
          <FeatureRow icon="👤" label="명함" desc="명함 사진 → OCR로 연락처 자동 입력" />
          <FeatureRow icon="📄" label="카탈로그" desc="브로셔/카탈로그 사진 저장" />
          <Tip text="촬영한 사진은 핸드폰 갤러리에도 자동 저장돼요" />
        </div>
      ),
    },
    {
      id: 'card',
      icon: '💳',
      title: '명함 OCR 분석',
      content: (
        <div className="flex flex-col gap-2.5">
          <p className="text-xs text-text-secondary leading-relaxed">명함을 촬영하면 AI가 자동으로 회사명, 담당자, 전화번호, 이메일, 위챗 등을 추출합니다.</p>
          <FeatureRow icon="1️⃣" label="첫 번째 명함" desc="OCR 분석 + 정보 자동 입력" />
          <FeatureRow icon="2️⃣" label="두 번째부터" desc="사진만 저장 (OCR 안 함)" />
          <Tip text="명함이 비뚤어지지 않게 촬영하면 인식률이 높아져요" />
        </div>
      ),
    },
    {
      id: 'voice',
      icon: '🎙',
      title: '음성 메모',
      content: (
        <div className="flex flex-col gap-2.5">
          <Step n={1} text="녹음 탭 → 마이크 버튼으로 녹음 시작" />
          <Step n={2} text="다시 누르면 녹음 종료" />
          <Step n={3} text="▶ 버튼으로 바로 재생" />
          <Tip text="가격 협상 내용을 녹음해두면 나중에 정확한 조건을 확인할 수 있어요" />
        </div>
      ),
    },
    {
      id: 'qr',
      icon: '📱',
      title: 'QR 코드 스캔',
      content: (
        <div className="flex flex-col gap-2.5">
          <FeatureRow icon="💬" label="위챗 QR" desc="위챗 QR 촬영 → ID 자동 저장" />
          <FeatureRow icon="📎" label="카탈로그 QR" desc="카탈로그 QR 촬영 → 링크 자동 저장" />
          <Tip text="저장된 링크는 터치하면 브라우저에서 바로 열려요" />
        </div>
      ),
    },
    {
      id: 'tags',
      icon: '🏷',
      title: 'AI 태그 생성',
      content: (
        <div className="flex flex-col gap-2.5">
          <Step n={1} text="상세 페이지에서 'AI 태그 생성' 버튼을 누르세요" />
          <Step n={2} text="AI가 제품 사진을 분석하여 태그를 자동 생성합니다" />
          <p className="text-xs text-text-muted">예시 태그: 마사지건, 헬스케어, 충전식, 무선, B2C</p>
          <Tip text="갤러리에서 특정 사진을 터치하면 그 사진만으로 태그를 생성할 수도 있어요" />
        </div>
      ),
    },
    {
      id: 'search',
      icon: '🔍',
      title: '검색하기',
      content: (
        <div className="flex flex-col gap-2.5">
          <p className="text-xs text-text-secondary leading-relaxed">회사명, 제품, 태그, 담당자, 메모 등 모든 필드에서 검색합니다.</p>
          <FeatureRow icon="1" label="단일 검색" desc="'마사지' → 마사지 포함된 모든 기록" />
          <FeatureRow icon="2" label="복합 검색" desc="'마사지 B2C' → 둘 다 포함된 기록만" />
          <Tip text="단어를 공백으로 구분하면 AND 검색이 돼요" />
        </div>
      ),
    },
    {
      id: 'export',
      icon: '📥',
      title: '내보내기',
      content: (
        <div className="flex flex-col gap-2.5">
          <FeatureRow icon="📄" label="PDF" desc="보고서 형식 (기본/상세)" />
          <FeatureRow icon="📊" label="CSV" desc="엑셀 호환 (기본/상세)" />
          <FeatureRow icon="💾" label="JSON" desc="데이터 원본" />
          <FeatureRow icon="🌐" label="웹 리포트" desc="이미지 포함 HTML (설정에서)" />
          <Tip text="CSV를 PC 엑셀에서 열면 업체 비교표를 쉽게 만들 수 있어요" />
        </div>
      ),
    },
    {
      id: 'backup',
      icon: '💾',
      title: '백업과 복원',
      content: (
        <div className="flex flex-col gap-2.5">
          <Step n={1} text="설정 → 백업 파일 다운로드 (사진/녹음 포함)" />
          <Step n={2} text="파일을 카카오톡이나 이메일로 PC에 전송" />
          <Step n={3} text="복원할 때: 설정 → 백업 파일에서 복원" />
          <Tip text="캔톤페어 하루 끝날 때마다 백업해두세요!" />
        </div>
      ),
    },
    {
      id: 'faq',
      icon: '❓',
      title: '자주 묻는 질문',
      content: (
        <div className="flex flex-col gap-3">
          <FAQ q="인터넷 없이 사용할 수 있나요?" a="사진/녹음/수동 입력은 가능합니다. OCR과 AI 태그는 인터넷이 필요해요." />
          <FAQ q="앱을 삭제하면 데이터가 사라지나요?" a="네, 삭제 전 반드시 백업하세요. 업데이트는 데이터가 유지됩니다." />
          <FAQ q="'AI 서버가 바쁩니다' 에러가 나와요" a="자동으로 3회 재시도합니다. 계속 실패하면 1~2분 후 다시 시도하세요." />
          <FAQ q="PC에서 데이터를 보고 싶어요" a="설정 → 웹 리포트 버튼으로 HTML 파일을 만들어 PC로 보내세요." />
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-bg-primary pb-24">
      <div className="header-spacer" />

      <header className="px-5 pt-6 pb-4">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => navigate('/settings')} className="flex items-center gap-1.5 text-text-secondary text-sm active:opacity-70">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
            설정
          </button>
        </div>
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 rounded-2xl bg-accent-gold/15 flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-gold">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-text-primary tracking-tight">도움말</h1>
            <p className="text-sm text-text-secondary">Canton Sourcer 사용 가이드</p>
          </div>
        </div>
      </header>

      <div className="px-5 flex flex-col gap-2.5">
        {sections.map((s) => {
          const isOpen = openId === s.id;
          return (
            <div key={s.id} className="card-glow bg-bg-surface border border-border rounded-2xl overflow-hidden">
              <button
                onClick={() => toggle(s.id)}
                className="w-full px-5 py-4 flex items-center gap-3 text-left active:bg-bg-elevated transition-colors"
              >
                <span className="text-xl">{s.icon}</span>
                <span className="flex-1 text-sm font-bold text-text-primary">{s.title}</span>
                <svg
                  width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  className={`text-text-muted transition-transform ${isOpen ? 'rotate-180' : ''}`}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
              {isOpen && (
                <div className="px-5 pb-5 pt-1 border-t border-border">
                  {s.content}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-5 mt-6 text-center">
        <p className="text-xs text-text-muted">Canton Sourcer v1.0</p>
        <p className="text-xs text-text-muted mt-0.5">에디톨로지(주)</p>
      </div>
    </div>
  );
};

const Step = ({ n, text }: { n: number; text: string }) => (
  <div className="flex items-start gap-3">
    <span className="w-6 h-6 rounded-full bg-accent-gold/15 text-accent-gold text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
      {n}
    </span>
    <p className="text-sm text-text-primary leading-relaxed">{text}</p>
  </div>
);

const Tip = ({ text }: { text: string }) => (
  <div className="flex items-start gap-2 bg-accent-gold/8 border border-accent-gold/15 rounded-xl px-3.5 py-2.5 mt-1">
    <span className="text-sm shrink-0">💡</span>
    <p className="text-xs text-accent-gold leading-relaxed">{text}</p>
  </div>
);

const FeatureRow = ({ icon, label, desc }: { icon: string; label: string; desc: string }) => (
  <div className="flex items-center gap-3 bg-bg-elevated rounded-xl px-3.5 py-2.5">
    <span className="text-base shrink-0">{icon}</span>
    <div>
      <p className="text-sm font-bold text-text-primary">{label}</p>
      <p className="text-xs text-text-muted">{desc}</p>
    </div>
  </div>
);

const FAQ = ({ q, a }: { q: string; a: string }) => (
  <div>
    <p className="text-sm font-bold text-text-primary">Q: {q}</p>
    <p className="text-xs text-text-secondary mt-1 leading-relaxed">A: {a}</p>
  </div>
);

export default HelpPage;
