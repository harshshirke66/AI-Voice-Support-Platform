"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Clock,
  Globe,
  ShieldCheck,
  ShieldAlert,
  Wrench,
  UserCheck,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime, formatDuration, cn } from "@/lib/utils";

interface TranscriptMessage {
  id: string;
  role: "USER" | "ASSISTANT" | "SYSTEM" | "TOOL";
  content: string;
  latencyMs: number | null;
  timestamp: string;
}

interface CallDetail {
  id: string;
  vapiCallId: string | null;
  status: string;
  intent: string;
  resolutionStatus: string;
  language: string;
  detectedLanguage: string | null;
  sentiment: string;
  isVerified: boolean;
  orderCode: string | null;
  toolsUsed: string[];
  handoffTriggered: boolean;
  voiceSettingsSnapshot: Record<string, unknown> | null;
  summary: string | null;
  avgLatencyMs: number | null;
  durationSeconds: number | null;
  startedAt: string;
  endedAt: string | null;
  order: {
    orderId: string;
    customerName: string;
    itemName: string;
    valueInr: number;
    status: string;
    paymentMethod: string;
  } | null;
  transcripts: TranscriptMessage[];
  handoffs: Array<{
    id: string;
    reason: string;
    summary: string;
    status: string;
    createdAt: string;
  }>;
}

export default function CallDetailsPage() {
  const params = useParams<{ id: string }>();
  const [call, setCall] = useState<CallDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!params?.id) return;
    let active = true;
    fetch(`/api/calls/${params.id}`, { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 404) {
          if (active) setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error("Failed to load call details");
        return res.json();
      })
      .then((data: { call: CallDetail } | null) => {
        if (active && data?.call) setCall(data.call);
      })
      .catch((err) => {
        console.error(err);
        toast.error("Failed to load call details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [params?.id]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  if (notFound || !call) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-base font-medium text-[#F0F5F5]">
            Call record not found
          </p>
          <Link
            href="/calls"
            className="mt-3 inline-flex items-center gap-1 text-sm text-[#24C6A5] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Call History
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/calls"
            className="inline-flex items-center gap-1.5 text-xs text-[#A6B5BC] hover:text-[#24C6A5] mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Call History
          </Link>
          <h1 className="text-xl font-semibold tracking-tight text-[#F0F5F5] font-mono">
            Call {call.id}
          </h1>
          <p className="mt-1 text-xs text-[#A6B5BC]">
            Started {formatDateTime(call.startedAt)}
            {call.endedAt ? ` • Ended ${formatDateTime(call.endedAt)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="default">{call.resolutionStatus.replaceAll("_", " ")}</Badge>
          <Badge variant="secondary">{call.intent.replaceAll("_", " ")}</Badge>
          <Badge variant="info">{call.sentiment}</Badge>
        </div>
      </div>

      {/* Metadata Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-1.5 text-xs text-[#A6B5BC]">
              {call.isVerified ? (
                <ShieldCheck className="h-4 w-4 text-[#24C6A5]" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-[#788890]" />
              )}
              Verification & Order
            </div>
            <p className="mt-1.5 text-sm font-semibold text-[#F0F5F5]">
              {call.isVerified ? "Verified" : "Unverified"}
              {call.orderCode ? ` • ${call.orderCode}` : ""}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-1.5 text-xs text-[#A6B5BC]">
              <Globe className="h-4 w-4 text-[#24C6A5]" />
              Language
            </div>
            <p className="mt-1.5 text-sm font-semibold text-[#F0F5F5]">
              {call.detectedLanguage || call.language}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-1.5 text-xs text-[#A6B5BC]">
              <Clock className="h-4 w-4 text-[#24C6A5]" />
              Duration & Avg Latency
            </div>
            <p className="mt-1.5 font-mono text-sm font-semibold text-[#F0F5F5]">
              {formatDuration(call.durationSeconds)} •{" "}
              {call.avgLatencyMs ? `${call.avgLatencyMs}ms` : "—"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-1.5 text-xs text-[#A6B5BC]">
              <Wrench className="h-4 w-4 text-[#24C6A5]" />
              Tools & Handoff
            </div>
            <p className="mt-1.5 text-sm font-semibold text-[#F0F5F5]">
              {call.toolsUsed.length > 0 ? call.toolsUsed.join(", ") : "None"}
              {call.handoffTriggered ? " • Escalated" : ""}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Transcript */}
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle>Conversation Transcript</CardTitle>
            <CardDescription>
              Full turn-by-turn transcript with message timestamps and response latency.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {call.transcripts.length === 0 ? (
              <p className="text-sm text-[#A6B5BC]">
                No transcript messages were recorded for this call.
              </p>
            ) : (
              <div className="space-y-3">
                {call.transcripts.map((msg) => (
                  <div
                    key={msg.id}
                    className={cn(
                      "rounded-lg border p-3 text-sm",
                      msg.role === "USER"
                        ? "border-[#283745] bg-[#202D38]"
                        : "border-[#24C6A5]/25 bg-[#101820]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <Badge
                        variant={msg.role === "USER" ? "secondary" : "default"}
                      >
                        {msg.role === "USER" ? "Customer" : msg.role}
                      </Badge>
                      <div className="flex items-center gap-2 text-[11px] font-mono text-[#788890]">
                        {msg.latencyMs !== null && (
                          <span className="text-[#24C6A5]">
                            {msg.latencyMs}ms
                          </span>
                        )}
                        <span>{formatDateTime(msg.timestamp)}</span>
                      </div>
                    </div>
                    <p className="text-[#F0F5F5] leading-relaxed">
                      {msg.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary & Settings Snapshot */}
        <div className="lg:col-span-4 space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Call Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#A6B5BC] leading-relaxed">
                {call.summary || "No summary available for this call."}
              </p>
            </CardContent>
          </Card>

          {call.handoffs.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[#E5A93B]" />
                  <CardTitle>Human Handoff</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {call.handoffs.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-lg border border-[#283745] bg-[#101820] p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[#F0F5F5]">
                        {h.reason}
                      </span>
                      <Badge variant="warning">{h.status}</Badge>
                    </div>
                    <p className="text-[#A6B5BC]">{h.summary}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {call.voiceSettingsSnapshot && (
            <Card>
              <CardHeader>
                <CardTitle>Voice Settings Used</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="overflow-x-auto rounded-lg border border-[#283745] bg-[#101820] p-3 text-xs font-mono text-[#A6B5BC]">
                  {JSON.stringify(call.voiceSettingsSnapshot, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
