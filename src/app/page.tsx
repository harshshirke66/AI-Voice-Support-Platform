"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  PhoneCall,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Mic,
  ArrowRight,
  BarChart3,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

interface AnalyticsData {
  summary: {
    totalCalls: number;
    resolvedCalls: number;
    resolutionRate: number;
    followUpCalls: number;
    handoffTotal: number;
    openHandoffs: number;
    avgLatencyMs: number | null;
  };
  topReasons: Array<{ intent: string; label: string; count: number }>;
  languageDistribution: Array<{ language: string; count: number }>;
  callsOverTime: Array<{ date: string; calls: number; resolved: number }>;
}

const PIE_COLORS = ["#24C6A5", "#38BDF8", "#E5A93B", "#A6B5BC"];

export default function OverviewDashboardPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/analytics", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load analytics");
        return res.json();
      })
      .then((json: AnalyticsData) => {
        if (active) setData(json);
      })
      .catch((err) => {
        console.error(err);
        if (active) setError("Could not load dashboard metrics from database.");
        toast.error("Failed to load analytics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardContent className="py-12 text-center space-y-3">
          <AlertCircle className="mx-auto h-8 w-8 text-[#E05252]" />
          <p className="text-sm font-medium text-[#F0F5F5]">
            {error ?? "Unable to load dashboard analytics."}
          </p>
          <p className="text-xs text-[#A6B5BC]">
            Verify your PostgreSQL DATABASE_URL connection and run Prisma migrations.
          </p>
        </CardContent>
      </Card>
    );
  }

  const { summary, topReasons, languageDistribution, callsOverTime } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F0F5F5]">
            Manager Overview Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#A6B5BC]">
            Real-time support analytics computed directly from persisted call and handoff records.
          </p>
        </div>
        <Link href="/agent">
          <Button type="button">
            <Mic className="h-4 w-4" />
            Launch Live Voice Agent
          </Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#A6B5BC]">
                Total Calls Handled
              </span>
              <PhoneCall className="h-4 w-4 text-[#24C6A5]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-[#F0F5F5]">
              {summary.totalCalls}
            </p>
            <p className="mt-1 text-xs text-[#788890]">
              {summary.avgLatencyMs !== null
                ? `Avg response latency: ${summary.avgLatencyMs}ms`
                : "No latency samples yet"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#A6B5BC]">
                Resolved Calls
              </span>
              <CheckCircle2 className="h-4 w-4 text-[#24C6A5]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-[#F0F5F5]">
              {summary.resolvedCalls}{" "}
              <span className="text-sm font-medium text-[#24C6A5]">
                ({summary.resolutionRate}%)
              </span>
            </p>
            <p className="mt-1 text-xs text-[#788890]">
              Resolution percentage across all calls
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#A6B5BC]">
                Calls Requiring Follow-up
              </span>
              <AlertCircle className="h-4 w-4 text-[#E5A93B]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-[#F0F5F5]">
              {summary.followUpCalls}
            </p>
            <p className="mt-1 text-xs text-[#788890]">
              Pending follow-up or escalated
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#A6B5BC]">
                Human Handoffs
              </span>
              <UserCheck className="h-4 w-4 text-[#E5A93B]" />
            </div>
            <p className="mt-2 text-2xl font-semibold text-[#F0F5F5]">
              {summary.handoffTotal}
            </p>
            <div className="mt-1 flex items-center justify-between text-xs text-[#788890]">
              <span>{summary.openHandoffs} open tickets</span>
              <Link
                href="/handoffs"
                className="inline-flex items-center gap-0.5 text-[#24C6A5] hover:underline"
              >
                Manage
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Calls Over Time</CardTitle>
            <CardDescription>
              Daily call volume vs. resolved calls from persisted records.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {callsOverTime.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-[#283745] bg-[#101820] text-center px-4">
                <BarChart3 className="h-6 w-6 text-[#788890]" />
                <p className="mt-2 text-sm font-medium text-[#F0F5F5]">
                  No call history yet
                </p>
                <p className="mt-1 text-xs text-[#A6B5BC]">
                  Complete a voice call in Live Voice Agent to populate time-series metrics.
                </p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={callsOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#283745" />
                    <XAxis dataKey="date" stroke="#A6B5BC" fontSize={12} />
                    <YAxis stroke="#A6B5BC" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#17232E",
                        borderColor: "#283745",
                        color: "#F0F5F5",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="calls"
                      stroke="#24C6A5"
                      fill="#24C6A5"
                      fillOpacity={0.2}
                      name="Total Calls"
                    />
                    <Area
                      type="monotone"
                      dataKey="resolved"
                      stroke="#38BDF8"
                      fill="#38BDF8"
                      fillOpacity={0.15}
                      name="Resolved"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Language Distribution</CardTitle>
            <CardDescription>
              Breakdown of calls by configured/detected language mode.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {languageDistribution.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-[#283745] bg-[#101820] text-center px-4">
                <p className="text-sm font-medium text-[#F0F5F5]">
                  No language data yet
                </p>
                <p className="mt-1 text-xs text-[#A6B5BC]">
                  Language distribution appears once calls are recorded.
                </p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={languageDistribution}
                      dataKey="count"
                      nameKey="language"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {languageDistribution.map((entry, idx) => (
                        <Cell
                          key={entry.language}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#17232E",
                        borderColor: "#283745",
                        color: "#F0F5F5",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-12">
          <CardHeader>
            <CardTitle>Top Customer Reasons</CardTitle>
            <CardDescription>
              Distribution of classified customer intents across completed calls.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {topReasons.length === 0 ? (
              <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed border-[#283745] bg-[#101820] text-center px-4">
                <p className="text-sm font-medium text-[#F0F5F5]">
                  No customer intent data recorded yet
                </p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topReasons}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#283745" />
                    <XAxis dataKey="label" stroke="#A6B5BC" fontSize={12} />
                    <YAxis stroke="#A6B5BC" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#17232E",
                        borderColor: "#283745",
                        color: "#F0F5F5",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      fill="#24C6A5"
                      radius={[6, 6, 0, 0]}
                      name="Calls"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
