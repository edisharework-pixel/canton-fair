# Canton Fair Sourcer

캔톤페어 소싱 기록 모바일 앱. React + Capacitor 기반 Android APK.

## 기술 스택
- React 18 + TypeScript + Vite
- Capacitor 6 (Android)
- Dexie.js / IndexedDB (로컬 DB)
- Tailwind CSS
- Zustand (상태관리)
- capacitor-voice-recorder (녹음)

## 핵심 규칙
- 모바일 퍼스트: 모든 UI는 360px 기준 설계
- 한 손 조작: 주요 버튼은 하단 배치, 최소 48px 터치 타겟
- 오프라인 우선: OCR 실패해도 앱 정상 동작
- 한국어 UI: 모든 텍스트 한국어
- console.log 금지, console.warn 사용
- 컴포넌트 300줄 이하
- Capacitor 플러그인은 서비스 레이어에서만 호출

## 주요 파일
- `src/services/database.ts` — Dexie.js CRUD
- `src/services/ocr.ts` — OCR API 호출
- `src/services/camera.ts` — 카메라 제어
- `src/stores/useRecordStore.ts` — 전역 상태

## 빌드
npm run build && npx cap sync android
