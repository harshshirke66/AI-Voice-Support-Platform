import { OrderStatus, type Order, type Prisma, type PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DEMO_ORDERS } from "@/lib/constants/seed-orders";
import {
  cancelOrderInputSchema,
  getOrderDetailsInputSchema,
} from "@/lib/validation/schemas";

export interface VerifiedOrderDetails {
  id: string;
  orderId: string;
  customerName: string;
  itemName: string;
  valueInr: number;
  paymentMethod: string;
  status: OrderStatus;
  courier: string | null;
  deliveryEstimate: string | null;
}

export type OrderLookupResult =
  | {
      success: true;
      verified: true;
      order: VerifiedOrderDetails;
    }
  | {
      success: false;
      verified: false;
      errorCode: "VALIDATION_ERROR" | "ORDER_NOT_FOUND" | "VERIFICATION_FAILED";
      message: string;
    };

export type CancelOrderResult =
  | {
      success: true;
      order: VerifiedOrderDetails;
      message: string;
    }
  | {
      success: false;
      errorCode:
        | "VALIDATION_ERROR"
        | "CONFIRMATION_REQUIRED"
        | "ORDER_NOT_FOUND"
        | "VERIFICATION_FAILED"
        | "ALREADY_CANCELLED"
        | "NOT_CANCELLABLE";
      message: string;
      currentStatus?: OrderStatus;
    };

function toVerifiedOrderDetails(order: Order): VerifiedOrderDetails {
  return {
    id: order.id,
    orderId: order.orderId,
    customerName: order.customerName,
    itemName: order.itemName,
    valueInr: order.valueInr,
    paymentMethod: order.paymentMethod,
    status: order.status,
    courier: order.courier,
    deliveryEstimate: order.deliveryEstimate,
  };
}

export async function verifyAndGetOrder(
  rawInput: unknown,
  db: PrismaClient = prisma
): Promise<OrderLookupResult> {
  const parsed = getOrderDetailsInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      verified: false,
      errorCode: "VALIDATION_ERROR",
      message:
        parsed.error.issues[0]?.message ??
        "Please provide a valid Order ID (e.g., ORD-101) and the last 4 digits of your phone number.",
    };
  }

  const { orderId, lastFourDigits } = parsed.data;
  const order = await db.order.findUnique({ where: { orderId } });

  if (!order) {
    return {
      success: false,
      verified: false,
      errorCode: "ORDER_NOT_FOUND",
      message: `No order found with ID ${orderId}. Please double-check your Order ID and try again.`,
    };
  }

  if (order.phoneLastFour !== lastFourDigits) {
    return {
      success: false,
      verified: false,
      errorCode: "VERIFICATION_FAILED",
      message:
        "The phone digits provided do not match our records for this order. For security, order details cannot be disclosed until verified.",
    };
  }

  return {
    success: true,
    verified: true,
    order: toVerifiedOrderDetails(order),
  };
}

export async function cancelOrderWithConfirmation(
  rawInput: unknown,
  db: PrismaClient = prisma
): Promise<CancelOrderResult> {
  const parsed = cancelOrderInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      success: false,
      errorCode: "VALIDATION_ERROR",
      message:
        parsed.error.issues[0]?.message ??
        "Invalid cancellation request. Order ID, last 4 phone digits, and explicit confirmation are required.",
    };
  }

  const { orderId, lastFourDigits, confirmed } = parsed.data;

  if (!confirmed) {
    return {
      success: false,
      errorCode: "CONFIRMATION_REQUIRED",
      message:
        "Explicit customer confirmation is required before cancelling an order. Please repeat the order details and ask the customer to confirm.",
    };
  }

  return db.$transaction(async (tx: Prisma.TransactionClient) => {
    const order = await tx.order.findUnique({ where: { orderId } });

    if (!order) {
      return {
        success: false,
        errorCode: "ORDER_NOT_FOUND",
        message: `No order found with ID ${orderId}.`,
      } satisfies CancelOrderResult;
    }

    if (order.phoneLastFour !== lastFourDigits) {
      return {
        success: false,
        errorCode: "VERIFICATION_FAILED",
        message:
          "Phone verification failed. Order cannot be cancelled without matching verification digits.",
      } satisfies CancelOrderResult;
    }

    if (order.status === OrderStatus.CANCELLED) {
      return {
        success: false,
        errorCode: "ALREADY_CANCELLED",
        currentStatus: order.status,
        message: `Order ${order.orderId} is already cancelled.`,
      } satisfies CancelOrderResult;
    }

    if (order.status !== OrderStatus.PROCESSING) {
      const refusalHint =
        order.status === OrderStatus.SHIPPED ||
        order.status === OrderStatus.OUT_FOR_DELIVERY
          ? " The customer may refuse delivery at the door instead."
          : "";

      return {
        success: false,
        errorCode: "NOT_CANCELLABLE",
        currentStatus: order.status,
        message: `Order ${order.orderId} cannot be cancelled because its status is ${order.status.replaceAll("_", " ")}. Only orders in PROCESSING status can be cancelled.${refusalHint}`,
      } satisfies CancelOrderResult;
    }

    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        status: OrderStatus.CANCELLED,
        deliveryEstimate: "Cancelled by customer request",
      },
    });

    return {
      success: true,
      order: toVerifiedOrderDetails(updated),
      message: `Order ${updated.orderId} (${updated.itemName}) has been cancelled.`,
    } satisfies CancelOrderResult;
  });
}

export async function listOrders(db: PrismaClient = prisma) {
  return db.order.findMany({
    orderBy: { orderId: "asc" },
  });
}

export async function resetDemoOrders(db: PrismaClient = prisma) {
  return db.$transaction(async (tx: Prisma.TransactionClient) => {
    const results: Order[] = [];
    for (const demo of DEMO_ORDERS) {
      const upserted = await tx.order.upsert({
        where: { orderId: demo.orderId },
        update: {
          customerName: demo.customerName,
          phoneLastFour: demo.phoneLastFour,
          itemName: demo.itemName,
          valueInr: demo.valueInr,
          paymentMethod: demo.paymentMethod,
          status: demo.status,
          courier: demo.courier,
          deliveryEstimate: demo.deliveryEstimate,
          isDemo: demo.isDemo,
        },
        create: demo,
      });
      results.push(upserted);
    }
    return results;
  });
}
