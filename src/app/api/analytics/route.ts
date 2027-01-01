import { NextResponse } from "next/server";
import { getDashboardAnalytics } from "@/lib/services/call-service";

export async function GET() {
  try {
    const analytics = await getDashboardAnalytics();
    return NextResponse.json(analytics);
  } catch (error) {
    console.error("GET /api/analytics error:", error);
    return NextResponse.json(
      { error: "Failed to load dashboard analytics." },
      { status: 500 }
    );
  }
}
