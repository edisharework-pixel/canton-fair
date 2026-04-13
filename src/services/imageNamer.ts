const NAME_PROMPT = `이 제품/상품 사진을 보고, 이 제품을 가장 잘 설명하는 한국어 이름을 한 단어로 알려주세요.

예시:
- 컴퓨터 마우스 → 마우스
- LED 조명 → LED조명
- 텀블러 → 텀블러
- 마사지건 → 마사지건
- 블루투스 이어폰 → 블루투스이어폰
- 전기 주전자 → 전기주전자

규칙:
- 한 단어 또는 복합명사 하나만 (공백 없이)
- 한국어로
- 브랜드명이 아닌 제품 종류명
- 다른 설명 없이 이름만 답변

답변:`;

/**
 * Claude Sonnet으로 제품 이미지를 분석하여 제품명 추출
 */
export const identifyProduct = async (imageBase64: string): Promise<string> => {
  const claudeKey = localStorage.getItem('cfs_claude_api_key') ?? '';
  const envApiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;
  const apiKey = claudeKey || envApiKey;

  if (!apiKey) return '';

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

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
        max_tokens: 50,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 },
              },
              { type: 'text', text: NAME_PROMPT },
            ],
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) return '';

    const json = await res.json();
    const text = (json.content?.[0]?.text ?? '').trim();
    // 공백/특수문자 제거, 최대 15자
    return text.replace(/[^a-zA-Z0-9가-힣]/g, '').slice(0, 15);
  } catch {
    return '';
  } finally {
    clearTimeout(timeout);
  }
};
