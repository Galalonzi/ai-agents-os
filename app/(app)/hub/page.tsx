"use client";

import { useState, useRef } from "react";
import { getAdapter } from "@/lib/adapters";

type RunState = {
  prompt: string;
  engine: string;
  reason: string;
  output: string;
  running: boolean;
};

export default function HubPage() {
  const [prompt, setPrompt] = useState("");
  const [run, setRun] = useState<RunState | null>(null);
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const pickEngine = (text: string): { engine: string; reason: string } => {
    const lower = text.toLowerCase();
    if (/codice|debug|refactor|bug|funzione|variabile/.test(lower)) {
      return { engine: "codex", reason: "Il lavoro parla di codice: Codex è il più adatto." };
    }
    if (/immagine|foto|documento|pdf|sintesi/.test(lower)) {
      return { engine: "gemini", reason: "Coinvolge immagini o documenti: Gemini è il più adatto." };
    }
    if (/ricerca|analisi|ragionamento|scrivi|articolo|email/.test(lower)) {
      const isLong = text.length > 200;
      if (isLong) {
        return { engine: "claude", reason: "Testo lungo e analisi: Claude è il più adatto." };
      }
      return { engine: "grok", reason: "Ricerca e brainstorming veloci: Grok Bot è il più adatto." };
    }
    return { engine: "grok", reason: "Compito generico: Grok Bot è il più adatto." };
  };

  const runPrompt = async () => {
    if (!prompt.trim()) return;
    const { engine, reason } = pickEngine(prompt);
    setRun({ prompt, engine, reason, output: "", running: true });
    setStreaming(true);

    const adapter = getAdapter(engine);
    if (!adapter) {
      setRun((r) => (r ? { ...r, output: "Motore non disponibile.", running: false } : null));
      setStreaming(false);
      return;
    }

    abortRef.current = new AbortController();
    try {
      for await (const chunk of adapter.stream(prompt)) {
        if (abortRef.current?.signal.aborted) break;
        setRun((r) => (r ? { ...r, output: r.output + chunk } : null));
      }
    } catch {
      setRun((r) => (r ? { ...r, output: r.output + "\n[errore]" } : null));
    } finally {
      setRun((r) => (r ? { ...r, running: false } : null));
      setStreaming(false);
    }
  };

  const stop = () => {
    abortRef.current?.abort();
    setStreaming(false);
    setRun((r) => (r ? { ...r, running: false } : null));
  };

  return (
    <main className="flex flex-col items-center p-6">
      <div className="w-full max-w-2xl">
        <h1 className="text-xl font-semibold">Hub</h1>
        <p className="mt-2 text-sm opacity-70">Una casella per tutto. Scrivi cosa vuoi fare.</p>

        <div className="mt-6">
          <textarea
            className="w-full rounded-xl border border-white/10 bg-white/5 p-4 text-sm outline-none focus:border-purple-400"
            rows={4}
            placeholder="Es. Scrivimi un articolo sul mercato immobiliare a Milano..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <div className="mt-3 flex items-center gap-3">
            <button
              onClick={runPrompt}
              disabled={streaming || !prompt.trim()}
              className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium hover:bg-purple-500 disabled:opacity-50"
            >
              {streaming ? "In esecuzione..." : "Esegui"}
            </button>
            {streaming && (
              <button
                onClick={stop}
                className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium hover:bg-orange-500"
              >
                Ferma
              </button>
            )}
          </div>
        </div>

        {run && (
          <div className="mt-6 glass rounded-xl p-4">
            <div className="flex items-center gap-2 text-sm">
              <span className="opacity-60">Motore:</span>
              <span className="font-medium text-purple-400">{run.engine}</span>
              <span className="text-xs opacity-50">— {run.reason}</span>
            </div>
            <div className="mt-3 whitespace-pre-wrap text-sm">{run.output}</div>
            {run.running && <div className="mt-2 h-1 w-full animate-pulse rounded bg-purple-500/30" />}
          </div>
        )}
      </div>
    </main>
  );
}
