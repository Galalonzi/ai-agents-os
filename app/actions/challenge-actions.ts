"use server";

import { getCurrentMember, logAudit } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { challengeEnrolments, dailyOutreachLogs } from "@/lib/schema";
import { eq, and, desc } from "drizzle-orm";

export type ChallengeStatus = {
  startDate: number;
  dayNumber: number;
  streak: number;
  totalContacts: number;
  bookedReplies: number;
  grid: { day: number; contacts: number }[];
};

export async function getChallengeStatus(): Promise<ChallengeStatus | null> {
  const member = await getCurrentMember();
  if (!member) return null;

  const db = getDb();
  const enrolment = db
    .select()
    .from(challengeEnrolments)
    .where(eq(challengeEnrolments.memberId, member.id))
    .all()[0];

  if (!enrolment) return null;

  const now = Math.floor(Date.now() / 1000);
  const dayNumber = Math.floor((now - enrolment.startDate) / 86400) + 1;

  const logs = db
    .select()
    .from(dailyOutreachLogs)
    .where(eq(dailyOutreachLogs.memberId, member.id))
    .orderBy(desc(dailyOutreachLogs.date))
    .all();

  const totalContacts = logs.reduce((sum, l) => sum + l.contacts, 0);
  const bookedReplies = logs.reduce((sum, l) => sum + l.booked, 0);

  const grid: { day: number; contacts: number }[] = [];
  for (let d = 1; d <= Math.min(dayNumber, 100); d++) {
    const log = logs.find((l) => Math.floor((l.date - enrolment.startDate) / 86400) + 1 === d);
    grid.push({ day: d, contacts: log ? log.contacts : 0 });
  }

  return {
    startDate: enrolment.startDate,
    dayNumber: Math.min(dayNumber, 100),
    streak: enrolment.streak,
    totalContacts,
    bookedReplies,
    grid,
  };
}

export async function logOutreach(input: {
  channel: string;
  contacts: number;
  replies: number;
  booked: number;
}): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  db.insert(dailyOutreachLogs)
    .values({
      memberId: member.id,
      date: now,
      channel: input.channel,
      contacts: input.contacts,
      replies: input.replies,
      booked: input.booked,
    })
    .run();

  logAudit(member.id, "outreach_logged", `${input.channel}: ${input.contacts}`);
  return { ok: true };
}
