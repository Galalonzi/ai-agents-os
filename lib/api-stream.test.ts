import { describe, it, expect, beforeEach, vi } from "vitest";
import { POST } from "@/app/api/stream/route";
import { getAdapter } from "./adapters";

vi.mock("./adapters", () => ({
  getAdapter: vi.fn(),
}));

const mockedGetAdapter = vi.mocked(getAdapter);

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
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("returns 400 when prompt or engine missing", async () => {
    mockedGetAdapter.mockReturnValue(null);
    const res = await POST(new Request("http://localhost/api/stream", {
      method: "POST",
      body: JSON.stringify({}),
    }));
    expect(res.status).toBe(400);
  });

  it("streams chunks from adapter and ends with [DONE]", async () => {
    mockedGetAdapter.mockReturnValue({
      id: "grok",
      name: "Grok Bot",
      stream: async function*(_prompt: string) {
        yield "a";
        yield "b";
      },
      testKey: async () => true,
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
    mockedGetAdapter.mockReturnValue(null);
    const res = await POST(new Request("http://localhost/api/stream", {
      method: "POST",
      body: JSON.stringify({ prompt: "x", engine: "nope" }),
    }));
    expect(res.status).toBe(404);
  });
});
