import { fetchWithRetry } from './apiRetry';

const TIMEOUT_MS = 30000;

/**
 * 현재 설정된 AI 엔진으로 이미지 분석 API 호출
 * Claude / Google Gemini / OpenAI(ChatGPT) 지원
 */
export const callAIWithImage = async (
  imageBase64: string,
  prompt: string,
  maxTokens = 512,
): Promise<string> => {
  const provider = localStorage.getItem('cfs_ocr_provider') ?? 'claude';
  const claudeKey = localStorage.getItem('cfs_claude_api_key') ?? '';
  const googleKey = localStorage.getItem('cfs_google_api_key') ?? '';
  const openaiKey = localStorage.getItem('cfs_openai_api_key') ?? '';
  const envApiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;

  // 선택한 엔진의 키가 없으면 바로 에러
  if (provider === 'openai' && !openaiKey) {
    throw new Error('ChatGPT API 키가 설정되지 않았습니다. 설정에서 입력해주세요.');
  }
  if (provider === 'google' && !googleKey) {
    throw new Error('Google Gemini API 키가 설정되지 않았습니다. 설정에서 입력해주세요.');
  }
  if (provider === 'claude' && !claudeKey && !envApiKey) {
    throw new Error('Claude API 키가 설정되지 않았습니다. 설정에서 입력해주세요.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    if (provider === 'openai') {
      const res = await fetchWithRetry('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          max_tokens: maxTokens,
          messages: [{
            role: 'user',
            content: [
              { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } },
              { type: 'text', text: prompt },
            ],
          }],
        }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const status = res.status;
        if (status === 429 || status === 529) throw new Error('AI 서버가 바쁩니다. 잠시 후 다시 시도해주세요.');
        throw new Error(`AI 분석 실패 (${status}). API 키를 확인해주세요.`);
      }
      const json = await res.json();
      return json.choices?.[0]?.message?.content ?? '';
    }

    if (provider === 'google') {
      const res = await fetchWithRetry(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${googleKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [
              { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } },
              { text: prompt },
            ] }],
          }),
          signal: controller.signal,
        },
      );
      if (!res.ok) {
        const status = res.status;
        if (status === 429 || status === 529) throw new Error('AI 서버가 바쁩니다. 잠시 후 다시 시도해주세요.');
        throw new Error(`AI 분석 실패 (${status}). API 키를 확인해주세요.`);
      }
      const json = await res.json();
      return json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    }

    // Claude
    const apiKey = claudeKey || envApiKey;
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
        max_tokens: maxTokens,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 } },
            { type: 'text', text: prompt },
          ],
        }],
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const status = res.status;
      if (status === 429 || status === 529) throw new Error('AI 서버가 바쁩니다. 잠시 후 다시 시도해주세요.');
      throw new Error(`AI 분석 실패 (${status}). API 키를 확인해주세요.`);
    }
    const json = await res.json();
    return json.content?.[0]?.text ?? '';
  } catch (err) {
    if (err instanceof Error && (err.message.includes('abort') || err.name === 'AbortError')) {
      throw new Error('AI 분석 시간 초과 (30초). 네트워크를 확인해주세요.');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
};
