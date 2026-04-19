/**
 * API 호출 시 429/529 에러(과부하)를 자동 재시도
 * 최대 3회, 간격 2초 → 4초 → 8초
 */
export const fetchWithRetry = async (
  url: string,
  options: RequestInit,
  maxRetries = 3,
): Promise<Response> => {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await fetch(url, options);

      // 과부하 에러면 재시도
      if ((res.status === 429 || res.status === 529) && attempt < maxRetries) {
        const delay = Math.pow(2, attempt + 1) * 1000; // 2초, 4초, 8초
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }

      return res;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt + 1) * 1000;
        await new Promise((r) => setTimeout(r, delay));
        continue;
      }
    }
  }

  throw lastError || new Error('API 호출 실패');
};
