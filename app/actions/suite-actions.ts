"use server";

import { getCurrentMember, logAudit } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { suiteProjects, approvals } from "@/lib/schema";
import { eq, and, desc } from "drizzle-orm";

export type SuiteProjectRow = {
  id: number;
  title: string;
  status: string;
  spendCap: number;
  createdAt: number;
  updatedAt: number;
};

export async function getSuiteProjects(): Promise<SuiteProjectRow[]> {
  const member = await getCurrentMember();
  if (!member) return [];
  const db = getDb();
  const rows = db.select().from(suiteProjects).where(eq(suiteProjects.memberId, member.id)).orderBy(desc(suiteProjects.id)).all();
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    status: r.status,
    spendCap: r.spendCap,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));
}

export async function createSuiteProject(input: { title: string; spendCap?: number }): Promise<{ ok: boolean; id?: number; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };
  if (!input.title.trim()) return { ok: false, error: "Titolo obbligatorio." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const result = db
    .insert(suiteProjects)
    .values({
      memberId: member.id,
      title: input.title.trim(),
      status: "draft",
      spendCap: input.spendCap ?? 0,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  logAudit(member.id, "suite_project_created", input.title.trim());
  return { ok: true, id: Number(result.lastInsertRowid) };
}

export async function publishSuiteProject(id: number): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  // Ogni publish va in Approvazioni prima.
  const project = db
    .select()
    .from(suiteProjects)
    .where(and(eq(suiteProjects.id, id), eq(suiteProjects.memberId, member.id)))
    .all()[0];
  if (!project) return { ok: false, error: "Progetto non trovato." };

  const now = Math.floor(Date.now() / 1000);
  db.insert(approvals)
    .values({
      memberId: member.id,
      type: "publish",
      draft: `Pubblicazione progetto: ${project.title}`,
      status: "pending",
      expiresAt: now + 3600,
      createdAt: now,
    })
    .run();

  logAudit(member.id, "suite_publish_requested", project.title);
  return { ok: true };
}
