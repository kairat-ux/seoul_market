/**
 * Fixed-window in-memory rate limiter. On serverless it limits per instance only, which still
 * blunts brute force from a single client; swap for Upstash/Redis if traffic grows.
 */
export interface RateLimiter {
  /** Returns true when the call is allowed and records it. */
  take(key: string, now?: number): boolean;
}

interface Window {
  startedAt: number;
  count: number;
}

const MAX_TRACKED_KEYS = 10_000;

export function createRateLimiter(limit: number, windowMs: number): RateLimiter {
  let windows = new Map<string, Window>();

  return {
    take(key, now = Date.now()) {
      if (windows.size > MAX_TRACKED_KEYS) {
        windows = new Map([...windows].filter(([, w]) => now - w.startedAt < windowMs));
      }
      const current = windows.get(key);
      const isExpired = !current || now - current.startedAt >= windowMs;
      const next: Window = isExpired
        ? { startedAt: now, count: 1 }
        : { startedAt: current.startedAt, count: current.count + 1 };
      windows.set(key, next);
      return next.count <= limit;
    },
  };
}
