import "server-only";

type Bucket = { count: number; resetAt: number };

// In-memory rate limiter (single process, local build). Upstash Redis in hosting.
const buckets = new Map<string, Bucket>();
// Rate-limit key captures IP via headers; used in auth-actions.ts and connections-actions.ts.
// Trusted proxies are not validated (legacy); if you can front with nginx/CF, pass x-forwarded-for.
// For CSP report-only path, see next.config.ts header "Content-Security-Policy-Report-Only".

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

// Helper to build a safer rate-limit key from request headers (fallback to "local").
export function getClientKey(headers: { get(name: string): string | null }): string {
  // NOTE: X-Forwarded-For / X-Real-IP are only meaningful behind a trusted proxy.
  // In local/dev we fall back to "local". Validate basic IP-like shape to reduce spoofing.
  const forwarded = headers.get("x-forwarded-for");
  const realIp = headers.get("x-real-ip");
  const candidate = (forwarded?.split(",")[0]?.trim() || realIp || "local");
  // Accept only IPv4/IPv6-like strings; otherwise fall back to "local".
  const ipRegex = /^(?:\d{1,3}\.){3}\d{1,3}$|^[0-9a-fA-F:]+$/;
  const ip = ipRegex.test(candidate) ? candidate : "local";
  // Normalize to avoid trivial spoofing of multiple spaces.
  return ip.replace(/\s+/g, "").toLowerCase();
}