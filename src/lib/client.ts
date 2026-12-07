export interface SkpKitConfig {
  baseUrl: string;
  sessionCookie?: string;
  timeoutMs: number;
}

export function getConfig(): SkpKitConfig {
  const baseUrl = (process.env.SKPKIT_BASE_URL || 'https://skpkit.com').replace(/\/+$/, '');
  const sessionCookie = process.env.SKPKIT_SESSION_COOKIE?.trim() || undefined;
  const timeoutMs = Number(process.env.SKPKIT_TIMEOUT_MS || 15000);
  return { baseUrl, sessionCookie, timeoutMs };
}

export async function fetchJson<T>(
  url: string,
  init: RequestInit & { timeoutMs?: number; sessionCookie?: string } = {}
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), init.timeoutMs ?? 15000);
  const headers = new Headers(init.headers);
  if (init.sessionCookie) {
    const cookieHeader = init.sessionCookie.includes('=')
      ? init.sessionCookie
      : `skpkit_session=${init.sessionCookie}`;
    headers.set('Cookie', cookieHeader);
  }

  try {
    const res = await fetch(url, {
      ...init,
      headers,
      signal: controller.signal,
    });
    const text = await res.text();
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }
    if (!res.ok) {
      const errMsg =
        typeof parsed === 'object' && parsed !== null && 'error' in parsed
          ? String((parsed as { error: unknown }).error)
          : `HTTP ${res.status}`;
      throw new Error(`SKP Kit API error (${res.status}): ${errMsg}`);
    }
    return parsed as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchText(url: string, timeoutMs = 15000): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} fetching ${url}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}
