"use client";

import { useEffect, useState } from "react";
import { getBoardTasks, moveBoardTask, createBoardTask } from "@/app/actions/agents-actions";
import type { BoardTaskRow } from "@/app/actions/agents-actions";

const COLUMNS = [
  { id: "todo", name: "Da fare" },
  { id: "in_progress", name: "In corso" },
  { id: "done", name: "Fatto" },
];

export default function BoardPage() {
  const [tasks, setTasks] = useState<BoardTaskRow[]>([]);
  const [newTitle, setNewTitle] = useState("");

  const load = async () => {
    const data = await getBoardTasks();
    setTasks(data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    await createBoardTask({ title: newTitle });
    setNewTitle("");
    load();
  };

  const handleMove = async (id: number, column: string) => {
    await moveBoardTask(id, column);
    load();
  };

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Bacheca</h1>
      <p className="mt-2 text-sm opacity-70">Stessi task delle card di Bot City, in colonne, aggiornati live.</p>

      <div className="mt-4 flex gap-2">
        <input
          placeholder="Nuovo task..."
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
          className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
        />
        <button
          onClick={handleCreate}
          className="rounded-lg bg-purple-600 px-4 py-2 text-sm font-medium hover:bg-purple-500"
        >
          Aggiungi
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.column === col.id);
          return (
            <div key={col.id} className="rounded-xl border border-white/10 p-4">
              <h2 className="text-sm font-medium mb-3">
                {col.name} ({colTasks.length})
              </h2>
              <div className="space-y-2">
                {colTasks.length === 0 ? (
                  <p className="text-xs opacity-40">Nessun task.</p>
                ) : (
                  colTasks.map((task) => (
                    <div key={task.id} className="glass rounded-lg p-3">
                      <p className="text-sm">{task.title}</p>
                      <p className="text-xs opacity-50 mt-1">Priorità: {task.priority}</p>
                      <div className="mt-2 flex gap-1">
                        {COLUMNS.filter((c) => c.id !== col.id).map((target) => (
                          <button
                            key={target.id}
                            onClick={() => handleMove(task.id, target.id)}
                            className="rounded bg-white/10 px-2 py-0.5 text-xs hover:bg-white/20"
                          >
                            → {target.name}
                          </button>
                        ))}
                      </div>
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
