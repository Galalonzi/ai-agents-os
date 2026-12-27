"use client";

import { useEffect, useState } from "react";
import {
  getNotes,
  searchNotes,
  getNote,
  getBacklinks,
  createNote,
  deleteNote,
  exportNotes,
  type BrainNote,
} from "@/app/actions/brain-actions";

export default function BrainPage() {
  const [notes, setNotes] = useState<BrainNote[]>([]);
  const [selected, setSelected] = useState<BrainNote | null>(null);
  const [backlinks, setBacklinks] = useState<{ id: number; title: string }[]>([]);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newFolder, setNewFolder] = useState("general");

  const load = async () => {
    const data = query.trim() ? await searchNotes(query) : await getNotes();
    setNotes(data);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const openNote = async (id: number) => {
    const note = await getNote(id);
    setSelected(note);
    if (note) {
      setBacklinks(await getBacklinks(id));
    }
  };

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    const result = await createNote({ title: newTitle, content: newContent, folder: newFolder });
    if (result.ok) {
      setCreating(false);
      setNewTitle("");
      setNewContent("");
      setNewFolder("general");
      load();
    }
  };

  const handleDelete = async (id: number) => {
    await deleteNote(id);
    setSelected(null);
    load();
  };

  const handleExport = async () => {
    const result = await exportNotes();
    if (result.ok && result.json) {
      const blob = new Blob([result.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "brain-export.json";
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <main className="flex p-6 gap-6">
      <div className="w-1/3">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Brain</h1>
          <div className="flex gap-2">
            <button onClick={() => setCreating(true)} className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium hover:bg-purple-500">
              Nuova nota
            </button>
            <button onClick={handleExport} className="rounded-lg border border-white/10 px-3 py-1.5 text-xs hover:bg-white/5">
              Esporta
            </button>
          </div>
        </div>

        <input
          placeholder="Cerca nel Brain..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="mt-4 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
        />

        {creating && (
          <div className="mt-4 glass rounded-xl p-4 space-y-2">
            <input
              placeholder="Titolo"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
            />
            <input
              placeholder="Cartella"
              value={newFolder}
              onChange={(e) => setNewFolder(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
            />
            <textarea
              placeholder="Contenuto"
              rows={4}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
            />
            <div className="flex gap-2">
              <button onClick={handleCreate} className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium hover:bg-purple-500">
                Salva
              </button>
              <button onClick={() => setCreating(false)} className="text-xs opacity-60 hover:opacity-100">
                Annulla
              </button>
            </div>
          </div>
        )}

        {notes.length === 0 ? (
          <p className="mt-6 text-sm opacity-60">Nessuna nota. Creane una per iniziare.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {notes.map((note) => (
              <li key={note.id}>
                <button
                  onClick={() => openNote(note.id)}
                  className={`w-full text-left rounded-lg p-3 hover:bg-white/5 ${selected?.id === note.id ? "bg-white/10" : ""}`}
                >
                  <p className="text-sm font-medium">{note.title}</p>
                  <p className="text-xs opacity-50">{note.folder}</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="w-2/3">
        {selected ? (
          <div className="glass rounded-xl p-6">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold">{selected.title}</h2>
                <p className="text-xs opacity-50">Cartella: {selected.folder}</p>
              </div>
              <button onClick={() => handleDelete(selected.id)} className="text-xs text-red-400 hover:underline">
                Elimina
              </button>
            </div>

            <div className="mt-4 whitespace-pre-wrap text-sm">{selected.content}</div>

            {backlinks.length > 0 && (
              <div className="mt-6 border-t border-white/10 pt-4">
                <p className="text-xs opacity-50">Collegata da:</p>
                <ul className="mt-2 space-y-1">
                  {backlinks.map((b) => (
                    <li key={b.id}>
                      <button onClick={() => openNote(b.id)} className="text-sm text-purple-400 hover:underline">
                        {b.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm opacity-50">Seleziona una nota a sinistra o creane una nuova.</p>
          </div>
        )}
      </div>
    </main>
  );
}
