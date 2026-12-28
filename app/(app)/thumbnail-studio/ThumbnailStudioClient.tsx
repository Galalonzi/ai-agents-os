"use client";

import { useEffect, useState } from "react";

export default function ThumbnailStudioClient() {
  const [items, setItems] = useState<any[]>([]);
  const [title, setTitle] = useState("");

  const load = async () => {
    const res = await fetch("/api/thumbnails");
    if (!res.ok) return;
    setItems(await res.json());
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!title.trim()) return;
    await fetch("/api/thumbnails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    setTitle("");
    load();
  };

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Thumbnail Studio</h1>
      <p className="mt-2 text-sm opacity-70">Genera miniature per i tuoi contenuti.</p>
      <div className="mt-4 flex gap-2">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titolo miniature..." className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400" />
        <button onClick={handleCreate} className="rounded-lg bg-purple-600 px-4 py-2 text-sm text-white">Crea</button>
      </div>
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <div key={item.id} className="glass rounded-xl p-4">
            <h3 className="font-medium text-sm">{item.title}</h3>
            <p className="text-xs opacity-60 mt-1">Crediti: {item.credits}</p>
            <p className="text-xs opacity-60">Stato: {item.status}</p>
            <p className="text-xs opacity-50 mt-2 truncate">{item.outputUrl}</p>
          </div>
        ))}
      </div>
      {items.length === 0 && <p className="mt-8 text-center text-sm opacity-60">Nessuna miniatura creata.</p>}
    </main>
  );
}
