export interface EngineCatalogEntry {
  id: string;
  name: string;
  description: string;
  bestFor: string;
  logo: string; // path to logo in /public/engines/
  connectRecipe: string;
}

export const ENGINES: EngineCatalogEntry[] = [
  {
    id: "grok",
    name: "Grok Bot",
    description: "Risposte rapide, ricerca sul web in tempo reale, tono diretto.",
    bestFor: "Ricerca veloce, news, brainstorming",
    logo: "/engines/grok.svg",
    connectRecipe: "Incolla la tua API key di xAI (https://console.x.ai)",
  },
  {
    id: "claude",
    name: "Claude",
    description: "Ragionamento profondo, analisi lunga, scrittura di qualità.",
    bestFor: "Analisi complessa, scrittura, coding",
    logo: "/engines/claude.svg",
    connectRecipe: "Incolla la tua API key di Anthropic (https://console.anthropic.com)",
  },
  {
    id: "gemini",
    name: "Gemini",
    description: "Multimodale, ottimo per immagini e documenti.",
    bestFor: "Immagini, documenti, sintesi",
    logo: "/engines/gemini.svg",
    connectRecipe: "Incolla la tua API key di Google AI Studio (https://aistudio.google.com)",
  },
  {
    id: "codex",
    name: "Codex",
    description: "Specializzato in codice e refactoring.",
    bestFor: "Codice, refactoring, debug",
    logo: "/engines/codex.svg",
    connectRecipe: "Incolla la tua API key di OpenAI (https://platform.openai.com)",
  },
];
