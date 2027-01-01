import { NextRequest, NextResponse } from "next/server";
import { verifyManagerAccess } from "@/lib/auth/manager-auth";
import {
  getAgentSettings,
  resetAgentSettings,
  updateAgentSettings,
} from "@/lib/services/settings-service";

export async function GET() {
  try {
    const settings = await getAgentSettings();
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json(
      { error: "Failed to load voice control settings." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const authError = verifyManagerAccess(req);
  if (authError) return authError;

  try {
    const body: unknown = await req.json();
    const result = await updateAgentSettings(body);
    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({
      settings: result.settings,
      blockedPatternsFound: result.blockedPatternsFound,
    });
  } catch (error) {
    console.error("PATCH /api/settings error:", error);
    return NextResponse.json(
      { error: "Failed to update voice control settings." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const authError = verifyManagerAccess(req);
  if (authError) return authError;

  try {
    const settings = await resetAgentSettings();
    return NextResponse.json({
      message: "Voice settings reset to defaults.",
      settings,
    });
  } catch (error) {
    console.error("DELETE /api/settings error:", error);
    return NextResponse.json(
      { error: "Failed to reset voice control settings." },
      { status: 500 }
    );
  }
}
