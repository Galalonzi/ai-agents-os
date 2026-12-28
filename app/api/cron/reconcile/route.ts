import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { members, syncRuns } from "@/lib/schema";
import { eq, sql } from "drizzle-orm";
import { logAudit } from "@/lib/auth";

const RECONCILE_SECRET =
  process.env.CRON_SECRET ||
  (process.env.NODE_ENV === "production" ? "" : "dev-cron-secret");
const SMALL_SHARE_THRESHOLD = 0.05; // 5%

export async function GET(request: NextRequest) {
  if (!RECONCILE_SECRET) {
    return NextResponse.json({ error: "Cron secret not configured" }, { status: 503 });
  }
  const secret = request.headers.get("authorization")?.replace("Bearer ", "") || "";
  if (secret !== RECONCILE_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);

  // Record sync run
  const syncResult = db
    .insert(syncRuns)
    .values({
      status: "pending",
      startedAt: now,
    })
    .run();

  const syncRunId = Number(syncResult.lastInsertRowid);

  // In locale: simula la lista membri (nessuna API reale).
  // In produzione: chiama l'API Skool per la lista membri.
  // Per ora usiamo i membri attivi nel DB come "lista reale" (stand-in).
  const allMembers = db.select().from(members).all();
  const activeMembers = allMembers.filter((m) => m.status === "active" || m.status === "cancelled");

  // Backstop checks
  if (activeMembers.length === 0) {
    db.update(syncRuns).set({ status: "failed", completedAt: now, result: "Lista vuota" }).where(eq(syncRuns.id, syncRunId)).run();
    return NextResponse.json({ error: "Lista membri vuota - abort" }, { status: 500 });
  }

  // Check totals: somma dei membri attivi deve tornare
  const totalInDb = allMembers.length;
  if (totalInDb === 0) {
    db.update(syncRuns).set({ status: "failed", completedAt: now, result: "Nessun membro nel DB" }).where(eq(syncRuns.id, syncRunId)).run();
    return NextResponse.json({ error: "Nessun membro nel DB" }, { status: 500 });
  }

  // Calcola quanti membri verrebbero rimossi
  const toRemove = allMembers.filter((m) => m.status === "churned" && m.misses >= 3);
  const removeShare = toRemove.length / totalInDb;

  if (removeShare > SMALL_SHARE_THRESHOLD) {
    db.update(syncRuns).set({ status: "failed", completedAt: now, result: `Troppi membri da rimuovere: ${toRemove.length}/${totalInDb} (${(removeShare * 100).toFixed(1)}%)` }).where(eq(syncRuns.id, syncRunId)).run();
    return NextResponse.json({ error: "Troppi membri da rimuovere - abort e alert" }, { status: 500 });
  }

  // Misses: incrementa per membri non presenti nella lista reale
  // (in locale: nessun membro viene rimosso dopo un solo miss)
  for (const member of allMembers) {
    if (member.status === "churned") continue;
    // Se il membro non è nella lista reale, incrementa misses
    const inRealList = activeMembers.some((am) => am.id === member.id);
    if (!inRealList) {
      const newMisses = member.misses + 1;
      if (newMisses >= 3) {
        // Rimuovi solo dopo 3 miss
        db.update(members).set({ status: "churned", misses: newMisses, accessEndsAt: now }).where(eq(members.id, member.id)).run();
        logAudit(member.id, "reconcile_churned", `misses: ${newMisses}`);
      } else {
        db.update(members).set({ misses: newMisses }).where(eq(members.id, member.id)).run();
      }
    } else {
      // Reset misses se presente
      if (member.misses > 0) {
        db.update(members).set({ misses: 0 }).where(eq(members.id, member.id)).run();
      }
    }
  }

  db.update(syncRuns).set({ status: "success", completedAt: now, result: `Riconciliazione OK. ${allMembers.length} membri controllati.` }).where(eq(syncRuns.id, syncRunId)).run();

  return NextResponse.json({ status: "ok", members: allMembers.length }, { status: 200 });
}
