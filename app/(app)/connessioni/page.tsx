"use client";

import { useEffect, useState } from "react";
import { getConnections, saveConnection, removeConnection } from "@/app/actions/connections-actions";
import { ENGINES } from "@/lib/engines";

type Connection = { engine: string; lastFour: string; updatedAt: number };

export default function ConnessioniPage() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const data = await getConnections();
    setConnections(data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (engineId: string) => {
    setSaving(true);
    const result = await saveConnection(engineId, keyInput);
    if (result.ok) {
      setMessage("Connesso. Ultimi 4: " + result.lastFour);
      setKeyInput("");
      setEditing(null);
      load();
    } else {
      setMessage(result.error || "Errore.");
    }
    setSaving(false);
  };

  const handleRemove = async (engineId: string) => {
    await removeConnection(engineId);
    load();
  };

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Connessioni</h1>
      <p className="mt-2 text-sm opacity-70">
        Incolla la chiave una volta. Vedi solo gli ultimi 4 caratteri. Le chiavi non lasciano mai il server.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {ENGINES.map((engine) => {
          const conn = connections.find((c) => c.engine === engine.id);
          return (
            <div key={engine.id} className="glass rounded-xl p-4">
              <div className="flex items-center gap-3">
                <img src={engine.logo} alt={engine.name} className="h-8 w-8" />
                <div>
                  <h3 className="font-medium">{engine.name}</h3>
                  <p className="text-xs opacity-60">{engine.bestFor}</p>
                </div>
              </div>

              {conn ? (
                <div className="mt-4">
                  <p className="text-sm">
                    <span className="opacity-60">Chiave:</span> ••••{conn.lastFour}
                  </p>
                  <p className="mt-1 text-xs opacity-50">
                    Ultimo aggiornamento: {new Date(conn.updatedAt * 1000).toLocaleString()}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => setEditing(engine.id)}
                      className="text-xs text-purple-400 hover:underline"
                    >
                      Aggiorna
                    </button>
                    <button
                      onClick={() => handleRemove(engine.id)}
                      className="text-xs text-red-400 hover:underline"
                    >
                      Rimuovi
                    </button>
                  </div>
                </div>
              ) : (
                <p className="mt-4 text-sm opacity-60">Non connesso</p>
              )}

              {editing === engine.id && (
                <div className="mt-4 space-y-2">
                  <input
                    type="password"
                    placeholder="Incolla la chiave qui"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSave(engine.id)}
                      disabled={saving}
                      className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium hover:bg-purple-500 disabled:opacity-50"
                    >
                      {saving ? "Salvo..." : "Salva"}
                    </button>
                    <button
                      onClick={() => {
                        setEditing(null);
                        setKeyInput("");
                      }}
                      className="text-xs opacity-60 hover:opacity-100"
                    >
                      Annulla
                    </button>
                  </div>
                </div>
              )}

              {conn && !editing && (
                <button
                  onClick={() => setEditing(engine.id)}
                  className="mt-4 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium hover:bg-purple-500"
                >
                  Collega
                </button>
              )}
            </div>
          );
        })}
      </div>

      {message && <p className="mt-4 text-sm text-orange-400">{message}</p>}
    </main>
  );
}
