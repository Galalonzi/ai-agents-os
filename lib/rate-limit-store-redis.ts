// Redis/Upstash REST adapter for rate-limit store (no SDK dependency).
// Activated only when REDIS_URL (or UPSTASH_REDIS_REST_URL) is present.
// Falls back to in-memory if unavailable.

import type { RateLimitStore } from "./rate-limit-store";

export function createRedisStoreFromEnv(): RateLimitStore | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.REDIS_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.REDIS_TOKEN;
  if (!url || !token) return null;

  const base = url.replace(/\/$/, "");
  return {
    async get(key: string) {
      try {
        const res = await fetch(`${base}/get/${encodeURIComponent(key)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return undefined;
        const json = (await res.json()) as { result?: string | null };
        if (!json.result) return undefined;
        const parsed = JSON.parse(json.result) as { count: number; resetAt: number };
        if (parsed.resetAt <= Date.now()) {
          await fetch(`${base}/del/${encodeURIComponent(key)}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          return undefined;
        }
        return parsed;
      } catch {
        return undefined;
      }
    },
    async set(key: string, value: { count: number; resetAt: number }) {
      try {
        await fetch(`${base}/set/${encodeURIComponent(key)}/${encodeURIComponent(JSON.stringify(value))}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore
      }
    },
    async delete(key: string) {
      try {
        await fetch(`${base}/del/${encodeURIComponent(key)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // ignore
      }
    },
  } as unknown as RateLimitStore;
}
