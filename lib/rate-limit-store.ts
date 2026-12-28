// Abstract rate-limit store interface (no external SDKs).
// In-memory implementation is default; distributed stores (Redis/Upstash) can be plugged later.

export interface RateLimitStore {
  get(key: string): { count: number; resetAt: number } | undefined;
  set(key: string, value: { count: number; resetAt: number }): void;
  delete(key: string): void;
}

export class InMemoryRateLimitStore implements RateLimitStore {
  private buckets = new Map<string, { count: number; resetAt: number }>();

  get(key: string) {
    const v = this.buckets.get(key);
    if (!v) return undefined;
    if (v.resetAt <= Date.now()) {
      this.buckets.delete(key);
      return undefined;
    }
    return v;
  }

  set(key: string, value: { count: number; resetAt: number }) {
    this.buckets.set(key, value);
  }

  delete(key: string) {
    this.buckets.delete(key);
  }
}

// Singleton default store (in-memory). Inject a distributed store at bootstrap if configured.
import { createRedisStoreFromEnv } from "./rate-limit-store-redis";

let defaultStore: RateLimitStore = new InMemoryRateLimitStore();
let redisAttempted = false;

export function getRateLimitStore(): RateLimitStore {
  if (!redisAttempted) {
    redisAttempted = true;
    const redis = createRedisStoreFromEnv();
    if (redis) defaultStore = redis;
  }
  return defaultStore;
}

export function setRateLimitStore(store: RateLimitStore): void {
  defaultStore = store;
}