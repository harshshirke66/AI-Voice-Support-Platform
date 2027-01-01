import {
  CallIntent,
  CallStatus,
  LanguageCode,
  ResolutionStatus,
  Sentiment,
  type Prisma,
  type PrismaClient,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  appendTranscriptSchema,
  createCallSchema,
  updateCallSchema,
} from "@/lib/validation/schemas";

export async function createCallRecord(
  rawInput: unknown,
  db: PrismaClient = prisma
) {
  const parsed = createCallSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid call payload.",
    };
  }

  const call = await db.call.create({
    data: {
      vapiCallId: parsed.data.vapiCallId ?? null,
      language: parsed.data.language,
      voiceSettingsSnapshot: (parsed.data.voiceSettingsSnapshot ?? {}) as Prisma.InputJsonValue,
      status: CallStatus.ACTIVE,
    },
  });

  return { success: true as const, call };
}

export async function appendTranscriptMessage(
  callId: string,
  rawInput: unknown,
  db: PrismaClient = prisma
) {
  const parsed = appendTranscriptSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid transcript message.",
    };
  }

  const message = await db.transcriptMessage.create({
    data: {
      callId,
      role: parsed.data.role,
      content: parsed.data.content,
      latencyMs: parsed.data.latencyMs ?? null,
      timestamp: parsed.data.timestamp ? new Date(parsed.data.timestamp) : new Date(),
    },
  });

  return { success: true as const, message };
}

export async function updateCallRecord(
  callId: string,
  rawInput: unknown,
  db: PrismaClient = prisma
) {
  const parsed = updateCallSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid call update payload.",
    };
  }

  const data: Prisma.CallUpdateInput = {};
  const input = parsed.data;

  if (input.vapiCallId !== undefined) data.vapiCallId = input.vapiCallId;
  if (input.status !== undefined) data.status = input.status;
  if (input.intent !== undefined) data.intent = input.intent;
  if (input.resolutionStatus !== undefined)
    data.resolutionStatus = input.resolutionStatus;
  if (input.detectedLanguage !== undefined)
    data.detectedLanguage = input.detectedLanguage;
  if (input.sentiment !== undefined) data.sentiment = input.sentiment;
  if (input.isVerified !== undefined) data.isVerified = input.isVerified;
  if (input.orderCode !== undefined) data.orderCode = input.orderCode;
  if (input.toolsUsed !== undefined) data.toolsUsed = input.toolsUsed;
  if (input.handoffTriggered !== undefined)
    data.handoffTriggered = input.handoffTriggered;
  if (input.summary !== undefined) data.summary = input.summary;
  if (input.avgLatencyMs !== undefined) data.avgLatencyMs = input.avgLatencyMs;
  if (input.durationSeconds !== undefined)
    data.durationSeconds = input.durationSeconds;
  if (input.endedAt !== undefined) {
    data.endedAt = new Date(input.endedAt);

    if (input.intent === undefined || input.sentiment === undefined) {
      const existing = await db.call.findUnique({
        where: { id: callId },
        include: { transcripts: { select: { role: true, content: true } } },
      });
      if (existing) {
        if (input.intent === undefined && existing.intent === CallIntent.UNKNOWN) {
          data.intent = inferIntentFromTranscript(
            existing.transcripts,
            existing.toolsUsed
          );
        }
        if (input.sentiment === undefined) {
          data.sentiment = inferSentimentFromTranscript(existing.transcripts);
        }
      }
    }
  }

  const call = await db.call.update({
    where: { id: callId },
    data,
  });

  return { success: true as const, call };
}

export interface ListCallsFilter {
  search?: string;
  intent?: CallIntent;
  resolutionStatus?: ResolutionStatus;
  language?: LanguageCode;
  sort?: "newest" | "oldest";
  page?: number;
  pageSize?: number;
}

export async function listCalls(
  filter: ListCallsFilter,
  db: PrismaClient = prisma
) {
  const page = Math.max(1, filter.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filter.pageSize ?? 10));

  const where: Prisma.CallWhereInput = {};
  if (filter.intent) where.intent = filter.intent;
  if (filter.resolutionStatus) where.resolutionStatus = filter.resolutionStatus;
  if (filter.language) where.language = filter.language;
  if (filter.search?.trim()) {
    const q = filter.search.trim();
    where.OR = [
      { id: { contains: q, mode: "insensitive" } },
      { orderCode: { contains: q, mode: "insensitive" } },
      { summary: { contains: q, mode: "insensitive" } },
    ];
  }

  const [total, calls] = await Promise.all([
    db.call.count({ where }),
    db.call.findMany({
      where,
      orderBy: { createdAt: filter.sort === "oldest" ? "asc" : "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        _count: { select: { transcripts: true, handoffs: true } },
      },
    }),
  ]);

  return {
    calls,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getCallDetails(callId: string, db: PrismaClient = prisma) {
  return db.call.findUnique({
    where: { id: callId },
    include: {
      order: {
        select: {
          orderId: true,
          customerName: true,
          itemName: true,
          valueInr: true,
          status: true,
          paymentMethod: true,
        },
      },
      transcripts: {
        orderBy: { timestamp: "asc" },
      },
      handoffs: {
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

export async function getDashboardAnalytics(db: PrismaClient = prisma) {
  const [
    totalCalls,
    resolvedCalls,
    followUpCalls,
    handoffTotal,
    openHandoffs,
    callsByIntentRaw,
    callsByLanguageRaw,
    recentCalls,
  ] = await Promise.all([
    db.call.count(),
    db.call.count({ where: { resolutionStatus: ResolutionStatus.RESOLVED } }),
    db.call.count({
      where: {
        resolutionStatus: {
          in: [ResolutionStatus.PENDING_FOLLOW_UP, ResolutionStatus.ESCALATED],
        },
      },
    }),
    db.handoff.count(),
    db.handoff.count({ where: { status: "OPEN" } }),
    db.call.groupBy({
      by: ["intent"],
      _count: { intent: true },
      orderBy: { _count: { intent: "desc" } },
    }),
    db.call.groupBy({
      by: ["language"],
      _count: { language: true },
    }),
    db.call.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        createdAt: true,
        resolutionStatus: true,
        avgLatencyMs: true,
      },
    }),
  ]);

  const resolutionRate =
    totalCalls > 0 ? Math.round((resolvedCalls / totalCalls) * 100) : 0;

  // Group calls by day (YYYY-MM-DD) for the Calls Over Time chart
  const dayBuckets = new Map<string, { date: string; calls: number; resolved: number }>();
  for (const c of recentCalls.slice().reverse()) {
    const dayKey = c.createdAt.toISOString().slice(0, 10);
    const existing = dayBuckets.get(dayKey) ?? { date: dayKey, calls: 0, resolved: 0 };
    existing.calls += 1;
    if (c.resolutionStatus === ResolutionStatus.RESOLVED) {
      existing.resolved += 1;
    }
    dayBuckets.set(dayKey, existing);
  }

  const latencies = recentCalls
    .map((c) => c.avgLatencyMs)
    .filter((v): v is number => typeof v === "number" && v > 0);
  const avgLatencyMs =
    latencies.length > 0
      ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
      : null;

  return {
    summary: {
      totalCalls,
      resolvedCalls,
      resolutionRate,
      followUpCalls,
      handoffTotal,
      openHandoffs,
      avgLatencyMs,
    },
    topReasons: callsByIntentRaw.map((item) => ({
      intent: item.intent,
      label: item.intent.replaceAll("_", " "),
      count: item._count.intent,
    })),
    languageDistribution: callsByLanguageRaw.map((item) => ({
      language: item.language,
      count: item._count.language,
    })),
    callsOverTime: Array.from(dayBuckets.values()),
  };
}

export function inferSentimentFromTranscript(
  messages: Array<{ role: string; content: string }>
): Sentiment {
  const userText = messages
    .filter((m) => m.role === "USER")
    .map((m) => m.content.toLowerCase())
    .join(" ");

  if (
    /angry|terrible|worst|broken|damaged|useless|scam|frustrated|bakwas|kharab/.test(
      userText
    )
  ) {
    return Sentiment.FRUSTRATED;
  }
  if (/thank|great|helpful|awesome|shukriya|dhanyavaad|good|nice/.test(userText)) {
    return Sentiment.POSITIVE;
  }
  if (/disappointed|problem|issue|wrong|not happy/.test(userText)) {
    return Sentiment.NEGATIVE;
  }
  return Sentiment.NEUTRAL;
}

export function inferIntentFromTranscript(
  messages: Array<{ role: string; content: string }>,
  toolsUsed: string[]
): CallIntent {
  if (toolsUsed.includes("cancel_order")) return CallIntent.CANCELLATION;
  if (toolsUsed.includes("transfer_to_human")) return CallIntent.HUMAN_HANDOFF;

  const userText = messages
    .filter((m) => m.role === "USER")
    .map((m) => m.content.toLowerCase())
    .join(" ");

  if (/damage|broken|crack|leak|defective|toota/.test(userText)) {
    return CallIntent.DAMAGED_PRODUCT;
  }
  if (/cancel/.test(userText)) return CallIntent.CANCELLATION;
  if (/return|refund|exchange/.test(userText)) return CallIntent.RETURN_POLICY;
  if (/cod|cash on delivery|upi/.test(userText)) return CallIntent.COD_INQUIRY;
  if (/ship|delivery|courier|track|where is my order|ord-/.test(userText)) {
    return CallIntent.ORDER_STATUS;
  }
  return CallIntent.GENERAL_SUPPORT;
}
