import { NextRequest, NextResponse } from "next/server";
import type {
  CallIntent,
  LanguageCode,
  ResolutionStatus,
} from "@prisma/client";
import { createCallRecord, listCalls } from "@/lib/services/call-service";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const search = sp.get("search") ?? undefined;
    const intent = (sp.get("intent") || undefined) as CallIntent | undefined;
    const resolutionStatus = (sp.get("resolutionStatus") || undefined) as
      | ResolutionStatus
      | undefined;
    const language = (sp.get("language") || undefined) as
      | LanguageCode
      | undefined;
    const sort = sp.get("sort") === "oldest" ? "oldest" : "newest";
    const page = Number(sp.get("page") ?? "1") || 1;
    const pageSize = Number(sp.get("pageSize") ?? "10") || 10;

    const result = await listCalls({
      search,
      intent,
      resolutionStatus,
      language,
      sort,
      page,
      pageSize,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/calls error:", error);
    return NextResponse.json(
      { error: "Failed to load call history." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body: unknown = await req.json();
    const res = await createCallRecord(body);
    if (!res.success) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ call: res.call }, { status: 201 });
  } catch (error) {
    console.error("POST /api/calls error:", error);
    return NextResponse.json(
      { error: "Failed to create call record." },
      { status: 500 }
    );
  }
}
