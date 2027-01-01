import { z } from "zod";
import {
  AgentTone,
  CallIntent,
  CallStatus,
  HandoffStatus,
  LanguageCode,
  MessageRole,
  ResolutionStatus,
  Sentiment,
} from "@prisma/client";

export const orderIdSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^ORD-\d{3,}$/, "Order ID must follow the format ORD-XXX (e.g., ORD-101)");

export const lastFourDigitsSchema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, "Last four phone digits must be exactly 4 numeric digits");

export const getOrderDetailsInputSchema = z.object({
  orderId: orderIdSchema,
  lastFourDigits: lastFourDigitsSchema,
});

export const cancelOrderInputSchema = z.object({
  orderId: orderIdSchema,
  lastFourDigits: lastFourDigitsSchema,
  confirmed: z.boolean({
    message: "Explicit customer confirmation is required before cancelling an order.",
  }),
});

export const transferToHumanInputSchema = z.object({
  reason: z.string().trim().min(3, "Handoff reason is required").max(300),
  summary: z.string().trim().min(5, "Conversation summary is required").max(2000),
  customerName: z.string().trim().max(120).optional(),
  orderId: z.string().trim().max(40).optional(),
  isVerified: z.boolean().optional().default(false),
  callId: z.string().trim().optional(),
});

export const agentSettingsUpdateSchema = z.object({
  speed: z.number().min(0.7).max(1.3),
  tone: z.nativeEnum(AgentTone),
  voiceId: z.string().trim().min(1).max(64),
  language: z.nativeEnum(LanguageCode),
  replyLength: z.enum(["SHORT", "DETAILED"]),
  customInstructions: z.string().max(1000).default(""),
});

export const handoffStatusUpdateSchema = z.object({
  status: z.nativeEnum(HandoffStatus),
});

export const createCallSchema = z.object({
  vapiCallId: z.string().trim().optional(),
  language: z.nativeEnum(LanguageCode).optional().default(LanguageCode.AUTO),
  voiceSettingsSnapshot: z.record(z.string(), z.unknown()).optional(),
});

export const updateCallSchema = z.object({
  vapiCallId: z.string().trim().optional(),
  status: z.nativeEnum(CallStatus).optional(),
  intent: z.nativeEnum(CallIntent).optional(),
  resolutionStatus: z.nativeEnum(ResolutionStatus).optional(),
  detectedLanguage: z.string().trim().max(40).optional(),
  sentiment: z.nativeEnum(Sentiment).optional(),
  isVerified: z.boolean().optional(),
  orderCode: z.string().trim().max(40).optional(),
  toolsUsed: z.array(z.string()).optional(),
  handoffTriggered: z.boolean().optional(),
  summary: z.string().max(3000).optional(),
  avgLatencyMs: z.number().int().nonnegative().optional(),
  durationSeconds: z.number().int().nonnegative().optional(),
  endedAt: z.string().datetime().optional(),
});

export const appendTranscriptSchema = z.object({
  role: z.nativeEnum(MessageRole),
  content: z.string().trim().min(1).max(5000),
  latencyMs: z.number().int().nonnegative().optional(),
  timestamp: z.string().datetime().optional(),
});
