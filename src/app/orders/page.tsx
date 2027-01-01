"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { Package, RefreshCw, Loader2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrencyInr, formatDateTime } from "@/lib/utils";

interface OrderRecord {
  id: string;
  orderId: string;
  customerName: string;
  phoneLastFour: string;
  itemName: string;
  valueInr: number;
  paymentMethod: string;
  status: string;
  courier: string | null;
  deliveryEstimate: string | null;
  isDemo: boolean;
  updatedAt: string;
}

function statusBadgeVariant(status: string) {
  switch (status) {
    case "PROCESSING":
      return "warning" as const;
    case "DELIVERED":
      return "default" as const;
    case "CANCELLED":
      return "destructive" as const;
    default:
      return "info" as const;
  }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/orders", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load orders");
        return res.json();
      })
      .then((data: { orders: OrderRecord[] }) => {
        if (active) setOrders(data.orders);
      })
      .catch((err) => {
        console.error(err);
        toast.error("Could not load orders from database.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleReset = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/orders/reset", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to reset demo orders");
      setOrders(data.orders);
      toast.success("All demo orders restored to original statuses.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA]">
            Orders
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Aura Skincare order records used for voice verification and cancellation workflows.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={handleReset}
          disabled={resetting}
        >
          {resetting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          Reset Demo Data
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order Directory ({orders.length})</CardTitle>
          <CardDescription>
            Phone numbers are masked to last 4 digits for verification security.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#27272A] bg-[#09090B] py-14 text-center px-4">
              <Package className="h-7 w-7 text-[#71717A]" />
              <p className="mt-2 text-sm font-medium text-[#FAFAFA]">
                No orders found
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                Click &ldquo;Reset Demo Data&rdquo; to seed the 6 sample Aura Skincare orders.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Mobile Card View */}
              <div className="space-y-3 md:hidden">
                {orders.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-lg border border-[#27272A] bg-[#09090B] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[#FAFAFA]">
                        {o.orderId}
                      </span>
                      <Badge variant={statusBadgeVariant(o.status)}>
                        {o.status.replaceAll("_", " ")}
                      </Badge>
                    </div>
                    <div className="text-sm font-medium text-[#FAFAFA]">
                      {o.customerName}{" "}
                      <span className="font-mono text-xs text-[#A1A1AA]">
                        (•••• {o.phoneLastFour})
                      </span>
                    </div>
                    <div className="text-xs text-[#A1A1AA]">{o.itemName}</div>
                    <div className="flex items-center justify-between pt-1 border-t border-[#27272A]/70 text-xs">
                      <span className="text-[#FAFAFA]">
                        {formatCurrencyInr(o.valueInr)} • {o.paymentMethod}
                      </span>
                      <span className="text-[#71717A]">
                        {o.deliveryEstimate ?? "—"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#27272A] text-xs text-[#A1A1AA]">
                    <th className="pb-3 font-medium">Order ID</th>
                    <th className="pb-3 font-medium">Customer</th>
                    <th className="pb-3 font-medium">Phone (Last 4)</th>
                    <th className="pb-3 font-medium">Item</th>
                    <th className="pb-3 font-medium">Value / Payment</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium">Courier / Estimate</th>
                    <th className="pb-3 font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#27272A]">
                  {orders.map((o) => (
                    <tr
                      key={o.id}
                      className="hover:bg-[#18181C]/60 transition-colors"
                    >
                      <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-[#FAFAFA]">
                        {o.orderId}
                      </td>
                      <td className="py-3.5 pr-4 text-[#FAFAFA]">
                        {o.customerName}
                      </td>
                      <td className="py-3.5 pr-4 font-mono text-xs text-[#FAFAFA]">
                        •••• {o.phoneLastFour}
                      </td>
                      <td className="py-3.5 pr-4 text-[#A1A1AA]">{o.itemName}</td>
                      <td className="py-3.5 pr-4 text-xs text-[#FAFAFA]">
                        {formatCurrencyInr(o.valueInr)} • {o.paymentMethod}
                      </td>
                      <td className="py-3.5 pr-4">
                        <Badge variant={statusBadgeVariant(o.status)}>
                          {o.status.replaceAll("_", " ")}
                        </Badge>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-[#A1A1AA]">
                        <div>{o.courier ?? "Pending dispatch"}</div>
                        <div className="text-[11px] text-[#71717A]">
                          {o.deliveryEstimate ?? "—"}
                        </div>
                      </td>
                      <td className="py-3.5 text-xs text-[#71717A]">
                        {formatDateTime(o.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
