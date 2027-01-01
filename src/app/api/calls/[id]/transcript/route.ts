import { NextRequest, NextResponse } from "next/server";
import { appendTranscriptMessage } from "@/lib/services/call-service";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body: unknown = await req.json();
    const res = await appendTranscriptMessage(id, body);
    if (!res.success) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ message: res.message }, { status: 201 });
  } catch (error) {
    console.error("POST /api/calls/[id]/transcript error:", error);
    return NextResponse.json(
      { error: "Failed to append transcript message." },
      { status: 500 }
    );
  }
}
