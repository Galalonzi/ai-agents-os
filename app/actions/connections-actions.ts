"use server";

import { z } from "zod";
import { getCurrentMember } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { engineConnections } from "@/lib/schema";
import { eq, and } from "drizzle-orm";
import { seal, lastFour } from "@/lib/vault";
import { logAudit } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { headers } from "next/headers";

const engineSchema = z.enum(["grok", "claude", "gemini", "codex"]);
const keySchema = z.string().trim().min(10).max(500);

export type ConnectionResult = { ok?: boolean; error?: string; lastFour?: string };

export async function saveConnection(engine: string, key: string): Promise<ConnectionResult> {
  const member = await getCurrentMember();
  if (!member) return { error: "Non autenticato." };

  const parsedEngine = engineSchema.safeParse(engine);
  if (!parsedEngine.success) return { error: "Motore non valido." };

  const parsedKey = keySchema.safeParse(key);
  if (!parsedKey.success) return { error: "Chiave non valida (min 10 caratteri)." };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = rateLimit(`conn:${ip}:${member.id}`, 10, 300);
  if (!rl.ok) return { error: `Troppi tentativi. Riprova tra ${rl.retryAfterSeconds}s.` };

  const lf = lastFour(parsedKey.data);
  const sealed = seal(parsedKey.data);

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  await db
    .insert(engineConnections)
    .values({
      memberId: member.id,
      engine: parsedEngine.data,
      sealedKey: sealed,
      lastFour: lf,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [engineConnections.memberId, engineConnections.engine],
      set: { sealedKey: sealed, lastFour: lf, updatedAt: now },
    })
    .run();

  logAudit(member.id, "connection_saved", parsedEngine.data);
  return { ok: true, lastFour: lf };
}

export async function removeConnection(engine: string): Promise<ConnectionResult> {
  const member = await getCurrentMember();
  if (!member) return { error: "Non autenticato." };

  const parsed = engineSchema.safeParse(engine);
  if (!parsed.success) return { error: "Motore non valido." };

  const db = getDb();
  await db
    .delete(engineConnections)
    .where(and(eq(engineConnections.memberId, member.id), eq(engineConnections.engine, parsed.data)))
    .run();

  logAudit(member.id, "connection_removed", parsed.data);
  return { ok: true };
}

export async function getConnections(): Promise<{ engine: string; lastFour: string; updatedAt: number }[]> {
  const member = await getCurrentMember();
  if (!member) return [];

  const db = getDb();
  const rows = db
    .select()
    .from(engineConnections)
    .where(eq(engineConnections.memberId, member.id))
    .all();

  return rows.map((r) => ({
    engine: r.engine,
    lastFour: r.lastFour,
    updatedAt: r.updatedAt,
  }));
}
