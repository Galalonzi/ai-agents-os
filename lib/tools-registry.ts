export interface ToolCatalogEntry {
  id: string;
  name: string;
  category: string;
  description: string;
  inputs: { name: string; type: string; required: boolean }[];
  bestEngine: string;
  services: string[];
  sendsSomething: boolean;
}

export const TOOLS: ToolCatalogEntry[] = [
  {
    id: "research",
    name: "Ricerca",
    category: "Ricerca",
    description: "Cerca informazioni sul web e sintetizza i risultati.",
    inputs: [{ name: "query", type: "string", required: true }],
    bestEngine: "grok",
    services: ["web"],
    sendsSomething: false,
  },
  {
    id: "write-email",
    name: "Scrivi email",
    category: "Comunicazione",
    description: "Bozza un'email professionale.",
    inputs: [
      { name: "to", type: "string", required: true },
      { name: "topic", type: "string", required: true },
    ],
    bestEngine: "claude",
    services: ["email"],
    sendsSomething: true,
  },
  {
    id: "seo-audit",
    name: "Audit SEO",
    category: "SEO",
    description: "Analizza un URL per problemi SEO.",
    inputs: [{ name: "url", type: "string", required: true }],
    bestEngine: "gemini",
    services: ["web"],
    sendsSomething: false,
  },
  {
    id: "code-review",
    name: "Code review",
    category: "Codice",
    description: "Rivede codice e suggerisce miglioramenti.",
    inputs: [{ name: "code", type: "string", required: true }],
    bestEngine: "codex",
    services: [],
    sendsSomething: false,
  },
  {
    id: "thumbnail-gen",
    name: "Thumbnail",
    category: "Immagini",
    description: "Genera una thumbnail 1280x720.",
    inputs: [{ name: "title", type: "string", required: true }],
    bestEngine: "gemini",
    services: ["image-api"],
    sendsSomething: false,
  },
];

export const TOOL_CATEGORIES = [...new Set(TOOLS.map((t) => t.category))];
