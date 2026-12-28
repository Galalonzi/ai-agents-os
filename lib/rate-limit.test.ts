import { describe, it, expect } from "vitest";
import { rateLimit, getClientKey } from "./rate-limit";
import { setRateLimitStore, InMemoryRateLimitStore } from "./rate-limit-store";

describe("rateLimit", () => {
  it("allows first request within limit", () => {
    setRateLimitStore(new InMemoryRateLimitStore());
    const r = rateLimit("key1", 3, 60);
    expect(r.ok).toBe(true);
    expect(r.retryAfterSeconds).toBe(0);
  });

  it("blocks after limit reached", () => {
    setRateLimitStore(new InMemoryRateLimitStore());
    rateLimit("key2", 2, 60);
    rateLimit("key2", 2, 60);
    const r = rateLimit("key2", 2, 60);
    expect(r.ok).toBe(false);
    expect(r.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("resets after window", () => {
    const store = new InMemoryRateLimitStore();
    setRateLimitStore(store);
    store.set("key3", { count: 5, resetAt: Date.now() - 1000 });
    const r = rateLimit("key3", 1, 60);
    expect(r.ok).toBe(true);
  });
});

describe("getClientKey", () => {
  const headers = {
    get: (name: string) => {
      const h: Record<string, string> = { "x-forwarded-for": "1.2.3.4, 5.6.7.8" };
      return h[name] ?? null;
    },
  };
  it("extracts first IP from x-forwarded-for", () => {
    expect(getClientKey(headers)).toBe("1.2.3.4");
  });

  it("falls back to local for non-IP", () => {
    const bad = { get: () => "not-an-ip" };
    expect(getClientKey(bad)).toBe("local");
  });
});
