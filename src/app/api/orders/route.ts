import { NextResponse } from "next/server";
import { listOrders } from "@/lib/services/order-service";

export async function GET() {
  try {
    const orders = await listOrders();
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "Failed to load orders from database." },
      { status: 500 }
    );
  }
}
