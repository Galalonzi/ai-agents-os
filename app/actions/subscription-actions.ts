"use server";

import { getCurrentMember, logAudit } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { subscriptions } from "@/lib/schema";
import { eq, desc } from "drizzle-orm";

export type SubscriptionRow = {
  id: number;
  service: string;
  amount: number;
  status: string;
  startDate: number;
  endDate: number;
};

export async function getSubscriptions(): Promise<SubscriptionRow[]> {
  const member = await getCurrentMember();
  if (!member) return [];
  const db = getDb();
  const rows = db.select().from(subscriptions).where(eq(subscriptions.memberId, member.id)).orderBy(desc(subscriptions.id)).all();
  return rows.map((r) => ({
    id: r.id,
    service: r.service,
    amount: r.amount,
    status: r.status,
    startDate: r.startDate,
    endDate: r.endDate,
  }));
}
