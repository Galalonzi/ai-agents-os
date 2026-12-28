import { describe, it, expect, vi } from "vitest";

const member = { id: 1, email: "a@b.com" };

vi.mock("@/lib/auth", () => ({
  getCurrentMember: vi.fn(),
}));

vi.mock("@/app/actions/thumbnail-actions", () => ({
  getThumbnails: vi.fn(),
  createThumbnail: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: () => Promise.resolve({ get: () => undefined }),
}));

vi.mock("next/server", () => {
  class NextResponse extends Response {
    constructor(body: any, init: ResponseInit = {}) {
      super(body, init);
    }
    static json(body: any, init?: { status?: number }) {
      return new Response(JSON.stringify(body), {
        status: init?.status ?? 200,
        headers: { "content-type": "application/json" },
      });
    }
  }
  return { NextResponse };
});

import { GET, POST } from "@/app/api/thumbnails/route";

const mockedGetCurrentMember = vi.mocked(getCurrentMember);
const mockedGetThumbnails = vi.mocked(getThumbnails);
const mockedCreateThumbnail = vi.mocked(createThumbnail);

function jsonRequest(body: any) {
  return new Request("http://localhost/api/thumbnails", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("GET /api/thumbnails", () => {
  beforeEach(() => {
    mockedGetCurrentMember.mockReset();
    mockedGetThumbnails.mockReset();
  });

  it("returns 401 when not authenticated", async () => {
    mockedGetCurrentMember.mockResolvedValue(null);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns thumbnails when authenticated", async () => {
    mockedGetCurrentMember.mockResolvedValue(member);
    mockedGetThumbnails.mockResolvedValue([
      { id: 1, title: "t", outputUrl: "u", credits: 10, status: "pending", createdAt: 1 },
    ]);
    const res = await GET();
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(Array.isArray(data)).toBe(true);
    expect(data[0].title).toBe("t");
  });
});

describe("POST /api/thumbnails", () => {
  beforeEach(() => {
    mockedGetCurrentMember.mockReset();
    mockedCreateThumbnail.mockReset();
  });

  it("returns 401 when not authenticated", async () => {
    mockedGetCurrentMember.mockResolvedValue(null);
    const res = await POST(jsonRequest({ title: "x" }));
    expect(res.status).toBe(401);
  });

  it("returns 400 for empty title", async () => {
    mockedGetCurrentMember.mockResolvedValue(member);
    const res = await POST(jsonRequest({ title: "   " }));
    expect(res.status).toBe(400);
  });

  it("creates thumbnail when authenticated", async () => {
    mockedGetCurrentMember.mockResolvedValue(member);
    mockedCreateThumbnail.mockResolvedValue({ ok: true, id: 7 });
    const res = await POST(jsonRequest({ title: "Nuova" }));
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.id).toBe(7);
  });
});
