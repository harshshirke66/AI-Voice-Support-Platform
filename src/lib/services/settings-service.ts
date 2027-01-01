import { type AgentSettings, type PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DEFAULT_AGENT_SETTINGS } from "@/lib/constants/seed-orders";
import { sanitizeCustomInstructions } from "@/lib/policies/aura-policies";
import { agentSettingsUpdateSchema } from "@/lib/validation/schemas";

export async function getAgentSettings(
  db: PrismaClient = prisma
): Promise<AgentSettings> {
  const existing = await db.agentSettings.findUnique({
    where: { id: "default" },
  });

  if (existing) {
    return existing;
  }

  return db.agentSettings.create({
    data: DEFAULT_AGENT_SETTINGS,
  });
}

export async function updateAgentSettings(
  rawInput: unknown,
  db: PrismaClient = prisma
) {
  const parsed = agentSettingsUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid voice settings payload.",
    };
  }

  const { sanitizedText, blockedPatternsFound } = sanitizeCustomInstructions(
    parsed.data.customInstructions
  );

  const updated = await db.agentSettings.upsert({
    where: { id: "default" },
    update: {
      speed: parsed.data.speed,
      tone: parsed.data.tone,
      voiceId: parsed.data.voiceId,
      language: parsed.data.language,
      replyLength: parsed.data.replyLength,
      customInstructions: sanitizedText,
    },
    create: {
      id: "default",
      speed: parsed.data.speed,
      tone: parsed.data.tone,
      voiceId: parsed.data.voiceId,
      language: parsed.data.language,
      replyLength: parsed.data.replyLength,
      customInstructions: sanitizedText,
    },
  });

  return {
    success: true as const,
    settings: updated,
    blockedPatternsFound,
  };
}

export async function resetAgentSettings(
  db: PrismaClient = prisma
): Promise<AgentSettings> {
  return db.agentSettings.upsert({
    where: { id: "default" },
    update: {
      speed: DEFAULT_AGENT_SETTINGS.speed,
      tone: DEFAULT_AGENT_SETTINGS.tone,
      voiceId: DEFAULT_AGENT_SETTINGS.voiceId,
      language: DEFAULT_AGENT_SETTINGS.language,
      replyLength: DEFAULT_AGENT_SETTINGS.replyLength,
      customInstructions: DEFAULT_AGENT_SETTINGS.customInstructions,
    },
    create: DEFAULT_AGENT_SETTINGS,
  });
}
