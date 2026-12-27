import "server-only";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Outbox locale: le email non partono davvero. Ogni email finisce come file
 * in .outbox/ cosi puoi leggerla nel browser o nel filesystem. Invio reale
 * solo con Resend e send lock tolto (milestone 15).
 */
export function sendEmail(options: { to: string; subject: string; body: string }): void {
  const dir = join(process.cwd(), ".outbox");
  mkdirSync(dir, { recursive: true });
  const filename = `${Date.now()}-${options.to.replace(/[^a-z0-9@.]/gi, "_")}.txt`;
  const content = [
    `A: ${options.to}`,
    `Oggetto: ${options.subject}`,
    "",
    options.body,
    "",
  ].join("\n");
  writeFileSync(join(dir, filename), content, "utf8");
}
