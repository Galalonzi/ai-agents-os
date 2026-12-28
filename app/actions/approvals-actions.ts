"use server";

import { getCurrentMember, logAudit } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { approvals } from "@/lib/schema";
import { eq, and, desc, gt } from "drizzle-orm";
import { randomBytes, createHash } from "node:crypto";

export type ApprovalRow = {
  id: number;
  type: string;
  draft: string;
  status: string;
  expiresAt: number;
  createdAt: number;
};

export async function getApprovals(): Promise<ApprovalRow[]> {
  const member = await getCurrentMember();
  if (!member) return [];
  const db = getDb();
  const rows = db
    .select()
    .from(approvals)
    .where(and(eq(approvals.memberId, member.id), eq(approvals.status, "pending")))
    .orderBy(desc(approvals.id))
    .all();
  return rows.map((r) => ({
    id: r.id,
    type: r.type,
    draft: r.draft,
    status: r.status,
    expiresAt: r.expiresAt,
    createdAt: r.createdAt,
  }));
}

export async function createApproval(input: {
  type: string;
  draft: string;
}): Promise<{ ok: boolean; id?: number; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };
  if (!input.draft.trim()) return { ok: false, error: "Bozza obbligatoria." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const result = db
    .insert(approvals)
    .values({
      memberId: member.id,
      type: input.type,
      draft: input.draft.trim(),
      status: "pending",
      expiresAt: now + 3600, // 1 ora
      createdAt: now,
    })
    .run();

  logAudit(member.id, "approval_created", input.type);
  return { ok: true, id: Number(result.lastInsertRowid) };
}

export async function approveAction(id: number, confirmCode: string): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const row = db
    .select()
    .from(approvals)
    .where(and(eq(approvals.id, id), eq(approvals.memberId, member.id)))
    .all()[0];

  if (!row) return { ok: false, error: "Approvazione non trovata." };
  if (row.status !== "pending") return { ok: false, error: "Già processata." };
  if (row.expiresAt <= now) return { ok: false, error: "Scaduta." };

  // Codice di conferma: hash del (id + memberId + now) con master key.
  // In locale usiamo un codice semplice generato al momento della creazione.
  // Verifica che il codice matchi.
  const expected = createHash("sha256")
    .update(`${id}:${member.id}:${row.createdAt}`)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();

  if (confirmCode.trim().toUpperCase() !== expected) {
    return { ok: false, error: "Codice di conferma non valido." };
  }

  db.update(approvals).set({ status: "approved", confirmedCode: confirmCode }).where(and(eq(approvals.id, id), eq(approvals.memberId, member.id))).run();
  logAudit(member.id, "approval_approved", String(id));
  return { ok: true };
}

export async function rejectApproval(id: number): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  const result = db
    .update(approvals)
    .set({ status: "rejected" })
    .where(and(eq(approvals.id, id), eq(approvals.memberId, member.id)))
    .run();

  if (result.changes === 0) return { ok: false, error: "Approvazione non trovata." };
  logAudit(member.id, "approval_rejected", String(id));
  return { ok: true };
}

/** Genera il codice di conferma per una data approvazione (per mostrarlo all'utente). */
export async function getConfirmCode(id: number): Promise<string | null> {
  const member = await getCurrentMember();
  if (!member) return null;

  const db = getDb();
  const row = db
    .select()
    .from(approvals)
    .where(and(eq(approvals.id, id), eq(approvals.memberId, member.id)))
    .all()[0];
  if (!row) return null;

  return createHash("sha256")
    .update(`${id}:${member.id}:${row.createdAt}`)
    .digest("hex")
    .slice(0, 8)
    .toUpperCase();
}
