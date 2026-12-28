import { NextRequest, NextResponse } from "next/server";
import { getCurrentMember } from "@/lib/auth";

const SKILLS = [
  { id: "research", name: "Ricerca", description: "Ricerca web e fonti" },
  { id: "write-email", name: "Scrittura email", description: "Bozze email personalizzate" },
  { id: "seo-audit", name: "SEO audit", description: "Analisi SEO di una pagina" },
  { id: "code-review", name: "Code review", description: "Revisione codice" },
  { id: "thumbnail-gen", name: "Thumbnail gen", description: "Generazione miniature" },
];

export async function GET(request: NextRequest) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Non autenticato." }, { status: 401 });
  }

  return NextResponse.json({ skills: SKILLS }, { status: 200 });
}
