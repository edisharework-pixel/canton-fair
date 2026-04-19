import { callAIWithImage } from './aiCall';
import { processProductImage } from './imageProcess';

const TAG_PROMPT = `이 사진의 중앙에 있는 메인 제품/상품을 집중해서 분석하세요.
배경이나 주변 물체는 무시하고, 가장 핵심 제품만 분석합니다.

캔톤페어(광저우 무역 박람회) 소싱 맥락에서, 이 제품의 가장 중요한 특성 4가지만 태그로 만드세요:

1. 제품명 (예: 마사지건, LED조명, 텀블러)
2. 주요 소재 (예: 스테인리스, ABS, 실리콘)
3. 핵심 특징 (예: 충전식, 접이식, 방수)
4. 용도/카테고리 (예: 주방용, 헬스케어, 아웃도어)

반드시 정확히 4개만 생성하세요. 한국어로.
JSON 배열로만 응답하세요 (다른 텍스트 없이):
["제품명", "소재", "특징", "용도"]`;

export const generateTags = async (imageBase64: string): Promise<string[]> => {
  const processed = await processProductImage(imageBase64);
  const text = await callAIWithImage(processed, TAG_PROMPT, 256);
  const arrMatch = text.match(/\[[\s\S]*\]/);
  if (!arrMatch) return [];
  const tags = JSON.parse(arrMatch[0]) as string[];
  return tags.filter((t) => typeof t === 'string' && t.length > 0).slice(0, 4);
};
