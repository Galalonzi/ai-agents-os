"use client";

import { useEffect, useState } from "react";
import { getMissionControl } from "@/app/actions/runs-actions";

type MC = {
  enginesPlugged: number;
  enginesTotal: number;
  agentsAtWork: number;
  agentsTotal: number;
  approvalsWaiting: number;
  runsToday: number;
  alerts: number;
};

export default function MissionControlPage() {
  const [mc, setMc] = useState<MC | null>(null);

  useEffect(() => {
    getMissionControl().then(setMc);
  }, []);

  if (!mc) return <main className="p-6"><p className="opacity-60">Caricamento...</p></main>;

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Mission Control</h1>
      <p className="mt-2 text-sm opacity-70">Uno sguardo: motori, agenti, approvazioni, avvisi.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="glass rounded-xl p-4 text-center">
          <p className="text-2xl font-bold tabular-nums">{mc.enginesPlugged}/{mc.enginesTotal}</p>
          <p className="text-xs opacity-60">Motori collegati</p>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <p className="text-2xl font-bold tabular-nums">{mc.agentsAtWork}/{mc.agentsTotal}</p>
          <p className="text-xs opacity-60">Agenti al lavoro</p>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <p className="text-2xl font-bold tabular-nums">{mc.approvalsWaiting}</p>
          <p className="text-xs opacity-60">Approvazioni in attesa</p>
        </div>
        <div className="glass rounded-xl p-4 text-center">
          <p className="text-2xl font-bold tabular-nums">{mc.runsToday}</p>
          <p className="text-xs opacity-60">Run oggi</p>
        </div>
      </div>

      {mc.alerts > 0 && (
        <div className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4">
          <p className="text-sm text-red-400">
            {mc.alerts} run falliti di recente. Controlla la pagina Runs.
          </p>
        </div>
      )}
    </main>
  );
}
