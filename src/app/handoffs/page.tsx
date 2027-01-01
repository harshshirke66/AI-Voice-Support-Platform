"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { UserCheck, ShieldCheck, ArrowUpRight } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateTime } from "@/lib/utils";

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

export default function HandoffsPage() {
  const [handoffs, setHandoffs] = useState<HandoffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA]">
          Human Handoff Management
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Escalated support cases triggered by damaged products, explicit customer requests, or unsupported policy queries.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : handoffs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <UserCheck className="h-7 w-7 text-[#71717A]" />
            <p className="mt-2 text-sm font-medium text-[#FAFAFA]">
              No human handoffs recorded yet
            </p>
            <p className="mt-1 text-xs text-[#A1A1AA] max-w-md">
              When Aria invokes transfer_to_human during a call, the escalated ticket and summary appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {handoffs.map((h) => (
            <Card key={h.id}>
              <CardHeader className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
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
                  <CardDescription>
                    {h.customerName ? `Customer: ${h.customerName}` : "Customer: Unidentified"}{" "}
                    {h.orderCode ? `• Order: ${h.orderCode}` : ""} •{" "}
                    {formatDateTime(h.createdAt)}
                  </CardDescription>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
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

              <CardContent className="space-y-3">
                <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-3 text-sm text-[#FAFAFA]">
                  {h.summary}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A1A1AA]">
                  <div>
                    {h.order ? (
                      <span>
                        Order Details: {h.order.orderId} ({h.order.itemName} •{" "}
                        {h.order.status.replaceAll("_", " ")})
                      </span>
                    ) : (
                      <span>No verified order linked</span>
                    )}
                  </div>
                  {h.callId && (
                    <Link
                      href={`/calls/${h.callId}`}
                      className="inline-flex items-center gap-1 text-[#FAFAFA] hover:underline"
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
