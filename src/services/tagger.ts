const TAG_PROMPT = `이 제품/상품 사진을 분석하여 태그를 생성하세요.
캔톤페어(광저우 무역 박람회)에서 소싱하는 맥락입니다.

다음 기준으로 태그를 생성하세요:
- 제품 종류 (예: 마사지건, LED조명, 텀블러)
- 소재 (예: 스테인리스, 플라스틱, 실리콘, 우드)
- 용도 (예: 주방용, 헬스케어, 아웃도어)
- 특징 (예: 충전식, 접이식, 방수, 무선)
- 타겟 시장 (예: B2C, B2B, 아마존셀러)

JSON 배열로만 응답하세요 (다른 텍스트 없이):
["태그1", "태그2", "태그3", ...]

5~10개 정도의 한국어 태그를 생성하세요.`;

/**
 * Claude Sonnet으로 제품 이미지를 분석하여 태그를 생성
 */
export const generateTags = async (imageBase64: string): Promise<string[]> => {
  const claudeKey = localStorage.getItem('cfs_claude_api_key') ?? '';
  const envApiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  const apiKey = claudeKey || envApiKey;

  if (!apiKey) {
    throw new Error('Claude API 키가 설정되지 않았습니다');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 512,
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
                text: TAG_PROMPT,
              },
            ],
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`API ${res.status}: ${errBody.slice(0, 200)}`);
    }

    const json = await res.json();
    const text = json.content?.[0]?.text ?? '';

    // JSON 배열 파싱
    const arrMatch = text.match(/\[[\s\S]*\]/);
    if (!arrMatch) return [];

    const tags = JSON.parse(arrMatch[0]) as string[];
    return tags.filter((t) => typeof t === 'string' && t.length > 0);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('abort')) {
      throw new Error('태그 생성 시간 초과');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
};
