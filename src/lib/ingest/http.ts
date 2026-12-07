/**
 * Shared HTTP helper: 8s timeout, one retry with backoff, JSON or text.
 */

const TIMEOUT_MS = 8_000;
const RETRY_DELAY_MS = 1_500;

export class FetchError extends Error {
  constructor(
    message: string,
    public readonly status?: number
  ) {
    super(message);
    this.name = "FetchError";
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export async function fetchText(
  url: string,
  opts: { headers?: Record<string, string>; signal?: AbortSignal } = {}
): Promise<string> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    const onOuterAbort = () => ctrl.abort();
    opts.signal?.addEventListener("abort", onOuterAbort, { once: true });
    try {
      const res = await fetch(url, {
        headers: {
          "user-agent":
            "NarkhNama-RatesBot/1.0 (+https://github.com/Live-Financial-Rates-Hub_AlchemistDigitalSolution)",
          ...opts.headers,
        },
        signal: ctrl.signal,
        cache: "no-store",
      });
      if (!res.ok) {
        throw new FetchError(`HTTP ${res.status} for ${url}`, res.status);
      }
      return await res.text();
    } catch (e) {
      lastErr = e;
      if (attempt === 0) await sleep(RETRY_DELAY_MS);
    } finally {
      clearTimeout(timer);
      opts.signal?.removeEventListener("abort", onOuterAbort);
    }
  }
  if (lastErr instanceof Error) throw lastErr;
  throw new FetchError(`Fetch failed for ${url}`);
}

export async function fetchBuffer(
  url: string,
  opts: { headers?: Record<string, string>; signal?: AbortSignal } = {}
): Promise<Buffer> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    const onOuterAbort = () => ctrl.abort();
    opts.signal?.addEventListener("abort", onOuterAbort, { once: true });
    try {
      const res = await fetch(url, {
        headers: {
          "user-agent":
            "NarkhNama-RatesBot/1.0 (+https://github.com/Live-Financial-Rates-Hub_AlchemistDigitalSolution)",
          ...opts.headers,
        },
        signal: ctrl.signal,
        cache: "no-store",
      });
      if (!res.ok) {
        throw new FetchError(`HTTP ${res.status} for ${url}`, res.status);
      }
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      lastErr = e;
      if (attempt === 0) await sleep(RETRY_DELAY_MS);
    } finally {
      clearTimeout(timer);
      opts.signal?.removeEventListener("abort", onOuterAbort);
    }
  }
  if (lastErr instanceof Error) throw lastErr;
  throw new FetchError(`Fetch failed for ${url}`);
}

export async function fetchJson<T = unknown>(
  url: string,
  opts: { headers?: Record<string, string>; signal?: AbortSignal } = {}
): Promise<T> {
  const text = await fetchText(url, opts);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new FetchError(`Invalid JSON from ${url}`);
  }
}
