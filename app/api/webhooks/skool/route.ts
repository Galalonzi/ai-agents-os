import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { webhookEvents, members } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { verifySkoolSignature } from "@/lib/skool-webhook";
import { handleChurn } from "@/lib/churn";
import { logAudit } from "@/lib/auth";

const SKOOL_WEBHOOK_SECRET =
  process.env.SKOOL_WEBHOOK_SECRET ||
  (process.env.NODE_ENV === "production" ? "" : "dev-secret");

export async function POST(request: NextRequest) {
  if (!SKOOL_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Webhook secret not configured" }, { status: 503 });
  }
  const body = await request.text();
  const signature = request.headers.get("x-skool-signature") || "";

  if (!verifySkoolSignature(body, signature, SKOOL_WEBHOOK_SECRET)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: { event: string; email: string; idempotency_key: string };
  try {
    payload = JSON.parse(body);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (
    !payload ||
    typeof payload !== "object" ||
    typeof payload.idempotency_key !== "string" ||
    typeof payload.event !== "string" ||
    typeof payload.email !== "string" ||
    !payload.idempotency_key.trim() ||
    !payload.event.trim() ||
    !payload.email.trim()
  ) {
    return NextResponse.json({ error: "Missing or invalid fields" }, { status: 400 });
  }

  const db = getDb();

  // Idempotency check
  const existing = db
    .select()
    .from(webhookEvents)
    .where(eq(webhookEvents.key, payload.idempotency_key))
    .all()[0];

  if (existing) {
    return NextResponse.json({ status: "already_processed" }, { status: 200 });
  }

  // Record event
  db.insert(webhookEvents)
    .values({
      key: payload.idempotency_key,
      payload: body,
      processed: 0,
    })
    .run();

  const email = payload.email.trim().toLowerCase();
  const member = db.select().from(members).where(eq(members.email, email)).all()[0];

  if (!member) {
    // Unknown email: record but do nothing
    db.update(webhookEvents).set({ processed: 1, processedAt: Math.floor(Date.now() / 1000) }).where(eq(webhookEvents.key, payload.idempotency_key)).run();
    return NextResponse.json({ status: "unknown_member" }, { status: 200 });
  }

  const now = Math.floor(Date.now() / 1000);

  switch (payload.event) {
    case "new_member":
      db.update(members).set({ status: "active" }).where(eq(members.id, member.id)).run();
      logAudit(member.id, "skool_new_member", email);
      break;

    case "cancelling":
      // Keep access until paid period ends
      db.update(members).set({ status: "cancelled" }).where(eq(members.id, member.id)).run();
      logAudit(member.id, "skool_cancelling", email);
      break;

    case "card_declined":
      // Keep access until last retry + 1 day
      db.update(members)
        .set({ accessEndsAt: now + 86400, status: "cancelled" })
        .where(eq(members.id, member.id))
        .run();
      logAudit(member.id, "skool_card_declined", email);
      break;

    case "churned":
      await handleChurn(member.id);
      break;

    default:
      // Unknown event: record but do nothing
      break;
  }

  db.update(webhookEvents)
    .set({ processed: 1, processedAt: Math.floor(Date.now() / 1000) })
    .where(eq(webhookEvents.key, payload.idempotency_key))
    .run();

  return NextResponse.json({ status: "processed" }, { status: 200 });
}
