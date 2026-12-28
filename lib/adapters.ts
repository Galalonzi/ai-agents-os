import "server-only";

export interface SandboxAdapter {
  id: string;
  name: string;
  stream(prompt: string, systemPrompt?: string): AsyncGenerator<string, void, unknown>;
  testKey(key: string): Promise<boolean>;
}

// Local stand-in adapters: no real external API, streams simulated responses with 80ms delay per word.
export function createSandboxAdapter(id: string, name: string): SandboxAdapter {
  return {
    id,
    name,
    async *stream(prompt: string, _systemPrompt?: string) {
      const words = `Risposta fittizia da ${name}. ${prompt.slice(0, 60)}...`.split(" ");
      for (const word of words) {
        await new Promise((r) => setTimeout(r, 80));
        yield word + " ";
      }
    },
    async testKey(_key: string) {
      return true;
    },
  };
}

export const adapters: Record<string, SandboxAdapter> = {
  grok: createSandboxAdapter("grok", "Grok Bot"),
  claude: createSandboxAdapter("claude", "Claude"),
  gemini: createSandboxAdapter("gemini", "Gemini"),
  codex: createSandboxAdapter("codex", "Codex"),
};

export function getAdapter(id: string): SandboxAdapter | null {
  return adapters[id] ?? null;
}

export interface ThumbnailGenerator {
  generate(title: string): Promise<{ url: string }>;
}

export const thumbnailGenerator: ThumbnailGenerator = {
  async generate(title: string) {
    // STAND-IN: Local placeholder, never hits a real image API.
    return { url: "https://example.com/thumb-placeholder.png" };
  },
};

export interface BrainSync {
  syncMarkdown(markdown: string): Promise<{ ok: boolean; error?: string }>;
}

export const brainSync: BrainSync = {
  async syncMarkdown(markdown: string) {
    // STAND-IN: Local processing only; no external GitHub or webhooks.
    // In future, could expose a post action to upload to GitHub or a CMS.
    return { ok: true };
  },
};