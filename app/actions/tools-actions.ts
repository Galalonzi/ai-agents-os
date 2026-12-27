"use server";

import { getCurrentMember } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { toolFlags, runs, runSteps } from "@/lib/schema";
import { eq, and, desc } from "drizzle-orm";
import { TOOLS, type ToolCatalogEntry } from "@/lib/tools-registry";

export async function getTools(): Promise<(ToolCatalogEntry & { enabled: boolean })[]> {
  const member = await getCurrentMember();
  if (!member) return [];

  const db = getDb();
  const flags = db.select().from(toolFlags).all();
  const flagMap = new Map(flags.map((f) => [f.toolId, f.enabled === 1]));

  return TOOLS.map((t) => ({
    ...t,
    enabled: flagMap.get(t.id) ?? true,
  }));
}

export async function getTool(id: string): Promise<(ToolCatalogEntry & { enabled: boolean }) | null> {
  const tools = await getTools();
  return tools.find((t) => t.id === id) ?? null;
}

export async function toggleTool(id: string, enabled: boolean): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  const existing = db.select().from(toolFlags).where(eq(toolFlags.toolId, id)).all()[0];

  if (existing) {
    db.update(toolFlags).set({ enabled: enabled ? 1 : 0 }).where(eq(toolFlags.toolId, id)).run();
  } else {
    db.insert(toolFlags).values({ toolId: id, enabled: enabled ? 1 : 0 }).run();
  }
  return { ok: true };
}

export async function getRecentRunsForTool(toolId: string): Promise<{ id: number; status: string; credits: number; startedAt: number; result: string | null }[]> {
  const member = await getCurrentMember();
  if (!member) return [];

  const db = getDb();
  const rows = db
    .select()
    .from(runs)
    .where(and(eq(runs.memberId, member.id), eq(runs.engine, ""))) // placeholder filter
    .orderBy(desc(runs.id))
    .limit(5)
    .all();

  return rows.map((r) => ({
    id: r.id,
    status: r.status,
    credits: r.credits,
    startedAt: r.startedAt,
    result: r.result,
  }));
}
