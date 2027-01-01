import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  cancelOrderWithConfirmation,
  verifyAndGetOrder,
} from "@/lib/services/order-service";
import { createHandoff } from "@/lib/services/handoff-service";

const toolCallItemSchema = z.object({
  id: z.string(),
  type: z.string().optional(),
  function: z.object({
    name: z.string(),
    arguments: z.union([z.record(z.string(), z.unknown()), z.string()]),
  }),
});

const vapiToolPayloadSchema = z.object({
  message: z.object({
    type: z.string(),
    call: z
      .object({
        id: z.string().optional(),
      })
      .optional(),
    toolCallList: z.array(toolCallItemSchema).optional(),
    toolCalls: z.array(toolCallItemSchema).optional(),
  }),
});

function parseArguments(
  raw: Record<string, unknown> | string
): Record<string, unknown> {
  if (typeof raw === "string") {
    try {
      const parsed: unknown = JSON.parse(raw);
      return typeof parsed === "object" && parsed !== null
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return raw;
}

async function recordToolUsageOnCall(
  vapiCallId: string | undefined,
  toolName: string,
  extra?: { isVerified?: boolean; orderCode?: string; orderDbId?: string }
) {
  if (!vapiCallId) return;
  try {
    const existing = await prisma.call.findUnique({
      where: { vapiCallId },
      select: { id: true, toolsUsed: true },
    });
    if (!existing) return;

    const nextTools = existing.toolsUsed.includes(toolName)
      ? existing.toolsUsed
      : [...existing.toolsUsed, toolName];

    await prisma.call.update({
      where: { id: existing.id },
      data: {
        toolsUsed: nextTools,
        ...(extra?.isVerified !== undefined ? { isVerified: extra.isVerified } : {}),
        ...(extra?.orderCode ? { orderCode: extra.orderCode } : {}),
        ...(extra?.orderDbId ? { orderDbId: extra.orderDbId } : {}),
      },
    });
  } catch (err) {
    console.error("Failed to record tool usage on call:", err);
  }
}

export async function POST(req: NextRequest) {
  const secret = process.env.VAPI_WEBHOOK_SECRET?.trim();
  if (secret) {
    const incomingSecret = req.headers.get("x-vapi-secret");
    if (incomingSecret !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const rawBody: unknown = await req.json();
    const parsed = vapiToolPayloadSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json({
        results: [
          {
            toolCallId: "unknown",
            error: "Invalid tool-calls payload received from voice provider.",
          },
        ],
      });
    }

    const { message } = parsed.data;
    const vapiCallId = message.call?.id;
    const calls = message.toolCallList ?? message.toolCalls ?? [];

    const results = await Promise.all(
      calls.map(async (toolCall) => {
        const name = toolCall.function.name;
        const args = parseArguments(toolCall.function.arguments);

        if (name === "get_order_details") {
          const lookup = await verifyAndGetOrder(args);
          await recordToolUsageOnCall(
            vapiCallId,
            "get_order_details",
            lookup.success
              ? {
                  isVerified: true,
                  orderCode: lookup.order.orderId,
                  orderDbId: lookup.order.id,
                }
              : undefined
          );

          if (!lookup.success) {
            return {
              toolCallId: toolCall.id,
              result: lookup.message,
            };
          }

          const o = lookup.order;
          const courierInfo = o.courier ? `, Courier: ${o.courier}` : "";
          const estimateInfo = o.deliveryEstimate
            ? `, Status note: ${o.deliveryEstimate}`
            : "";

          return {
            toolCallId: toolCall.id,
            result: `Verified Order ${o.orderId} for ${o.customerName}. Item: ${o.itemName}. Value: ₹${o.valueInr}. Payment: ${o.paymentMethod}. Status: ${o.status.replaceAll("_", " ")}${courierInfo}${estimateInfo}.`,
          };
        }

        if (name === "cancel_order") {
          const cancelRes = await cancelOrderWithConfirmation(args);
          await recordToolUsageOnCall(vapiCallId, "cancel_order");

          return {
            toolCallId: toolCall.id,
            result: cancelRes.message,
          };
        }

        if (name === "transfer_to_human") {
          let internalCallId: string | undefined;
          if (vapiCallId) {
            const c = await prisma.call.findUnique({
              where: { vapiCallId },
              select: { id: true },
            });
            internalCallId = c?.id;
          }

          const handoffRes = await createHandoff({
            ...args,
            callId: internalCallId,
          });
          await recordToolUsageOnCall(vapiCallId, "transfer_to_human");

          if (!handoffRes.success) {
            return {
              toolCallId: toolCall.id,
              error: handoffRes.message,
            };
          }

          return {
            toolCallId: toolCall.id,
            result: `Human handoff ticket ${handoffRes.handoff.id} has been created. Inform the customer that a human specialist is being connected now.`,
          };
        }

        return {
          toolCallId: toolCall.id,
          error: `Unsupported tool: ${name}`,
        };
      })
    );

    return NextResponse.json({ results });
  } catch (error) {
    console.error("POST /api/vapi/tools error:", error);
    return NextResponse.json({
      results: [
        {
          toolCallId: "unknown",
          error: "Internal server error while executing support tool.",
        },
      ],
    });
  }
}
