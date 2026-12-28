import { NextResponse } from "next/server";
import { getAdapter } from "@/lib/adapters";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { prompt, engine } = (await req.json()) as { prompt: string; engine: string };
  if (!prompt || !engine) {
    return NextResponse.json({ error: "prompt and engine required" }, { status: 400 });
  }

  const adapter = getAdapter(engine);
  if (!adapter) {
    return NextResponse.json({ error: "adapter not found" }, { status: 404 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of adapter.stream(prompt)) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: chunk })}\n\n`));
        }
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      } catch {
        controller.enqueue(encoder.encode("data: [ERROR]\n\n"));
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
