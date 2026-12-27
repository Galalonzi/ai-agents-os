"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createSigninCode, createSession, logAudit, verifySigninCode } from "@/lib/auth";
import { sendEmail } from "@/lib/outbox";
import { rateLimit } from "@/lib/rate-limit";

const emailSchema = z.string().trim().toLowerCase().email().max(254);
const codeSchema = z.string().trim().regex(/^\d{6}$/);

async function clientKey(): Promise<string> {
  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "local";
  return ip;
}

export type AuthState = { error?: string; sentTo?: string; ok?: boolean };

/** Passo 1: chiedi il codice. Messaggio sempre neutro, mai dire se l'email è membra. */
export async function requestCode(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) {
    return { error: "Inserisci un indirizzo email valido." };
  }
  const email = parsed.data;

  const ip = await clientKey();
  const rl = rateLimit(`code:${ip}:${email}`, 3, 600);
  if (!rl.ok) {
    return { error: `Troppi tentativi. Riprova tra ${rl.retryAfterSeconds} secondi.` };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const code = createSigninCode(email, nowSeconds);

  // Messaggio neutro identico per membri e sconosciuti.
  if (code) {
    sendEmail({
      to: email,
      subject: "Il tuo codice di accesso",
      body: `Ecco il tuo codice: ${code}\nScade tra 10 minuti.\nSe non l'hai richiesto tu, ignora questa email.`,
    });
    logAudit(null, "signin_code_requested", email);
  }
  return { sentTo: email };
}

/** Passo 2: verifica il codice e apri la sessione. */
export async function confirmCode(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = emailSchema.safeParse(formData.get("email"));
  const code = codeSchema.safeParse(formData.get("code"));
  if (!email.success || !code.success) {
    return { error: "Codice non valido." };
  }

  const ip = await clientKey();
  const rl = rateLimit(`verify:${ip}`, 10, 600);
  if (!rl.ok) {
    return { error: `Troppi tentativi. Riprova tra ${rl.retryAfterSeconds} secondi.` };
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  const member = verifySigninCode(email.data, code.data, nowSeconds);
  if (!member) {
    return { error: "Codice non valido o scaduto." };
  }

  createSession(member.id, nowSeconds);
  logAudit(member.id, "signin_success", email.data);
  return { ok: true };
}

/** Disconnessione. */
export async function signOut(): Promise<void> {
  const { destroyCurrentSession } = await import("@/lib/auth");
  await destroyCurrentSession(Math.floor(Date.now() / 1000));
  logAudit(null, "signout");
}
