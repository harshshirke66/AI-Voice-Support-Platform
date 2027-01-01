"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Search,
  PhoneCall,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime, formatDuration } from "@/lib/utils";

interface CallRow {
  id: string;
  status: string;
  intent: string;
  resolutionStatus: string;
  language: string;
  sentiment: string;
  isVerified: boolean;
  orderCode: string | null;
  toolsUsed: string[];
  handoffTriggered: boolean;
  avgLatencyMs: number | null;
  durationSeconds: number | null;
  summary: string | null;
  createdAt: string;
  _count: {
    transcripts: number;
    handoffs: number;
  };
}

function getResolutionVariant(status: string) {
  switch (status) {
    case "RESOLVED":
      return "default" as const;
    case "ESCALATED":
      return "warning" as const;
    case "PENDING_FOLLOW_UP":
      return "info" as const;
    default:
      return "secondary" as const;
  }
}

export default function CallHistoryPage() {
  const [calls, setCalls] = useState<CallRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const searchParams = useSearchParams();
  const [search, setSearch] = useState("");
  const [intent, setIntent] = useState("");
  const [resolutionStatus, setResolutionStatus] = useState(
    () => searchParams.get("resolutionStatus") ?? ""
  );
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");

  const fetchCalls = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (intent) params.set("intent", intent);
      if (resolutionStatus) params.set("resolutionStatus", resolutionStatus);
      if (language) params.set("language", language);
      params.set("sort", sort);
      params.set("page", String(page));
      params.set("pageSize", "10");

      const res = await fetch(`/api/calls?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Failed to load call history");
      const data = (await res.json()) as {
        calls: CallRow[];
        total: number;
        totalPages: number;
      };
      setCalls(data.calls);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      console.error(err);
      toast.error("Could not load call history.");
    } finally {
      setLoading(false);
    }
  }, [search, intent, resolutionStatus, language, sort, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchCalls();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchCalls]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA]">
          Call History
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Persisted voice support sessions, verification states, tool executions, and transcripts.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#71717A]" />
              <Input
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search Call ID, Order ID, or summary..."
                className="pl-9"
              />
            </div>

            <Select
              value={intent}
              onChange={(e) => {
                setPage(1);
                setIntent(e.target.value);
              }}
              aria-label="Filter by intent"
            >
              <option value="">All Intents</option>
              <option value="ORDER_STATUS">Order Status</option>
              <option value="CANCELLATION">Cancellation</option>
              <option value="RETURN_POLICY">Return Policy</option>
              <option value="DAMAGED_PRODUCT">Damaged Product</option>
              <option value="SHIPPING_INFO">Shipping Info</option>
              <option value="COD_INQUIRY">COD Inquiry</option>
              <option value="HUMAN_HANDOFF">Human Handoff</option>
              <option value="GENERAL_SUPPORT">General Support</option>
              <option value="OFF_TOPIC">Off Topic</option>
            </Select>

            <Select
              value={resolutionStatus}
              onChange={(e) => {
                setPage(1);
                setResolutionStatus(e.target.value);
              }}
              aria-label="Filter by resolution status"
            >
              <option value="">All Resolutions</option>
              <option value="RESOLVED">Resolved</option>
              <option value="PENDING_FOLLOW_UP">Pending Follow-up</option>
              <option value="ESCALATED">Escalated</option>
              <option value="UNRESOLVED">Unresolved</option>
            </Select>

            <div className="flex gap-2">
              <Select
                value={language}
                onChange={(e) => {
                  setPage(1);
                  setLanguage(e.target.value);
                }}
                aria-label="Filter by language"
              >
                <option value="">All Languages</option>
                <option value="AUTO">Auto</option>
                <option value="EN">English</option>
                <option value="HI">Hindi</option>
                <option value="HINGLISH">Hinglish</option>
              </Select>
              <Select
                value={sort}
                onChange={(e) =>
                  setSort(e.target.value === "oldest" ? "oldest" : "newest")
                }
                aria-label="Sort by date"
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recorded Calls ({total})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : calls.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#27272A] bg-[#09090B] py-14 text-center px-4">
              <PhoneCall className="h-7 w-7 text-[#71717A]" />
              <p className="mt-2 text-sm font-medium text-[#FAFAFA]">
                No call records match your filters
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Start a conversation in Live Voice Agent to generate persisted call logs.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Mobile Card View */}
              <div className="space-y-3 md:hidden">
                {calls.map((call) => (
                  <div
                    key={call.id}
                    className="rounded-lg border border-[#27272A] bg-[#09090B] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-xs text-[#FAFAFA]">
                          {call.id.slice(0, 12)}...
                        </div>
                        <div className="text-[11px] text-[#A1A1AA]">
                          {formatDateTime(call.createdAt)}
                        </div>
                      </div>
                      <Badge
                        variant={getResolutionVariant(call.resolutionStatus)}
                      >
                        {call.resolutionStatus.replaceAll("_", " ")}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <Badge variant="secondary">
                        {call.intent.replaceAll("_", " ")}
                      </Badge>
                      <span className="text-[#A1A1AA]">{call.language}</span>
                      {call.orderCode && (
                        <span className="font-mono text-[#FAFAFA]">
                          • {call.orderCode}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-[#27272A]/70 text-xs">
                      <span className="font-mono text-[#71717A]">
                        {formatDuration(call.durationSeconds)}
                        {call.avgLatencyMs ? ` • ${call.avgLatencyMs}ms` : ""}
                      </span>
                      <Link
                        href={`/calls/${call.id}`}
                        className="inline-flex items-center gap-1 font-medium text-[#FAFAFA] hover:underline"
                      >
                        Inspect
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#27272A] text-xs text-[#A1A1AA]">
                    <th className="pb-3 font-medium">Call / Date</th>
                    <th className="pb-3 font-medium">Intent</th>
                    <th className="pb-3 font-medium">Order</th>
                    <th className="pb-3 font-medium">Verification</th>
                    <th className="pb-3 font-medium">Resolution</th>
                    <th className="pb-3 font-medium">Language</th>
                    <th className="pb-3 font-medium">Duration / Latency</th>
                    <th className="pb-3 text-right font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272A]">
                  {calls.map((call) => (
                    <tr
                      key={call.id}
                      className="hover:bg-[#18181C]/60 transition-colors"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="font-mono text-xs text-[#FAFAFA]">
                          {call.id.slice(0, 10)}...
                        </div>
                        <div className="text-xs text-[#A1A1AA]">
                          {formatDateTime(call.createdAt)}
                        </div>
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant="secondary">
                          {call.intent.replaceAll("_", " ")}
                        </Badge>
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-[#FAFAFA]">
                        {call.orderCode ?? "—"}
                      </td>
                      <td className="py-3.5 pr-4">
                        {call.isVerified ? (
                          <span className="inline-flex items-center gap-1 text-xs text-[#FAFAFA]">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-[#71717A]">
                            <ShieldAlert className="h-3.5 w-3.5" />
                            Unverified
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge
                          variant={getResolutionVariant(call.resolutionStatus)}
                        >
                          {call.resolutionStatus.replaceAll("_", " ")}
                        </Badge>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#A1A1AA]">
                        {call.language}
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-mono text-[#A1A1AA]">
                        <div>{formatDuration(call.durationSeconds)}</div>
                        <div className="text-[11px] text-[#71717A]">
                          {call.avgLatencyMs ? `${call.avgLatencyMs}ms avg` : "—"}
                        </div>
                      </td>
                      <td className="py-3.5 text-right">
                        <Link
                          href={`/calls/${call.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#09090B] px-2.5 py-1 text-xs font-medium text-[#FAFAFA] hover:bg-[#18181C]"
                        >
                          Inspect
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between border-t border-[#27272A] pt-4">
              <span className="text-xs text-[#A1A1AA]">
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
