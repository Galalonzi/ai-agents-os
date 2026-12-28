"use server";

import { getCurrentMember, logAudit } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { brainNotes } from "@/lib/schema";
import { and, eq, like, or } from "drizzle-orm";

export type BrainNote = {
  id: number;
  title: string;
  content: string;
  folder: string;
  linkedNotes: number[];
  updatedAt: number;
};

function parseLinked(raw: string | null): number[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((n) => typeof n === "number") : [];
  } catch {
    return [];
  }
}

export async function getNotes(folder?: string): Promise<BrainNote[]> {
  const member = await getCurrentMember();
  if (!member) return [];

  const db = getDb();
  const where = folder
    ? and(eq(brainNotes.memberId, member.id), eq(brainNotes.folder, folder))
    : eq(brainNotes.memberId, member.id);

  const rows = db.select().from(brainNotes).where(where).all();
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    content: r.content,
    folder: r.folder,
    linkedNotes: parseLinked(r.linkedNotes),
    updatedAt: r.updatedAt,
  }));
}

export async function searchNotes(query: string): Promise<BrainNote[]> {
  const member = await getCurrentMember();
  if (!member) return [];
  const q = query.trim();
  if (!q) return [];

  const db = getDb();
  const pattern = `%${q}%`;
  const rows = db
    .select()
    .from(brainNotes)
    .where(
      and(
        eq(brainNotes.memberId, member.id),
        or(like(brainNotes.title, pattern), like(brainNotes.content, pattern)),
      ),
    )
    .all();

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    content: r.content,
    folder: r.folder,
    linkedNotes: parseLinked(r.linkedNotes),
    updatedAt: r.updatedAt,
  }));
}

export async function getNote(id: number): Promise<BrainNote | null> {
  const member = await getCurrentMember();
  if (!member) return null;

  const db = getDb();
  // Appartenenza al membro: filtro obbligatorio su memberId.
  const rows = db
    .select()
    .from(brainNotes)
    .where(and(eq(brainNotes.id, id), eq(brainNotes.memberId, member.id)))
    .all();
  const r = rows[0];
  if (!r) return null;

  return {
    id: r.id,
    title: r.title,
    content: r.content,
    folder: r.folder,
    linkedNotes: parseLinked(r.linkedNotes),
    updatedAt: r.updatedAt,
  };
}

/** Backlink: note che puntano a questa nota. */
export async function getBacklinks(id: number): Promise<{ id: number; title: string }[]> {
  const member = await getCurrentMember();
  if (!member) return [];

  const db = getDb();
  const rows = db.select().from(brainNotes).where(eq(brainNotes.memberId, member.id)).all();
  return rows
    .filter((r) => parseLinked(r.linkedNotes).includes(id))
    .map((r) => ({ id: r.id, title: r.title }));
}

export async function createNote(input: {
  title: string;
  content: string;
  folder?: string;
  linkedNotes?: number[];
}): Promise<{ ok: boolean; id?: number; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };
  if (!input.title.trim()) return { ok: false, error: "Titolo obbligatorio." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const result = db
    .insert(brainNotes)
    .values({
      memberId: member.id,
      title: input.title.trim(),
      content: input.content ?? "",
      folder: input.folder?.trim() || "general",
      linkedNotes: JSON.stringify(input.linkedNotes ?? []),
      createdAt: now,
      updatedAt: now,
    })
    .run();

  logAudit(member.id, "brain_note_created", input.title.trim());
  return { ok: true, id: Number(result.lastInsertRowid) };
}

export async function updateNote(input: {
  id: number;
  title: string;
  content: string;
  folder?: string;
  linkedNotes?: number[];
}): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  const result = db
    .update(brainNotes)
    .set({
      title: input.title.trim(),
      content: input.content,
      folder: input.folder?.trim() || "general",
      linkedNotes: JSON.stringify(input.linkedNotes ?? []),
      updatedAt: now,
    })
    // Appartenenza al membro nel WHERE.
    .where(and(eq(brainNotes.id, input.id), eq(brainNotes.memberId, member.id)))
    .run();

  if (result.changes === 0) return { ok: false, error: "Nota non trovata." };
  logAudit(member.id, "brain_note_updated", String(input.id));
  return { ok: true };
}

export async function deleteNote(id: number): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const db = getDb();
  const result = db
    .delete(brainNotes)
    .where(and(eq(brainNotes.id, id), eq(brainNotes.memberId, member.id)))
    .run();

  if (result.changes === 0) return { ok: false, error: "Nota non trovata." };
  logAudit(member.id, "brain_note_deleted", String(id));
  return { ok: true };
}

export async function exportNotes(): Promise<{ ok: boolean; json?: string; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const notes = await getNotes();
  logAudit(member.id, "brain_exported", `${notes.length} note`);
  return { ok: true, json: JSON.stringify(notes, null, 2) };
}

/** Lettura del Brain prima di una run: contesto per il motore. */
export async function readBrainContext(): Promise<string> {
  const member = await getCurrentMember();
  if (!member) return "";

  const db = getDb();
  const rows = db
    .select()
    .from(brainNotes)
    .where(eq(brainNotes.memberId, member.id))
    .all();

  if (rows.length === 0) return "";
  const lines = rows.map((r) => `- ${r.title} (${r.folder}): ${r.content.slice(0, 200)}`);
  return `Contesto dal Brain del membro:\n${lines.join("\n")}`;
}

/** Scrittura nel Brain dopo una run: memoria della run. */
export async function writeBrainMemory(input: {
  title: string;
  content: string;
}): Promise<{ ok: boolean; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };
  if (!input.title.trim()) return { ok: false, error: "Titolo obbligatorio." };

  const db = getDb();
  const now = Math.floor(Date.now() / 1000);
  db.insert(brainNotes)
    .values({
      memberId: member.id,
      title: input.title.trim(),
      content: input.content,
      folder: "memorie",
      linkedNotes: JSON.stringify([]),
      createdAt: now,
      updatedAt: now,
    })
    .run();

  return { ok: true };
}

/** Export manuale del Brain in formato Markdown con backlink. Nessuna chiamata esterna automatica. */
export async function exportBrainMarkdown(): Promise<{ ok: boolean; markdown?: string; error?: string }> {
  const member = await getCurrentMember();
  if (!member) return { ok: false, error: "Non autenticato." };

  const notes = await getNotes();
  if (notes.length === 0) return { ok: true, markdown: "# Brain\n\nNessuna nota." };

  const titleById = new Map(notes.map((n) => [n.id, n.title]));
  const lines: string[] = [`# Brain — esportazione manuale`, ``];

  for (const note of notes) {
    lines.push(`## ${note.title}`);
    lines.push(`Cartella: ${note.folder}`);
    lines.push("");
    lines.push(note.content);
    lines.push("");
    if (note.linkedNotes.length > 0) {
      lines.push("Backlink:");
      for (const lid of note.linkedNotes) {
        const lt = titleById.get(lid);
        if (lt) lines.push(`- [[${lt}]]`);
      }
      lines.push("");
    }
  }

  logAudit(member.id, "brain_export_markdown", `${notes.length} note`);
  return { ok: true, markdown: lines.join("\n") };
}
