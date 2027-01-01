import { NextRequest, NextResponse } from "next/server";
import { createHandoff, listHandoffs } from "@/lib/services/handoff-service";

export async function GET() {
  try {
    const handoffs = await listHandoffs();
    return NextResponse.json({ handoffs });
  } catch (error) {
    console.error("GET /api/handoffs error:", error);
    return NextResponse.json(
      { error: "Failed to load handoffs." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body: unknown = await req.json();
    const result = await createHandoff(body);
    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }
    return NextResponse.json({ handoff: result.handoff }, { status: 201 });
  } catch (error) {
    console.error("POST /api/handoffs error:", error);
    return NextResponse.json(
      { error: "Failed to create handoff." },
      { status: 500 }
    );
  }
}
