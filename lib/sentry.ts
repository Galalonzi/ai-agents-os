// Sentry entry point. Env-gated: no-op without SENTRY_DSN.
// Import this module at bootstrap (middleware.ts or app layout) only.

let initialized = false;

export function initSentry(): void {
  if (initialized) return;
  initialized = true;
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  try {
    const mod = require("@sentry/nextjs");
    mod.Sentry.init({ dsn });
  } catch {
    // ignore if package not installed
  }
}

export function captureException(error: unknown): void {
  if (!initialized) return;
  try {
    const mod = require("@sentry/nextjs");
    mod.Sentry.captureException(error);
  } catch {
    // ignore
  }
}
