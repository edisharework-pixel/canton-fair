---
name: editology-frontend-design
description: Create high-quality, brand-aligned frontend interfaces for e-commerce products, SaaS dashboards, landing pages, and promotional content. Use this skill whenever the user asks to build web components, landing pages, product detail pages, dashboards, React components, HTML promotional banners, or any web UI — especially for brands like WayA, DICUBE, KULAB, EGOGO, PRUX, AdMizer, Sellpie, or any Korean e-commerce context. Also trigger when the user mentions 상세페이지, 랜딩페이지, 대시보드, 배너, 프로모션, SaaS UI, 제품 페이지, or asks to make something look good, polished, or professional. Trigger even for vague requests like "이거 이쁘게 만들어줘" or "디자인 좀 해줘" if it involves frontend output.
---

# Editology Frontend Design Skill

프로덕션급 프론트엔드 인터페이스를 만드는 스킬. 이커머스 제품 페이지, SaaS 대시보드, 프로모션 콘텐츠에 최적화되어 있다.

## Design Thinking — 코딩 전 반드시 수행

코드를 작성하기 전에 다음 4가지를 명확히 한다:

1. **Purpose**: 이 인터페이스가 해결하는 문제는? 누가 사용하는가?
2. **Tone**: 브랜드에 맞는 미학 방향을 선택한다 (아래 브랜드 가이드 참조). 브랜드가 지정되지 않은 경우, 맥락에서 추론하거나 대담한 방향을 자체 선택한다.
3. **Constraints**: 기술 요구사항 (프레임워크, 성능, 접근성)
4. **Differentiation**: 이 디자인에서 사람들이 기억할 한 가지는?

방향이 정해지면 working code(HTML/CSS/JS, React, Vue 등)를 구현한다.

## 브랜드 디자인 토큰

각 브랜드별 기본 디자인 방향. 프롬프트에서 브랜드가 특정되면 해당 토큰을 적용한다.

### WayA (웰니스/마사지 디바이스)
- **Tone**: 프리미엄 헬스케어, 따뜻하고 신뢰감 있는
- **Color**: Primary `#2D5A3D` (딥 그린), Accent `#C8956C` (웜 골드), Background `#F8F5F0` (아이보리)
- **Font**: 디스플레이 — 세리프 계열 (Playfair Display, Noto Serif KR), 본문 — 깔끔한 산세리프 (Pretendard, Noto Sans KR)
- **Feel**: 온열감, 안정감, 의료기기 신뢰도. 부드러운 그라디언트, 원형 모티프

### DICUBE (스마트 소형가전)
- **Tone**: 모던 테크, 깔끔하고 스마트한
- **Color**: Primary `#1A1A2E` (딥 네이비), Accent `#E94560` (비비드 레드), Surface `#F5F5F7`
- **Font**: 기하학적 산세리프 (Outfit, Pretendard)
- **Feel**: 미니멀 테크, 날카로운 엣지, 화이트스페이스 활용

### KULAB (친환경 주방용품)
- **Tone**: 자연친화적, 오가닉, 따뜻한
- **Color**: Primary `#5C7A3B` (올리브), Accent `#D4A574` (테라코타), Background `#FAF7F2`
- **Font**: 라운드 산세리프 (Nunito, Noto Sans KR), 디스플레이 — 핸드라이팅 느낌
- **Feel**: 자연 텍스처(우드, 린넨), 유기적 곡선, 일러스트 활용

### EGOGO (주방 가전)
- **Tone**: 활기차고 실용적인
- **Color**: Primary `#FF6B35` (에너지 오렌지), Secondary `#004E89` (딥 블루), Surface `#FFFFFF`
- **Font**: 굵은 산세리프 (Montserrat Bold, Pretendard Bold)
- **Feel**: 대담한 타이포그래피, 높은 대비, 제품 중심 레이아웃

### PRUX
- **Tone**: 모던 라이프스타일, 세련된
- **Color**: Primary `#2C2C2C` (차콜), Accent `#7C6AEF` (라벤더), Surface `#F9F9FB`
- **Font**: 현대적 산세리프 (DM Sans, Pretendard)
- **Feel**: 그리드 기반 레이아웃, 미묘한 그라디언트, 클린 라인

### AdMizer (SaaS)
- **Tone**: 프로페셔널 SaaS, 데이터 중심, 신뢰감
- **Color**: Primary `#0F172A` (슬레이트 900), Accent `#3B82F6` (블루 500), Success `#10B981`, Warning `#F59E0B`, Surface `#F8FAFC`
- **Font**: 시스템 UI 산세리프 (Pretendard, 가독성 최우선)
- **Feel**: 깔끔한 대시보드, 카드 기반 UI, 차트/데이터 시각화 중심

### Sellpie (B2B 플랫폼)
- **Tone**: 비즈니스 도구, 효율적이고 실용적인
- **Color**: Primary `#1E40AF` (블루 800), Accent `#F97316` (오렌지), Surface `#FFFFFF`
- **Font**: Pretendard, 본문 가독성 최우선
- **Feel**: 기능적 UI, 테이블/리스트 중심, B2B 신뢰감

## 프론트엔드 미학 가이드라인

### Typography
- 뻔한 폰트 사용 금지: Arial, Inter, Roboto, system-ui 기본값 사용하지 않는다
- 디스플레이 폰트와 본문 폰트를 구분하여 페어링한다
- 한글 폰트는 Pretendard, Noto Sans KR, Noto Serif KR 중심으로, 영문 폰트와 조합
- Google Fonts CDN 활용: `@import url('https://fonts.googleapis.com/css2?family=...')`

### Color & Theme
- CSS 변수로 일관성 유지
- 지배적 컬러 + 날카로운 액센트 조합. 균등 분배된 색상 팔레트는 피한다
- 다크 테마와 라이트 테마 모두 가능. 매번 같은 선택을 하지 않는다

### Motion & Animation
- CSS-only 애니메이션 우선 (HTML 아티팩트)
- React에서는 framer-motion 또는 CSS transition 활용
- 고임팩트 순간에 집중: 페이지 로드 시 staggered reveal, 스크롤 트리거, 호버 이펙트
- 과도한 애니메이션보다 한두 개의 잘 설계된 인터랙션이 낫다

### Layout
- 비대칭, 오버랩, 대각선 플로우, 그리드 브레이킹 요소를 적극 활용
- 넉넉한 네거티브 스페이스 또는 의도적인 밀도감
- 제품 이미지가 중심인 경우 이미지에 충분한 공간을 확보

### Background & Visual Details
- 솔리드 컬러 기본값 대신 분위기와 깊이감을 만든다
- 그라디언트 메시, 노이즈 텍스처, 기하학 패턴, 그레인 오버레이 등 활용
- 맥락에 맞는 장식적 요소: 보더, 커스텀 커서, 레이어드 투명도

## 이커머스 특화 패턴

### 제품 상세페이지 (상세페이지 HTML)
- 모바일 퍼스트 (쿠팡/네이버 모바일 비율 80%+)
- 너비 860px 이내 (쿠팡 상세 이미지 권장)
- 핵심 USP를 스크롤 첫 화면에 배치
- 비교표, Before/After, 사용법 GIF 자리 확보
- CTA 버튼은 눈에 띄게, 반복 배치

### SaaS 대시보드
- 왼쪽 사이드바 네비게이션 + 상단 헤더
- 카드 기반 데이터 표시, 차트는 recharts 또는 Chart.js
- 반응형 그리드, 데이터 테이블은 정렬/필터 포함
- 로딩 스켈레톤, 에러 스테이트 포함

### 랜딩페이지
- 히어로 섹션 → USP/Feature → Social Proof → CTA 구조
- 스크롤 기반 스토리텔링
- 섹션 간 시각적 전환 (각도, 색상 변화, 오버랩)

## 금지 사항

절대 하지 않는 것:
- 매번 같은 폰트/색상/레이아웃 패턴 반복
- 보라색 그라데이션 + 흰 배경 (AI 클리셰)
- Space Grotesk 남용
- 맥락 무시한 generic 템플릿
- placeholder 이미지 없이 빈 공간 방치 (최소한 gradient나 패턴으로 채운다)
- 접근성 무시 (contrast ratio 4.5:1 이상 유지)

## 구현 체크리스트

코드 작성 후 반드시 확인:
- [ ] CSS 변수로 테마 관리
- [ ] 모바일 반응형 (min-width 미디어쿼리 또는 Tailwind responsive)
- [ ] 폰트 로딩 (Google Fonts import 또는 CDN)
- [ ] 애니메이션이 자연스러운지
- [ ] 한글 텍스트가 깨지지 않는지
- [ ] 실제 작동하는 인터랙션 (버튼, 호버, 스크롤)
