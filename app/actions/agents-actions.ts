"use server";

import { getCurrentMember, logAudit } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { agents, boardTasks } from "@/lib/schema";
import { eq, and, desc } from "drizzle-orm";

export type AgentRow = {
  id: number;
  name: string;
  job: string;
  engine: string;
  skills: string[];
  status: string;
  createdAt: number;
};

export type BoardTaskRow = {
  id: number;
  title: string;
  status: string;
  priority: string;
  column: string;
  createdAt: number;
  updatedAt: number;
};

export async function getAgents(): Promise<AgentRow[]> {
  const member = await getCurrentMember();
  if (!member) return [];
  const db = getDb();
  const rows = db.select().from(agents).where(eq(agents.memberId, member.id)).orderBy(desc(agents.id)).all();
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    job: r.job,
    engine: r.engine,
    skills: r.skills ? JSON.parse(r.skills) : [],
    status: r.status,
    createdAt: r.createdAt,
  }));
}

export async function createAgent(input: {
  name: string;
  job: string;
  engine: string;
  skills?: string[];
}): Promise<{ ok: boolean; id?: number; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };
  if (!input.name.trim() || !input.job.trim()) return { ok: false, error: "Nome e lavoro obbligatori." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const result = db
    .insert(agents)
    .values({
      memberId: member.id,
      name: input.name.trim(),
      job: input.job.trim(),
      engine: input.engine,
      skills: JSON.stringify(input.skills ?? []),
      status: "idle",
      createdAt: now,
      updatedAt: now,
    })
    .run();

  logAudit(member.id, "agent_created", input.name.trim());
  return { ok: true, id: Number(result.lastInsertRowid) };
}

export async function updateAgentStatus(id: number, status: string): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const result = db
    .update(agents)
    .set({ status, updatedAt: now })
    .where(and(eq(agents.id, id), eq(agents.memberId, member.id)))
    .run();

  if (result.changes === 0) return { ok: false, error: "Agente non trovato." };
  return { ok: true };
}

export async function deleteAgent(id: number): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  const result = db.delete(agents).where(and(eq(agents.id, id), eq(agents.memberId, member.id))).run();
  if (result.changes === 0) return { ok: false, error: "Agente non trovato." };
  logAudit(member.id, "agent_deleted", String(id));
  return { ok: true };
}

export async function getBoardTasks(): Promise<BoardTaskRow[]> {
  const member = await getCurrentMember();
  if (!member) return [];
  const db = getDb();
  const rows = db.select().from(boardTasks).where(eq(boardTasks.memberId, member.id)).orderBy(desc(boardTasks.id)).all();
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    status: r.status,
    priority: r.priority,
    column: r.column,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));
}

export async function createBoardTask(input: {
  title: string;
  priority?: string;
}): Promise<{ ok: boolean; id?: number; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };
  if (!input.title.trim()) return { ok: false, error: "Titolo obbligatorio." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const result = db
    .insert(boardTasks)
    .values({
      memberId: member.id,
      title: input.title.trim(),
      status: "todo",
      priority: input.priority || "medium",
      column: "todo",
      createdAt: now,
      updatedAt: now,
    })
    .run();

  logAudit(member.id, "board_task_created", input.title.trim());
  return { ok: true, id: Number(result.lastInsertRowid) };
}

export async function moveBoardTask(id: number, column: string): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const result = db
    .update(boardTasks)
    .set({ column, status: column === "done" ? "done" : column === "in_progress" ? "in_progress" : "todo", updatedAt: now })
    .where(and(eq(boardTasks.id, id), eq(boardTasks.memberId, member.id)))
    .run();

  if (result.changes === 0) return { ok: false, error: "Task non trovato." };
  return { ok: true };
}

export async function deleteBoardTask(id: number): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  const result = db.delete(boardTasks).where(and(eq(boardTasks.id, id), eq(boardTasks.memberId, member.id))).run();
  if (result.changes === 0) return { ok: false, error: "Task non trovato." };
  return { ok: true };
}
