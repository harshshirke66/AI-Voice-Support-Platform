import {
  HandoffStatus,
  ResolutionStatus,
  type Handoff,
  type Prisma,
  type PrismaClient,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  handoffStatusUpdateSchema,
  transferToHumanInputSchema,
} from "@/lib/validation/schemas";

export type CreateHandoffResult =
  | { success: true; handoff: Handoff }
  | { success: false; errorCode: "VALIDATION_ERROR"; message: string };

export async function createHandoff(
  rawInput: unknown,
  db: PrismaClient = prisma
): Promise<CreateHandoffResult> {
  const parsed = transferToHumanInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      errorCode: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid handoff request.",
    };
  }

  const { reason, summary, customerName, orderId, isVerified, callId } =
    parsed.data;

  const handoff = await db.$transaction(async (tx: Prisma.TransactionClient) => {
    let orderDbId: string | null = null;
    let resolvedCustomerName = customerName ?? null;

    if (orderId && isVerified) {
      const order = await tx.order.findUnique({
        where: { orderId: orderId.toUpperCase() },
      });
      if (order) {
        orderDbId = order.id;
        resolvedCustomerName = resolvedCustomerName ?? order.customerName;
      }
    }

    const created = await tx.handoff.create({
      data: {
        callId: callId ?? null,
        orderDbId,
        customerName: resolvedCustomerName,
        orderCode: orderId ? orderId.toUpperCase() : null,
        isVerified,
        reason,
        summary,
        status: HandoffStatus.OPEN,
      },
    });

    if (callId) {
      await tx.call.updateMany({
        where: { id: callId },
        data: {
          handoffTriggered: true,
          resolutionStatus: ResolutionStatus.ESCALATED,
        },
      });
    }

    return created;
  });

  return { success: true, handoff };
}

export async function listHandoffs(db: PrismaClient = prisma) {
  return db.handoff.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      order: {
        select: {
          orderId: true,
          customerName: true,
          itemName: true,
          status: true,
          valueInr: true,
        },
      },
      call: {
        select: {
          id: true,
          language: true,
          intent: true,
          startedAt: true,
        },
      },
    },
  });
}

export async function updateHandoffStatus(
  id: string,
  rawInput: unknown,
  db: PrismaClient = prisma
) {
  const parsed = handoffStatusUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false as const,
      error: parsed.error.issues[0]?.message ?? "Invalid handoff status.",
    };
  }

  const updated = await db.handoff.update({
    where: { id },
    data: { status: parsed.data.status },
  });

  return { success: true as const, handoff: updated };
}
