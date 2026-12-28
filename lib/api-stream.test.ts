import { describe, it, expect, vi } from "vitest";

const { getAdapter } = vi.hoisted(() => ({
  getAdapter: vi.fn(),
}));

vi.mock("@/lib/adapters", () => ({
  getAdapter,
}));

vi.mock("next/server", () => {
  class NextResponse extends Response {
    constructor(body: any, init: ResponseInit = {}) {
      super(body, init);
    }
  }
  return { NextResponse };
});

import { POST } from "@/app/api/stream/route";

async function streamToText(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  let out = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    out += new TextDecoder().decode(value, { stream: true });
  }
  return out;
}

describe("POST /api/stream", () => {
  it("returns 400 when prompt or engine missing", async () => {
    getAdapter.mockResolvedValue(undefined);
    const res = await POST(new Request("http://localhost/api/stream", {
      method: "POST",
      body: JSON.stringify({}),
    }));
    expect(res.status).toBe(400);
  });

  it("streams chunks from adapter and ends with [DONE]", async () => {
    getAdapter.mockReturnValue({
      stream: async function* (_prompt: string) {
        yield "a";
        yield "b";
      },
    });
    const res = await POST(new Request("http://localhost/api/stream", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt: "x", engine: "grok" }),
    }));
    const text = await streamToText(res);
    expect(text).toContain("data:");
    expect(text).toContain("[DONE]");
  });

  it("returns 404 when adapter not found", async () => {
    getAdapter.mockReturnValue(null);
    const res = await POST(new Request("http://localhost/api/stream", {
      method: "POST",
      body: JSON.stringify({ prompt: "x", engine: "nope" }),
    }));
    expect(res.status).toBe(404);
  });
});
