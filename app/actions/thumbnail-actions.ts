"use server";

import { getCurrentMember, logAudit } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { thumbnailRenders } from "@/lib/schema";
import { eq, desc } from "drizzle-orm";

export type ThumbnailRow = {
  id: number;
  title: string;
  outputUrl: string;
  credits: number;
  status: string;
  createdAt: number;
};

export async function getThumbnails(): Promise<ThumbnailRow[]> {
  const member = await getCurrentMember();
  if (!member) return [];
  const db = getDb();
  const rows = db
    .select()
    .from(thumbnailRenders)
    .where(eq(thumbnailRenders.memberId, member.id))
    .orderBy(desc(thumbnailRenders.id))
    .all();
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    outputUrl: r.outputUrl,
    credits: r.credits,
    status: r.status,
    createdAt: r.createdAt,
  }));
}

export async function createThumbnail(input: { title: string; credits?: number }): Promise<{ ok: boolean; id?: number; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };
  if (!input.title.trim()) return { ok: false, error: "Titolo obbligatorio." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const result = db
    .insert(thumbnailRenders)
    .values({
      memberId: member.id,
      title: input.title.trim(),
      outputUrl: "https://example.com/thumb-placeholder.png", // STAND-IN: No real generation (see lib/adapters.ts)
      credits: input.credits ?? 10,
      status: "pending",
      createdAt: now,
    })
    .run();

  logAudit(member.id, "thumbnail_created", input.title.trim());
  return { ok: true, id: Number(result.lastInsertRowid) };
}