"use client";

import { useEffect, useState } from "react";
import { getSubscriptions } from "@/app/actions/subscription-actions";

export default function AbbonamentiPage() {
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    getSubscriptions().then(setItems);
  }, []);

  const total = items.reduce((s, i) => s + i.amount, 0);

  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Abbonamenti</h1>
      <p className="mt-2 text-sm opacity-70">I tuoi abbonamenti attivi. Tetto di spesa monitorato.</p>
      <div className="mt-4 rounded-lg border border-white/10 bg-white/5 p-4">
        <p className="text-sm">Spesa totale mensile: <span className="font-semibold">{total} crediti</span></p>
      </div>
      <div className="mt-6 space-y-3">
        {items.map((item) => (
          <div key={item.id} className="glass rounded-xl p-4 flex items-center justify-between">
            <div>
              <h3 className="font-medium text-sm">{item.service}</h3>
              <p className="text-xs opacity-60">Stato: {item.status}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold">{item.amount} crediti</p>
              <p className="text-xs opacity-50">fino al {new Date(item.endDate * 1000).toLocaleDateString("it-IT")}</p>
            </div>
          </div>
        ))}
      </div>
      {items.length === 0 && <p className="mt-8 text-center text-sm opacity-60">Nessun abbonamento.</p>}
    </main>
  );
}
