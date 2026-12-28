"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getTool } from "@/app/actions/tools-actions";
import type { ToolCatalogEntry } from "@/lib/tools-registry";

export default function ToolDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [tool, setTool] = useState<(ToolCatalogEntry & { enabled: boolean }) | null>(null);
  const [engine, setEngine] = useState("");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);

  useEffect(() => {
    getTool(id).then((t) => {
      if (t) {
        setTool(t);
        setEngine(t.bestEngine);
      }
    });
  }, [id]);

  const run = async () => {
    if (!input.trim() || !tool) return;
    setRunning(true);
    setOutput("");

    try {
      const res = await fetch("/api/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: `${tool.name}: ${input}`, engine }),
      });

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No body");

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const text = new TextDecoder().decode(value);
        const lines = text.split("\n").filter(Boolean);
        for (const line of lines) {
          const match = line.match(/^data: (.*)$/);
          if (!match) continue;
          const payload = match[1];
          if (payload === "[DONE]") break;
          if (payload === "[ERROR]") {
            setOutput((prev) => prev + "\n[errore]");
            setRunning(false);
            return;
          }
          try {
            const { text: chunk } = JSON.parse(payload);
            setOutput((prev) => prev + chunk);
          } catch {
            // ignore
          }
        }
      }
    } catch {
      setOutput((prev) => prev + "\n[errore]");
    } finally {
      setRunning(false);
    }
  };

  if (!tool) return <main className="p-6"><p className="opacity-60">Caricamento...</p></main>;

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">{tool.name}</h1>
      <p className="mt-2 text-sm opacity-70">{tool.description}</p>

      <div className="mt-4 flex gap-4">
        <div className="flex-1">
          <label className="text-sm opacity-60">Motore</label>
          <select
            value={engine}
            onChange={(e) => setEngine(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
          >
            <option value="grok">Grok Bot</option>
            <option value="claude">Claude</option>
            <option value="gemini">Gemini</option>
            <option value="codex">Codex</option>
          </select>
        </div>
      </div>

      <div className="mt-4">
        <label className="text-sm opacity-60">Input</label>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={4}
          className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 p-3 text-sm outline-none focus:border-purple-400"
          placeholder="Inserisci i dati per lo strumento..."
        />
      </div>

      <button
        onClick={run}
        disabled={running || !input.trim() || !tool.enabled}
        className="mt-3 rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium hover:bg-purple-500 disabled:opacity-50"
      >
        {running ? "In esecuzione..." : "Esegui"}
      </button>

      {!tool.enabled && (
        <p className="mt-2 text-sm text-orange-400">Strumento disattivato. Attivalo nella pagina Strumenti.</p>
      )}

      {output && (
        <div className="mt-6 glass rounded-xl p-4">
          <h3 className="text-sm font-medium mb-2">Risultato</h3>
          <div className="whitespace-pre-wrap text-sm">{output}</div>
        </div>
      )}
    </main>
  );
}
