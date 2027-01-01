import { NextRequest, NextResponse } from "next/server";
import { getCallDetails, updateCallRecord } from "@/lib/services/call-service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const call = await getCallDetails(id);
    if (!call) {
      return NextResponse.json({ error: "Call not found." }, { status: 404 });
    }
    return NextResponse.json({ call });
  } catch (error) {
    console.error("GET /api/calls/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load call details." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body: unknown = await req.json();
    const res = await updateCallRecord(id, body);
    if (!res.success) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ call: res.call });
  } catch (error) {
    console.error("PATCH /api/calls/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update call record." },
      { status: 500 }
    );
  }
}
