import { describe, it, expect, beforeEach, vi } from "vitest";
import { GET, POST } from "@/app/api/thumbnails/route";
import { getCurrentMember } from "./auth";
import { getThumbnails, createThumbnail } from "../app/actions/thumbnail-actions";

vi.mock("./auth", () => ({
  getCurrentMember: vi.fn(),
}));

vi.mock("../app/actions/thumbnail-actions", () => ({
  getThumbnails: vi.fn(),
  createThumbnail: vi.fn(),
}));

const mockedGetCurrentMember = vi.mocked(getCurrentMember);
const mockedGetThumbnails = vi.mocked(getThumbnails);
const mockedCreateThumbnail = vi.mocked(createThumbnail);

const member = { id: 1, email: "a@b.com", status: "active", role: "member", accessEndsAt: Date.now() + 86400000, misses: 0 };

function jsonRequest(body: any) {
  return new Request("http://localhost/api/thumbnails", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("GET /api/thumbnails", () => {
  beforeEach(() => {
    vi.resetAllMocks();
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
    vi.resetAllMocks();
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
