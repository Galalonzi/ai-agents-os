"use client";

import { useEffect, useState } from "react";
import { getAgents, updateAgentStatus } from "@/app/actions/agents-actions";
import type { AgentRow } from "@/app/actions/agents-actions";

const ENGINE_DISTRICTS = [
  { id: "grok", name: "Grok District", color: "border-blue-500" },
  { id: "claude", name: "Claude District", color: "border-purple-500" },
  { id: "gemini", name: "Gemini District", color: "border-yellow-500" },
  { id: "codex", name: "Codex District", color: "border-green-500" },
];

export default function BotCityPage() {
  const [agents, setAgents] = useState<AgentRow[]>([]);

  const load = async () => {
    const data = await getAgents();
    setAgents(data);
  };

  useEffect(() => {
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, []);

  const toggleStatus = async (id: number, current: string) => {
    const newStatus = current === "working" ? "idle" : "working";
    await updateAgentStatus(id, newStatus);
    load();
  };

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Bot City</h1>
      <p className="mt-2 text-sm opacity-70">Mappa viva: ogni agente cammina per stato reale.</p>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        {ENGINE_DISTRICTS.map((district) => {
          const districtAgents = agents.filter((a) => a.engine === district.id);
          return (
            <div key={district.id} className={`rounded-xl border-2 ${district.color} p-4`}>
              <h2 className="text-lg font-medium mb-4">{district.name}</h2>
              <div className="space-y-3">
                {districtAgents.length === 0 ? (
                  <p className="text-sm opacity-50">Nessun agente in questo distretto.</p>
                ) : (
                  districtAgents.map((agent) => (
                    <div key={agent.id} className="glass rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">{agent.name}</p>
                          <p className="text-xs opacity-60">{agent.job}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              agent.status === "working" ? "bg-orange-400" : agent.status === "idle" ? "bg-gray-400" : "bg-red-400"
                            }`}
                          />
                          <span className="text-xs opacity-60">{agent.status}</span>
                        </div>
                      </div>

                      {agent.status === "working" && (
                        <div className="mt-2">
                          <p className="text-xs opacity-70">Sta lavorando...</p>
                          <div className="mt-2 flex gap-2">
                            <button
                              onClick={() => toggleStatus(agent.id, agent.status)}
                              className="rounded-lg bg-green-600 px-2 py-1 text-xs font-medium hover:bg-green-500"
                            >
                              Approva
                            </button>
                            <button
                              onClick={() => toggleStatus(agent.id, agent.status)}
                              className="rounded-lg bg-red-600 px-2 py-1 text-xs font-medium hover:bg-red-500"
                            >
                              Rifiuta
                            </button>
                          </div>
                        </div>
                      )}
                      {agent.status === "idle" && (
                        <button
                          onClick={() => toggleStatus(agent.id, agent.status)}
                          className="mt-2 rounded-lg bg-purple-600 px-2 py-1 text-xs font-medium hover:bg-purple-500"
                        >
                          Avvia
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
