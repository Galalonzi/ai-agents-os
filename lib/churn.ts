import "server-only";
import { getDb } from "./db";
import { members, sessions, engineConnections, webhookEvents, auditLog } from "./schema";
import { eq, and } from "drizzle-orm";
import { sendEmail } from "./outbox";
import { logAudit } from "./auth";

export async function handleChurn(memberId: number): Promise<void> {
  const db = getDb();
  const now = Math.floor(Date.now() / 1000);

  // 1. Revoca immediata dell'accesso
  db.update(members)
    .set({ status: "churned", accessEndsAt: now })
    .where(eq(members.id, memberId))
    .run();

  // 2. Cancella tutte le sessioni
  db.delete(sessions).where(eq(sessions.memberId, memberId)).run();

  // 3. Cancella le chiavi sigillate
  db.delete(engineConnections).where(eq(engineConnections.memberId, memberId)).run();

  // 4. Bozza email (send lock: finisce in outbox locale)
  const member = db.select().from(members).where(eq(members.id, memberId)).all()[0];
  if (member) {
    sendEmail({
      to: member.email,
      subject: "Il tuo accesso è terminato",
      body: `Ciao,\n\nIl tuo accesso all'AI Agent OS è terminato.\n\nPer riaderire, visita la pagina di accesso e usa la tua email Skool.\n\nGrazie per aver fatto parte della community.`,
    });
  }

  logAudit(memberId, "churn_handled", "access revoked, sessions and keys deleted");
}
