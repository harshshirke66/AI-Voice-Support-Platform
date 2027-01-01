"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  UserCheck,
  ShieldCheck,
  ArrowUpRight,
  User,
  Clock,
  Package,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatDateTime } from "@/lib/utils";

interface HandoffItem {
  id: string;
  callId: string | null;
  customerName: string | null;
  orderCode: string | null;
  isVerified: boolean;
  reason: string;
  summary: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  createdAt: string;
  order: {
    orderId: string;
    customerName: string;
    itemName: string;
    status: string;
    valueInr: number;
  } | null;
}

function getHandoffBadge(status: HandoffItem["status"]) {
  switch (status) {
    case "RESOLVED":
      return "default" as const;
    case "IN_PROGRESS":
      return "info" as const;
    default:
      return "warning" as const;
  }
}

function getAccentBorder(status: HandoffItem["status"]) {
  switch (status) {
    case "RESOLVED":
      return "border-l-2 border-l-[#22C55E]";
    case "IN_PROGRESS":
      return "border-l-2 border-l-[#3B82F6]";
    default:
      return "border-l-2 border-l-[#F59E0B]";
  }
}

export default function HandoffsPage() {
  const [handoffs, setHandoffs] = useState<HandoffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  useEffect(() => {
    let active = true;
    fetch("/api/handoffs", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load handoffs");
        return res.json();
      })
      .then((data: { handoffs: HandoffItem[] }) => {
        if (active) setHandoffs(data.handoffs);
      })
      .catch((err) => {
        console.error(err);
        toast.error("Could not load human handoffs.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(() => {
    return {
      open: handoffs.filter((h) => h.status === "OPEN").length,
      inProgress: handoffs.filter((h) => h.status === "IN_PROGRESS").length,
      resolved: handoffs.filter((h) => h.status === "RESOLVED").length,
    };
  }, [handoffs]);

  const filteredHandoffs = useMemo(() => {
    if (statusFilter === "ALL") return handoffs;
    return handoffs.filter((h) => h.status === statusFilter);
  }, [handoffs, statusFilter]);

  const handleStatusChange = async (
    id: string,
    status: HandoffItem["status"]
  ) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/handoffs/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setHandoffs((prev) =>
        prev.map((h) => (h.id === id ? { ...h, status } : h))
      );
      toast.success(`Handoff marked as ${status.replaceAll("_", " ")}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA]">
            Human Handoff Management
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Escalated support cases triggered by damaged products, explicit customer requests, or unsupported policy queries.
          </p>
        </div>

        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="w-full sm:w-44"
          aria-label="Filter handoffs by status"
        >
          <option value="ALL">All Statuses ({handoffs.length})</option>
          <option value="OPEN">Open ({counts.open})</option>
          <option value="IN_PROGRESS">In Progress ({counts.inProgress})</option>
          <option value="RESOLVED">Resolved ({counts.resolved})</option>
        </Select>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card>
          <CardContent className="pt-4 pb-4">
            <span className="text-xs text-[#A1A1AA]">Open</span>
            <p className="mt-1 text-xl font-semibold text-[#FBBF24]">
              {counts.open}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <span className="text-xs text-[#A1A1AA]">In Progress</span>
            <p className="mt-1 text-xl font-semibold text-[#FAFAFA]">
              {counts.inProgress}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4">
            <span className="text-xs text-[#A1A1AA]">Resolved</span>
            <p className="mt-1 text-xl font-semibold text-[#4ADE80]">
              {counts.resolved}
            </p>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : filteredHandoffs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <UserCheck className="h-7 w-7 text-[#71717A]" />
            <p className="mt-2 text-sm font-medium text-[#FAFAFA]">
              {handoffs.length === 0
                ? "No human handoffs recorded yet"
                : "No handoffs match the selected filter"}
            </p>
            <p className="mt-1 text-xs text-[#A1A1AA] max-w-md">
              When Aria invokes transfer_to_human during a call, the escalated ticket and summary appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredHandoffs.map((h) => (
            <Card key={h.id} className={cn(getAccentBorder(h.status))}>
              <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle className="text-base">{h.reason}</CardTitle>
                    <Badge variant={getHandoffBadge(h.status)}>
                      {h.status.replaceAll("_", " ")}
                    </Badge>
                    {h.isVerified && (
                      <Badge variant="default" className="gap-1">
                        <ShieldCheck className="h-3 w-3" />
                        Verified Order
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#A1A1AA]">
                    <span className="inline-flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 text-[#71717A]" />
                      {h.customerName || "Unidentified Customer"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5 text-[#71717A]" />
                      {h.orderCode ? `Order ${h.orderCode}` : "No order linked"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#71717A]" />
                      {formatDateTime(h.createdAt)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                  <Select
                    value={h.status}
                    disabled={updatingId === h.id}
                    onChange={(e) =>
                      void handleStatusChange(
                        h.id,
                        e.target.value as HandoffItem["status"]
                      )
                    }
                    className="w-full sm:w-44"
                    aria-label="Update handoff status"
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                  </Select>
                </div>
              </CardHeader>

              <CardContent className="space-y-3 pt-0">
                <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-[#71717A] mb-1">
                    Conversation Summary
                  </p>
                  <p className="text-sm text-[#E4E4E7] leading-relaxed">
                    {h.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1AA]">
                  <div>
                    {h.order ? (
                      <span>
                        Linked Order: {h.order.orderId} ({h.order.itemName} •{" "}
                        {h.order.status.replaceAll("_", " ")})
                      </span>
                    ) : (
                      <span>Unverified / general inquiry escalation</span>
                    )}
                  </div>
                  {h.callId && (
                    <Link
                      href={`/calls/${h.callId}`}
                      className="inline-flex items-center gap-1 rounded-md border border-[#27272A] bg-[#18181C] px-2.5 py-1 font-medium text-[#FAFAFA] hover:bg-[#222228]"
                    >
                      View Call Transcript
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
