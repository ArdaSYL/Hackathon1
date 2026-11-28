/** Retries 429/5xx and network errors with exponential backoff (SPEC §9.2: 2 retries). */
export async function fetchWithRetry(
  doFetch: () => Promise<Response>,
  opts: { retries?: number; baseDelayMs?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<Response> {
  const retries = opts.retries ?? 2;
  const base = opts.baseDelayMs ?? 800;
  const sleep = opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await doFetch();
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        await sleep(base * 2 ** attempt);
        continue;
      }
      return res;
    } catch (e) {
      lastError = e;
      if (attempt < retries) await sleep(base * 2 ** attempt);
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}
