"use client";

import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { RefreshCw, Database, Loader2, KeyRound } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrencyInr } from "@/lib/utils";

interface DemoOrder {
  id: string;
  orderId: string;
  customerName: string;
  phoneLastFour: string;
  itemName: string;
  valueInr: number;
  paymentMethod: string;
  status: string;
}

function getStatusVariant(status: string) {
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

export function DemoHelperPanel() {
  const [orders, setOrders] = useState<DemoOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/orders", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to fetch demo orders");
        return res.json();
      })
      .then((data: { orders: DemoOrder[] }) => {
        if (active) setOrders(data.orders);
      })
      .catch((err) => {
        console.error(err);
        toast.error("Failed to load demo orders.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/orders/reset", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reset failed");
      setOrders(data.orders);
      toast.success("Demo orders restored to original statuses.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reset demo data");
    } finally {
      setResetting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-[#FAFAFA]" />
            <CardTitle>Demo Test Orders</CardTitle>
          </div>
          <CardDescription>
            Use these verified Order IDs and last-4 phone digits during voice testing.
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleResetDemo}
          disabled={resetting}
        >
          {resetting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Reset Demo Data
        </Button>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : orders.length === 0 ? (
          <p className="text-xs text-[#A1A1AA]">
            No orders found in database. Click &ldquo;Reset Demo Data&rdquo; to seed sample orders.
          </p>
        ) : (
          <div className="space-y-2">
            {orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col gap-1.5 rounded-lg border border-[#27272A] bg-[#09090B] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-[#FAFAFA]">
                      {order.orderId}
                    </span>
                    <span className="text-[#A1A1AA]">{order.customerName}</span>
                  </div>
                  <Badge variant={getStatusVariant(order.status)}>
                    {order.status.replaceAll("_", " ")}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-[#A1A1AA]">
                  <span className="truncate">{order.itemName}</span>
                  <span className="font-medium text-[#FAFAFA]">
                    {formatCurrencyInr(order.valueInr)} • {order.paymentMethod}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-[#FAFAFA]">
                  <KeyRound className="h-3 w-3" />
                  <span>Phone last 4:</span>
                  <span className="font-mono font-semibold">{order.phoneLastFour}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
