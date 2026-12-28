"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";

type Command = {
  id: string;
  label: string;
  category: string;
  action: () => void;
};

const NAV_ITEMS: { label: string; path: string }[] = [
  { label: "Hub", path: "/hub" },
  { label: "Mission Control", path: "/mission-control" },
  { label: "Runs", path: "/runs" },
  { label: "Brain", path: "/brain" },
  { label: "Bot City", path: "/bot-city" },
  { label: "Board", path: "/board" },
  { label: "Strumenti", path: "/strumenti" },
  { label: "Approvazioni", path: "/approvazioni" },
  { label: "Connessioni", path: "/connessioni" },
  { label: "Thumbnail Studio", path: "/thumbnail-studio" },
  { label: "Abbonamenti", path: "/abbonamenti" },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const commands: Command[] = [
    ...NAV_ITEMS.map((item) => ({
      id: `nav-${item.path}`,
      label: `Vai a ${item.label}`,
      category: "Navigazione",
      action: () => router.push(item.path),
    })),
  ];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      inputRef.current?.focus();
    }
  }, [open]);

  const filtered = commands.filter(
    (c) =>
      !query.trim() ||
      c.label.toLowerCase().includes(query.toLowerCase()) ||
      c.category.toLowerCase().includes(query.toLowerCase()),
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 pt-[20vh]"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-white/10 bg-[#0b0b14] p-2 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cerca comandi..."
          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
        />
        <div className="mt-2 max-h-72 overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="p-3 text-center text-sm opacity-60">Nessun comando trovato.</p>
          ) : (
            filtered.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  c.action();
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-white/10"
              >
                <span>{c.label}</span>
                <span className="text-xs opacity-50">{c.category}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
