import { callAIWithImage } from './aiCall';
import { processProductImage } from './imageProcess';

const NAME_PROMPT = `이 사진의 중앙에 있는 메인 제품을 보고, 제품 종류를 한국어 한 단어로 알려주세요.

예시:
- 컴퓨터 마우스 → 마우스
- LED 조명 → LED조명
- 텀블러 → 텀블러
- 마사지건 → 마사지건

규칙:
- 한 단어 또는 복합명사 하나만 (공백 없이)
- 한국어로
- 브랜드명이 아닌 제품 종류명
- 다른 설명 없이 이름만 답변

답변:`;

export const identifyProduct = async (imageBase64: string): Promise<string> => {
  try {
    const processed = await processProductImage(imageBase64);
    const text = await callAIWithImage(processed, NAME_PROMPT, 50);
    return text.trim().replace(/[^a-zA-Z0-9가-힣]/g, '').slice(0, 15);
  } catch {
    return '';
  }
};
