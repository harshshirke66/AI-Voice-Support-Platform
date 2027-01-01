import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getVoiceOption } from "@/lib/constants/voices";

const previewSchema = z.object({
  voiceId: z.string().min(1),
  speed: z.number().min(0.7).max(1.3).default(1.0),
});

export async function POST(req: NextRequest) {
  try {
    const body: unknown = await req.json();
    const parsed = previewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid voice preview request." },
        { status: 400 }
      );
    }

    const voice = getVoiceOption(parsed.data.voiceId);
    return NextResponse.json({
      mode: "browser-tts",
      text: voice.previewText,
      speed: parsed.data.speed,
      gender: voice.gender,
      pitch: voice.pitch,
      voiceLabel: voice.label,
    });
  } catch (error) {
    console.error("POST /api/voice/preview error:", error);
    return NextResponse.json(
      { error: "Failed to generate voice preview." },
      { status: 500 }
    );
  }
}
