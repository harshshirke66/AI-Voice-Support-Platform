import { NextRequest, NextResponse } from "next/server";
import { verifyManagerAccess } from "@/lib/auth/manager-auth";
import { updateHandoffStatus } from "@/lib/services/handoff-service";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authError = verifyManagerAccess(req);
  if (authError) return authError;

  try {
    const { id } = await context.params;
    const body: unknown = await req.json();
    const result = await updateHandoffStatus(id, body);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ handoff: result.handoff });
  } catch (error) {
    console.error("PATCH /api/handoffs/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update handoff status." },
      { status: 500 }
    );
  }
}
