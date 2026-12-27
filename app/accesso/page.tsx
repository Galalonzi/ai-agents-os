"use client";

import { useActionState } from "react";
import { useState } from "react";
import { requestCode, confirmCode, type AuthState } from "@/app/actions/auth-actions";

const initial: AuthState = {};

export default function AccessoPage() {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [requestState, requestAction, requestPending] = useActionState(requestCode, initial);
  const [confirmState, confirmAction, confirmPending] = useActionState(confirmCode, initial);

  const sentTo = requestState.sentTo;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="glass w-full max-w-sm rounded-2xl p-8">
        <h1 className="text-xl font-semibold">Accedi</h1>
        <p className="mt-2 text-sm opacity-70">
          Inserisci l'email del tuo abbonamento Skool. Ti mandiamo un codice a 6 cifre.
        </p>

        {step === "email" && (
          <form action={requestAction} className="mt-6 space-y-4">
            <input type="hidden" name="email" value={email} />
            <input
              type="email"
              required
              placeholder="nome@example.test"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-purple-400"
            />
            <button
              type="submit"
              disabled={requestPending}
              className="w-full rounded-lg bg-purple-600 px-3 py-2 text-sm font-medium hover:bg-purple-500 disabled:opacity-50"
            >
              {requestPending ? "Invio in corso..." : "Inviami il codice"}
            </button>
            {requestState.error && (
              <p className="text-sm text-red-400">{requestState.error}</p>
            )}
            {sentTo && (
              <p className="text-sm">
                Codice inviato. Controlla la tua email (outbox locale in <code>.outbox/</code>).
                <button
                  type="button"
                  className="ml-1 underline"
                  onClick={() => setStep("code")}
                >
                  Inserisci il codice
                </button>
              </p>
            )}
          </form>
        )}

        {step === "code" && (
          <form action={confirmAction} className="mt-6 space-y-4">
            <input type="hidden" name="email" value={sentTo ?? email} />
            <input
              name="code"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              placeholder="000000"
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-center text-lg tracking-[0.4em] outline-none focus:border-purple-400"
            />
            <button
              type="submit"
              disabled={confirmPending}
              className="w-full rounded-lg bg-purple-600 px-3 py-2 text-sm font-medium hover:bg-purple-500 disabled:opacity-50"
            >
              {confirmPending ? "Verifica..." : "Entra"}
            </button>
            {confirmState.error && (
              <p className="text-sm text-red-400">{confirmState.error}</p>
            )}
            <p className="text-sm opacity-70">
              <button type="button" className="underline" onClick={() => setStep("email")}>
                Cambia email
              </button>
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
