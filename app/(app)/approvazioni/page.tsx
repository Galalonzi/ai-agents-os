"use client";

import { useEffect, useState } from "react";
import { getApprovals, approveAction, rejectApproval, getConfirmCode } from "@/app/actions/approvals-actions";
import type { ApprovalRow } from "@/app/actions/approvals-actions";

export default function ApprovazioniPage() {
  const [approvals, setApprovals] = useState<ApprovalRow[]>([]);
  const [confirmCodes, setConfirmCodes] = useState<Record<number, string>>({});
  const [inputCode, setInputCode] = useState<Record<number, string>>({});
  const [message, setMessage] = useState("");

  const load = async () => {
    const data = await getApprovals();
    setApprovals(data);
    const codes: Record<number, string> = {};
    for (const a of data) {
      const code = await getConfirmCode(a.id);
      if (code) codes[a.id] = code;
    }
    setConfirmCodes(codes);
  };

  useEffect(() => {
    load();
  }, []);

  const handleApprove = async (id: number) => {
    const result = await approveAction(id, inputCode[id] || "");
    if (result.ok) {
      setMessage("Approvato.");
      load();
    } else {
      setMessage(result.error || "Errore.");
    }
  };

  const handleReject = async (id: number) => {
    const result = await rejectApproval(id);
    if (result.ok) {
      setMessage("Rifiutato.");
      load();
    } else {
      setMessage(result.error || "Errore.");
    }
  };

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Approvazioni</h1>
      <p className="mt-2 text-sm opacity-70">
        Nulla invia, pubblica o spende senza bozza esatta e sì. Il codice di conferma scade.
      </p>

      {message && <p className="mt-4 text-sm text-orange-400">{message}</p>}

      {approvals.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-white/10 p-8 text-center">
          <p className="text-sm opacity-60">Nessuna approvazione in attesa.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {approvals.map((a) => (
            <div key={a.id} className="glass rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">{a.type}</span>
                <span className="text-xs opacity-50">
                  Scade: {new Date(a.expiresAt * 1000).toLocaleString()}
                </span>
              </div>

              <div className="mt-3 rounded-lg bg-white/5 p-3 text-sm whitespace-pre-wrap">
                {a.draft}
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-xs opacity-60">
                  Codice di conferma: <span className="font-mono text-purple-400">{confirmCodes[a.id] || "..."}</span>
                </p>
                <input
                  placeholder="Inserisci il codice di conferma"
                  value={inputCode[a.id] || ""}
                  onChange={(e) => setInputCode({ ...inputCode, [a.id]: e.target.value })}
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
                />
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApprove(a.id)}
                    className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium hover:bg-green-500"
                  >
                    Approva
                  </button>
                  <button
                    onClick={() => handleReject(a.id)}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium hover:bg-red-500"
                  >
                    Rifiuta
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
