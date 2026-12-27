import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { getDb } from "./db";
import { auditLog, members, sessions, signinCodes } from "./schema";

const SESSION_COOKIE = "os_session";
const SESSION_LIFE_SECONDS = 7 * 24 * 60 * 60; // 7 giorni, vita scorrevole
const SESSION_RENEW_THRESHOLD = 3 * 24 * 60 * 60; // rinnova se meno di 3 giorni
const SESSION_CAP_PER_MEMBER = 5;
const CODE_LIFE_SECONDS = 10 * 60; // 10 minuti

export function hashCode(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function safeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export type MemberRow = typeof members.$inferSelect;

/**
 * Membro può accedere? Attivo, o cancellato ma col periodo pagato non finito.
 * Messaggio sempre neutro verso il browser: qui si decide solo se creare il codice.
 */
export function memberCanSignIn(member: MemberRow, nowSeconds: number): boolean {
  if (member.status === "churned") return false;
  if (member.accessEndsAt <= nowSeconds) return false;
  return true;
}

/**
 * Crea un codice di accesso a 6 cifre per l'email data.
 * Salva solo l'hash. Ritorna il codice in chiaro SOLO per l'outbox locale.
 * Ritorna null se l'email non è di un membro con accesso valido.
 */
export function createSigninCode(email: string, nowSeconds: number): string | null {
  const db = getDb();
  const normalized = email.trim().toLowerCase();
  const rows = db.select().from(members).where(eq(members.email, normalized)).all();
  const member = rows[0];
  if (!member) return null;
  if (!memberCanSignIn(member, nowSeconds)) return null;

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  db.insert(signinCodes)
    .values({
      email: normalized,
      code: hashCode(code),
      used: 0,
      expiresAt: nowSeconds + CODE_LIFE_SECONDS,
    })
    .run();
  return code;
}

/** Verifica il codice. Monouso, a vita breve. Brucia il codice al primo uso valido. */
export function verifySigninCode(
  email: string,
  code: string,
  nowSeconds: number,
): MemberRow | null {
  const db = getDb();
  const normalized = email.trim().toLowerCase();
  const rows = db
    .select()
    .from(signinCodes)
    .where(
      and(
        eq(signinCodes.email, normalized),
        eq(signinCodes.code, hashCode(code.trim())),
        eq(signinCodes.used, 0),
        gt(signinCodes.expiresAt, nowSeconds),
      ),
    )
    .all();
  const entry = rows[0];
  if (!entry) return null;

  // Brucia il codice anche se il membro è appena uscito dalla lista.
  db.update(signinCodes).set({ used: 1 }).where(eq(signinCodes.id, entry.id)).run();

  const memberRows = db.select().from(members).where(eq(members.email, normalized)).all();
  const member = memberRows[0];
  if (!member) return null;
  if (!memberCanSignIn(member, nowSeconds)) return null;
  return member;
}

/** Crea una sessione, rispetta il tetto di sessioni per membro, imposta il cookie. */
export async function createSession(memberId: number, nowSeconds: number): Promise<void> {
  const db = getDb();
  const token = randomBytes(32).toString("hex");

  // Tetto sessioni: tieni le più recenti, cancella le più vecchie oltre il cap.
  const open = db
    .select({ id: sessions.id })
    .from(sessions)
    .where(eq(sessions.memberId, memberId))
    .orderBy(desc(sessions.id))
    .all();
  const extra = open.slice(SESSION_CAP_PER_MEMBER - 1);
  for (const row of extra) {
    db.delete(sessions).where(eq(sessions.id, row.id)).run();
  }

  db.insert(sessions)
    .values({
      sessionId: hashCode(token),
      memberId,
      expiresAt: nowSeconds + SESSION_LIFE_SECONDS,
    })
    .run();

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_LIFE_SECONDS,
  });
}

export async function destroyCurrentSession(nowSeconds: number): Promise<void> {
  const db = getDb();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    db.delete(sessions).where(eq(sessions.sessionId, hashCode(token))).run();
  }
  cookieStore.delete(SESSION_COOKIE);
}

/**
 * Il membro della richiesta corrente, o null.
 * Ricontrolla SEMPRE la riga del membro sul server, mai fidarsi del solo cookie.
 * Vita scorrevole: se la sessione sta per scadere, la estende.
 */
export async function getCurrentMember(): Promise<MemberRow | null> {
  const db = getDb();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const nowSeconds = Math.floor(Date.now() / 1000);
  const rows = db
    .select()
    .from(sessions)
    .where(and(eq(sessions.sessionId, hashCode(token)), gt(sessions.expiresAt, nowSeconds)))
    .all();
  const session = rows[0];
  if (!session) return null;

  const memberRows = db.select().from(members).where(eq(members.id, session.memberId)).all();
  const member = memberRows[0];
  if (!member) return null;
  if (!memberCanSignIn(member, nowSeconds)) return null;

  // Rinnovo scorrevole della sessione.
  if (session.expiresAt - nowSeconds < SESSION_RENEW_THRESHOLD) {
    db.update(sessions)
      .set({ expiresAt: nowSeconds + SESSION_LIFE_SECONDS })
      .where(eq(sessions.id, session.id))
      .run();
  }
  return member;
}

export function logAudit(memberId: number | null, action: string, details?: string): void {
  const db = getDb();
  db.insert(auditLog)
    .values({
      memberId,
      action,
      details: details ?? null,
      timestamp: Math.floor(Date.now() / 1000),
    })
    .run();
}

/** Pulizia: codici scaduti e sessioni scadute. Chiamata dalle job di manutenzione. */
export function cleanupExpired(nowSeconds: number): void {
  const db = getDb();
  db.delete(signinCodes).where(sql`${signinCodes.expiresAt} < ${nowSeconds}`).run();
  db.delete(sessions).where(sql`${sessions.expiresAt} < ${nowSeconds}`).run();
}
