import "server-only";
import { createCipheriv, createDecipheriv, randomBytes, createHash } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

function getMasterKey(): Buffer {
  const secret = process.env.VAULT_MASTER_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("VAULT_MASTER_KEY mancante in produzione.");
    }
    // Fallback solo per sviluppo locale; non usare in produzione.
    const devSecret = "dev-master-key-change-in-production";
    return createHash("sha256").update(devSecret).digest();
  }
  // Derive a 32-byte key from the secret using SHA-256
  return createHash("sha256").update(secret).digest();
}

export function seal(plaintext: string): string {
  const key = getMasterKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  // Format: iv:authTag:ciphertext (all base64)
  return `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function unseal(sealed: string): string {
  const key = getMasterKey();
  const parts = sealed.split(":");
  if (parts.length !== 3) throw new Error("Invalid sealed format");
  const iv = Buffer.from(parts[0], "base64");
  const authTag = Buffer.from(parts[1], "base64");
  const ciphertext = Buffer.from(parts[2], "base64");
  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  return decipher.update(ciphertext) + decipher.final("utf8");
}

export function lastFour(value: string): string {
  return value.slice(-4);
}
