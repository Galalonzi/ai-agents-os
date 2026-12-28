import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentMember } from "@/lib/auth";
import { getThumbnails, createThumbnail } from "@/app/actions/thumbnail-actions";

export async function GET() {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
  }
  const items = await getThumbnails();
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
  }

  const { title } = (await req.json()) as { title: string };
  if (!title?.trim()) {
    return NextResponse.json({ error: "Titolo obbligatorio." }, { status: 400 });
  }

  const res = await createThumbnail({ title });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, id: res.id }, { status: 200 });
}
