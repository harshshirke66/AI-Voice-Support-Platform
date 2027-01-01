import { NextRequest, NextResponse } from "next/server";
import { verifyManagerAccess } from "@/lib/auth/manager-auth";
import { resetDemoOrders } from "@/lib/services/order-service";

export async function POST(req: NextRequest) {
  const authError = verifyManagerAccess(req);
  if (authError) return authError;

  try {
    const orders = await resetDemoOrders();
    return NextResponse.json({
      message: "Demo orders restored to initial state.",
      count: orders.length,
      orders,
    });
  } catch (error) {
    console.error("POST /api/orders/reset error:", error);
    return NextResponse.json(
      { error: "Failed to reset demo orders." },
      { status: 500 }
    );
  }
}
