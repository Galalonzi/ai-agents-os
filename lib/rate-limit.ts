import "server-only";

type Bucket = { count: number; resetAt: number };

// In-memory rate limiter (single process, local build). Upstash Redis in hosting.
const buckets = new Map<string, Bucket>();

export function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): { ok: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return { ok: true, retryAfterSeconds: 0 };
  }
  if (bucket.count >= limit) {
    return { ok: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  bucket.count += 1;
  return { ok: true, retryAfterSeconds: 0 };
}
