"use client";

import { useEffect, useState } from "react";
import { getRuns, stopRun } from "@/app/actions/runs-actions";

type Run = {
  id: number;
  engine: string;
  status: string;
  credits: number;
  startedAt: number;
  completedAt: number | null;
  result: string | null;
  steps: { id: number; step: number; name: string; status: string; output: string | null }[];
};

export default function RunsPage() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const data = await getRuns();
    setRuns(data);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleStop = async (id: number) => {
    await stopRun(id);
    load();
  };

  if (loading) return <main className="p-6"><p className="opacity-60">Caricamento...</p></main>;

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Runs</h1>
      <p className="mt-2 text-sm opacity-70">Ogni lavoro con passi, motore, crediti e risultato.</p>

      {runs.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-white/10 p-8 text-center">
          <p className="text-sm opacity-60">Nessun run ancora. Vai all'Hub per iniziare.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {runs.map((run) => (
            <div key={run.id} className="glass rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-medium">Run #{run.id}</span>
                  <span className="ml-2 text-sm text-purple-400">{run.engine}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm">
                    {run.status === "running" ? (
                      <span className="text-orange-400">In corso</span>
                    ) : run.status === "completed" ? (
                      <span className="opacity-60">Completato</span>
                    ) : run.status === "stopped" ? (
                      <span className="text-orange-400">Fermato</span>
                    ) : (
                      <span className="text-red-400">Fallito</span>
                    )}
                  </span>
                  {run.status === "running" && (
                    <button
                      onClick={() => handleStop(run.id)}
                      className="rounded-lg bg-orange-600 px-3 py-1 text-xs font-medium hover:bg-orange-500"
                    >
                      Ferma
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2 text-xs opacity-60">
                Crediti: {run.credits} · Iniziato: {new Date(run.startedAt * 1000).toLocaleString()}
              </div>

              {run.steps.length > 0 && (
                <div className="mt-3 space-y-1">
                  {run.steps.map((step) => (
                    <div key={step.id} className="flex items-center gap-2 text-xs">
                      <span className={step.status === "completed" ? "text-white/60" : step.status === "running" ? "text-orange-400" : "opacity-40"}>
                        {step.step}. {step.name}
                      </span>
                      {step.output && <span className="opacity-50 truncate max-w-xs">{step.output}</span>}
                    </div>
                  ))}
                </div>
              )}

              {run.result && (
                <div className="mt-3 rounded-lg bg-white/5 p-3 text-sm whitespace-pre-wrap">
                  {run.result}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
