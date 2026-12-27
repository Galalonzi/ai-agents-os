export interface EngineAdapter {
  id: string;
  name: string;
  stream(prompt: string, systemPrompt?: string): AsyncGenerator<string, void, unknown>;
  testKey(key: string): Promise<boolean>;
}

// Sandbox adapter: streams a fake response. Real adapters call the actual API.
export function createSandboxAdapter(id: string, name: string): EngineAdapter {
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

export const adapters: Record<string, EngineAdapter> = {
  grok: createSandboxAdapter("grok", "Grok Bot"),
  claude: createSandboxAdapter("claude", "Claude"),
  gemini: createSandboxAdapter("gemini", "Gemini"),
  codex: createSandboxAdapter("codex", "Codex"),
};

export function getAdapter(id: string): EngineAdapter | null {
  return adapters[id] ?? null;
}
