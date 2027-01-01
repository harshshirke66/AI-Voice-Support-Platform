import { NextRequest, NextResponse } from "next/server";

/**
 * Enforces manager authorization when MANAGER_API_KEY is configured.
 * In local assessment mode without MANAGER_API_KEY set, requests are allowed.
 */
export function verifyManagerAccess(req: NextRequest): NextResponse | null {
  const configuredKey = process.env.MANAGER_API_KEY?.trim();
  if (!configuredKey) {
    return null;
  }

  const headerKey =
    req.headers.get("x-manager-key") ??
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (headerKey !== configuredKey) {
    return NextResponse.json(
      { error: "Unauthorized: valid manager credentials required." },
      { status: 401 }
    );
  }

  return null;
}
