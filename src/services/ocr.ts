import { OCR_TIMEOUT } from '../utils/constants';
import { fetchWithRetry } from './apiRetry';
import { processCardImage, processSignImage } from './imageProcess';

const SIGN_PROMPT = `이 전시회 부스 간판/배너 사진에서 정보를 추출하세요.
중국어, 영어, 한국어 모두 인식하세요.

JSON으로만 응답하세요 (다른 텍스트 없이):
{
  "company": "회사명 (영문 + 중문 모두 포함)",
  "booth": "부스 번호",
  "website": "웹사이트 URL",
  "products": "주요 제품 키워드"
}
값이 없으면 빈 문자열.`;

const CARD_PROMPT = `이 명함 사진에서 정보를 추출하세요.
중국어, 영어, 한국어 모두 인식하세요.
QR코드가 보이면 URL이나 위챗 ID를 추출하세요.

JSON으로만 응답하세요 (다른 텍스트 없이):
{
  "company": "회사명",
  "name": "담당자 이름",
  "title": "직함",
  "phone": "전화번호 (국가코드 포함)",
  "mobile": "핸드폰 번호",
  "email": "이메일",
  "wechat": "위챗 ID (微信号) 또는 QR코드에서 추출한 위챗 ID",
  "qq": "QQ 번호",
  "website": "웹사이트",
  "address": "주소",
  "booth": "부스번호 (있는 경우)"
}
값이 없으면 빈 문자열.`;

export type OCRType = 'sign' | 'card';

export interface OCRResult {
  [key: string]: string;
}

// Last error for debugging
let lastOCRError = '';
export const getLastOCRError = () => lastOCRError;

const getSettings = () => {
  const provider = localStorage.getItem('cfs_ocr_provider') ?? 'claude';
  const claudeKey = localStorage.getItem('cfs_claude_api_key') ?? '';
  const googleKey = localStorage.getItem('cfs_google_api_key') ?? '';
  const openaiKey = localStorage.getItem('cfs_openai_api_key') ?? '';
  return { provider, claudeKey, googleKey, openaiKey };
};

const callClaudeAPI = async (
  imageBase64: string,
  type: OCRType,
  apiKey: string,
  signal: AbortSignal,
): Promise<string> => {
  const res = await fetchWithRetry('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: 'image/jpeg',
                data: imageBase64,
              },
            },
            {
              type: 'text',
              text: type === 'sign' ? SIGN_PROMPT : CARD_PROMPT,
            },
          ],
        },
      ],
    }),
    signal,
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Claude API ${res.status}: ${errBody.slice(0, 200)}`);
  }

  const json = await res.json();
  return json.content?.[0]?.text ?? '';
};

const callGoogleAPI = async (
  imageBase64: string,
  type: OCRType,
  apiKey: string,
  signal: AbortSignal,
): Promise<string> => {
  const prompt = type === 'sign' ? SIGN_PROMPT : CARD_PROMPT;
  const res = await fetchWithRetry(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: 'image/jpeg',
                  data: imageBase64,
                },
              },
              { text: prompt },
            ],
          },
        ],
      }),
      signal,
    },
  );

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Google API ${res.status}: ${errBody.slice(0, 200)}`);
  }

  const json = await res.json();
  return json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
};

const callOpenAIAPI = async (
  imageBase64: string,
  type: OCRType,
  apiKey: string,
  signal: AbortSignal,
): Promise<string> => {
  const prompt = type === 'sign' ? SIGN_PROMPT : CARD_PROMPT;
  const res = await fetchWithRetry('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: {
                url: `data:image/jpeg;base64,${imageBase64}`,
              },
            },
            { type: 'text', text: prompt },
          ],
        },
      ],
    }),
    signal,
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`OpenAI API ${res.status}: ${errBody.slice(0, 200)}`);
  }

  const json = await res.json();
  return json.choices?.[0]?.message?.content ?? '';
};

export const processOCR = async (
  imageBase64: string,
  type: OCRType,
): Promise<OCRResult | null> => {
  const { provider, claudeKey, googleKey, openaiKey } = getSettings();
  const envProxyUrl = import.meta.env.VITE_OCR_PROXY_URL;
  const envApiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;

  const activeKey = provider === 'claude' ? (claudeKey || envApiKey) : provider === 'google' ? googleKey : openaiKey;

  if (!activeKey && !envProxyUrl) {
    lastOCRError = 'API 키가 설정되지 않았습니다. 설정에서 API 키를 입력하세요.';
    console.warn('OCR:', lastOCRError);
    return null;
  }

  lastOCRError = '';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), OCR_TIMEOUT);

  try {
    // 이미지 전처리: 중앙 크롭 + 대비 향상
    const processedImage = type === 'card'
      ? await processCardImage(imageBase64)
      : await processSignImage(imageBase64);

    let responseData: string;

    if (envProxyUrl) {
      const res = await fetch(`${envProxyUrl}/api/ocr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, type }),
        signal: controller.signal,
      });
      const json = await res.json();
      responseData = json.content?.[0]?.text ?? json.text ?? '';
    } else if (provider === 'google' && googleKey) {
      responseData = await callGoogleAPI(processedImage, type, googleKey, controller.signal);
    } else if (provider === 'openai' && openaiKey) {
      responseData = await callOpenAIAPI(processedImage, type, openaiKey, controller.signal);
    } else {
      responseData = await callClaudeAPI(processedImage, type, activeKey, controller.signal);
    }

    const jsonMatch = responseData.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      lastOCRError = 'API 응답에서 JSON을 찾을 수 없습니다';
      return null;
    }

    lastOCRError = '';
    return JSON.parse(jsonMatch[0]) as OCRResult;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('aborted') || msg.includes('abort')) {
      lastOCRError = 'OCR 시간 초과 (25초). 네트워크를 확인하세요.';
    } else {
      lastOCRError = msg;
    }
    console.warn('OCR 처리 실패:', lastOCRError);
    return null;
  } finally {
    clearTimeout(timeout);
  }
};

/** 첫 번째 명함: 빈 필드만 채우기 */
export const mergeOCRResult = (
  current: Record<string, string>,
  ocrResult: OCRResult,
): Record<string, string> => {
  const merged = { ...current };
  for (const [key, value] of Object.entries(ocrResult)) {
    if (value && (!merged[key] || merged[key] === '')) {
      if (key === 'name') {
        if (!merged['contact']) merged['contact'] = value;
      } else if (key === 'mobile') {
        if (!merged['phone']) merged['phone'] = value;
      } else {
        merged[key] = value;
      }
    }
  }
  return merged;
};

/**
 * 추가 명함 분석: 기존 정보를 메모에 백업하고 새 정보로 덮어쓰기
 * - 기존 담당자 정보를 "이전 담당자 N" 형태로 메모에 저장
 * - 새 OCR 결과로 필드를 덮어씀
 */
export const replaceWithOCRResult = (
  current: Record<string, string>,
  ocrResult: OCRResult,
): Record<string, string> => {
  const merged = { ...current };

  // 기존에 정보가 있는지 확인
  const hasExisting = current.contact || current.phone || current.email || current.wechat;

  if (hasExisting) {
    // 기존 담당자 정보를 메모에 백업
    const prevInfo: string[] = [];
    if (current.contact) prevInfo.push(`담당자: ${current.contact}`);
    if (current.phone) prevInfo.push(`전화: ${current.phone}`);
    if (current.email) prevInfo.push(`이메일: ${current.email}`);
    if (current.wechat) prevInfo.push(`위챗: ${current.wechat}`);
    if (current.website) prevInfo.push(`웹사이트: ${current.website}`);

    if (prevInfo.length > 0) {
      // 기존 메모에서 "이전 담당자" 번호 카운트
      const existingMemo = current.memo || '';
      const prevCount = (existingMemo.match(/── 이전 담당자/g) || []).length;
      const label = `── 이전 담당자 ${prevCount + 1} ──`;
      const backup = `${label}\n${prevInfo.join('\n')}`;

      merged.memo = existingMemo
        ? `${existingMemo}\n\n${backup}`
        : backup;
    }
  }

  // 새 OCR 결과로 덮어쓰기
  for (const [key, value] of Object.entries(ocrResult)) {
    if (!value) continue;
    if (key === 'name') {
      merged['contact'] = value;
    } else if (key === 'mobile') {
      merged['phone'] = value;
    } else {
      merged[key] = value;
    }
  }

  return merged;
};
