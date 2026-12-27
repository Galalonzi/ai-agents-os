"use client";

import { useEffect, useState } from "react";
import { getTools, toggleTool } from "@/app/actions/tools-actions";
import type { ToolCatalogEntry } from "@/lib/tools-registry";
import Link from "next/link";

type Tool = ToolCatalogEntry & { enabled: boolean };

export default function StrumentiPage() {
  const [tools, setTools] = useState<Tool[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const load = async () => {
    const data = await getTools();
    setTools(data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleToggle = async (id: string, enabled: boolean) => {
    await toggleTool(id, enabled);
    load();
  };

  const filtered = tools.filter((t) => {
    const matchSearch =
      !search.trim() ||
      t.name.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase());
    const matchCategory = !category || t.category === category;
    return matchSearch && matchCategory;
  });

  const categories = [...new Set(tools.map((t) => t.category))];

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Strumenti</h1>
      <p className="mt-2 text-sm opacity-70">Registro cercabile, raggruppato per categoria.</p>

      <div className="mt-4 flex gap-3">
        <input
          placeholder="Cerca strumenti..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
        >
          <option value="">Tutte le categorie</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-white/10 p-8 text-center">
          <p className="text-sm opacity-60">Nessuno strumento trovato.</p>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tool) => (
            <div key={tool.id} className="glass rounded-xl p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-medium text-sm">{tool.name}</h3>
                  <p className="text-xs text-purple-400">{tool.category}</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tool.enabled}
                    onChange={(e) => handleToggle(tool.id, e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-white/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
              </div>
              <p className="mt-2 text-xs opacity-60">{tool.description}</p>
              <p className="mt-2 text-xs opacity-50">Motore: {tool.bestEngine}</p>
              {tool.sendsSomething && (
                <p className="mt-1 text-xs text-orange-400">Invia qualcosa: va in Approvazioni</p>
              )}
              <Link
                href={`/strumenti/${tool.id}`}
                className="mt-3 inline-block text-xs text-purple-400 hover:underline"
              >
                Apri →
              </Link>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
