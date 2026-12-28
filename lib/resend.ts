// Resend email client entry point. Env-gated: no-op without RESEND_API_KEY.
// Import this module in server actions/routes only.

export interface ResendClient {
  emails: {
    send: (params: { from: string; to: string[]; subject: string; html?: string; text?: string }) => Promise<{ id?: string; error?: string }>;
  };
}

let client: ResendClient | null = null;
let initialized = false;

export function getResend(): ResendClient | null {
  if (!initialized) {
    initialized = true;
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) return null;
    try {
      // dynamic import so the package is optional at build time
      const mod = require("resend");
      const { Resend } = mod;
      client = new Resend(apiKey) as ResendClient;
    } catch {
      client = null;
    }
  }
  return client;
}

export async function sendEmail(params: {
  from: string;
  to: string[];
  subject: string;
  html?: string;
  text?: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  const c = getResend();
  if (!c) return { ok: false, error: "RESEND_API_KEY not configured" };
  try {
    const res = await c.emails.send(params);
    return { ok: true, id: res.id };
  } catch (e: unknown) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
