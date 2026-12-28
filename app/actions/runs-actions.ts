"use server";

import { getCurrentMember } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { runs, runSteps, engineConnections, agents, approvals } from "@/lib/schema";
import { eq, desc, and, gt } from "drizzle-orm";
import { logAudit } from "@/lib/auth";

export type RunRow = {
  id: number;
  engine: string;
  status: string;
  credits: number;
  startedAt: number;
  completedAt: number | null;
  result: string | null;
  steps: { id: number; step: number; name: string; status: string; output: string | null }[];
};

export async function getRuns(): Promise<RunRow[]> {
  const member = await getCurrentMember();
  if (!member) return [];

  const db = getDb();
  const runRows = db
    .select()
    .from(runs)
    .where(eq(runs.memberId, member.id))
    .orderBy(desc(runs.id))
    .all();

  return runRows.map((r) => {
    const steps = db
      .select()
      .from(runSteps)
      .where(eq(runSteps.runId, r.id))
      .orderBy(runSteps.step)
      .all();
    return {
      id: r.id,
      engine: r.engine,
      status: r.status,
      credits: r.credits,
      startedAt: r.startedAt,
      completedAt: r.completedAt,
      result: r.result,
      steps: steps.map((s) => ({
        id: s.id,
        step: s.step,
        name: s.name,
        status: s.status,
        output: s.output,
      })),
    };
  });
}

export async function stopRun(runId: number): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  const row = db
    .select()
    .from(runs)
    .where(and(eq(runs.id, runId), eq(runs.memberId, member.id)))
    .all()[0];

  if (!row) return { ok: false, error: "Run non trovato." };
  if (row.status !== "running") return { ok: false, error: "Run non in esecuzione." };

  db.update(runs).set({ status: "stopped", completedAt: Math.floor(Date.now() / 1000) }).where(and(eq(runs.id, runId), eq(runs.memberId, member.id))).run();
  logAudit(member.id, "run_stopped", String(runId));
  return { ok: true };
}

export async function getMissionControl() {
  const member = await getCurrentMember();
  if (!member) return null;

  const db = getDb();

  // Engine connections
  const connections = db
    .select()
    .from(engineConnections)
    .where(eq(engineConnections.memberId, member.id))
    .all();

  // Agents at work
  const agentRows = db
    .select()
    .from(agents)
    .where(eq(agents.memberId, member.id))
    .all();

  // Pending approvals
  const pendingApprovals = db
    .select()
    .from(approvals)
    .where(and(eq(approvals.memberId, member.id), eq(approvals.status, "pending")))
    .all();

  // Runs today
  const todayStart = Math.floor(Date.now() / 1000) - 86400;
  const runsToday = db
    .select()
    .from(runs)
    .where(and(eq(runs.memberId, member.id), gt(runs.startedAt, todayStart)))
    .all();

  // Recent runs for alerts
  const recentRuns = db
    .select()
    .from(runs)
    .where(eq(runs.memberId, member.id))
    .orderBy(desc(runs.id))
    .limit(5)
    .all();

  return {
    enginesPlugged: connections.length,
    enginesTotal: 4,
    agentsAtWork: agentRows.filter((a) => a.status === "working").length,
    agentsTotal: agentRows.length,
    approvalsWaiting: pendingApprovals.length,
    runsToday: runsToday.length,
    alerts: recentRuns.filter((r) => r.status === "failed").length,
  };
}
