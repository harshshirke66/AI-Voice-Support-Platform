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
  Legend,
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

const PIE_COLORS = ["#3B82F6", "#10B981", "#F59E0B", "#8B5CF6"];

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
          <AlertCircle className="mx-auto h-8 w-8 text-[#EF4444]" />
          <p className="text-sm font-medium text-[#FAFAFA]">
            {error ?? "Unable to load dashboard analytics."}
          </p>
          <p className="text-xs text-[#A1A1AA]">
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
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA]">
            Manager Overview Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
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
        <Link href="/calls" className="block group">
          <Card className="h-full transition-colors group-hover:border-[#3F3F46] group-hover:bg-[#18181C]/60">
            <CardContent className="pt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#A1A1AA]">
                  Total Calls Handled
                </span>
                <PhoneCall className="h-4 w-4 text-[#FAFAFA]" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-[#FAFAFA]">
                {summary.totalCalls}
              </p>
              <div className="mt-1 flex items-center justify-between text-xs text-[#71717A]">
                <span>
                  {summary.avgLatencyMs !== null
                    ? `Avg latency: ${summary.avgLatencyMs}ms`
                    : "No latency samples yet"}
                </span>
                <span className="inline-flex items-center gap-0.5 text-[#A1A1AA] group-hover:text-[#FAFAFA]">
                  View
                  <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/calls?resolutionStatus=RESOLVED" className="block group">
          <Card className="h-full transition-colors group-hover:border-[#3F3F46] group-hover:bg-[#18181C]/60">
            <CardContent className="pt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#A1A1AA]">
                  Resolved Calls
                </span>
                <CheckCircle2 className="h-4 w-4 text-[#4ADE80]" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-[#FAFAFA]">
                {summary.resolvedCalls}{" "}
                <span className="text-sm font-medium text-[#4ADE80]">
                  ({summary.resolutionRate}%)
                </span>
              </p>
              <div className="mt-1 flex items-center justify-between text-xs text-[#71717A]">
                <span>Resolution rate across calls</span>
                <span className="inline-flex items-center gap-0.5 text-[#A1A1AA] group-hover:text-[#FAFAFA]">
                  Filter
                  <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link
          href="/calls?resolutionStatus=PENDING_FOLLOW_UP"
          className="block group"
        >
          <Card className="h-full transition-colors group-hover:border-[#3F3F46] group-hover:bg-[#18181C]/60">
            <CardContent className="pt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#A1A1AA]">
                  Calls Requiring Follow-up
                </span>
                <AlertCircle className="h-4 w-4 text-[#F59E0B]" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-[#FAFAFA]">
                {summary.followUpCalls}
              </p>
              <div className="mt-1 flex items-center justify-between text-xs text-[#71717A]">
                <span>Pending follow-up or escalated</span>
                <span className="inline-flex items-center gap-0.5 text-[#A1A1AA] group-hover:text-[#FAFAFA]">
                  Filter
                  <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/handoffs" className="block group">
          <Card className="h-full transition-colors group-hover:border-[#3F3F46] group-hover:bg-[#18181C]/60">
            <CardContent className="pt-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#A1A1AA]">
                  Human Handoffs
                </span>
                <UserCheck className="h-4 w-4 text-[#F59E0B]" />
              </div>
              <p className="mt-2 text-2xl font-semibold text-[#FAFAFA]">
                {summary.handoffTotal}
              </p>
              <div className="mt-1 flex items-center justify-between text-xs text-[#71717A]">
                <span>{summary.openHandoffs} open tickets</span>
                <span className="inline-flex items-center gap-0.5 text-[#A1A1AA] group-hover:text-[#FAFAFA]">
                  Manage
                  <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </CardContent>
          </Card>
        </Link>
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
              <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-[#27272A] bg-[#09090B] text-center px-4">
                <BarChart3 className="h-6 w-6 text-[#71717A]" />
                <p className="mt-2 text-sm font-medium text-[#FAFAFA]">
                  No call history yet
                </p>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Complete a voice call in Live Voice Agent to populate time-series metrics.
                </p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={callsOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                    <XAxis dataKey="date" stroke="#A1A1AA" fontSize={12} />
                    <YAxis stroke="#A1A1AA" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#111114",
                        borderColor: "#27272A",
                        color: "#FAFAFA",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="calls"
                      stroke="#3B82F6"
                      fill="#3B82F6"
                      fillOpacity={0.2}
                      name="Total Calls"
                    />
                    <Area
                      type="monotone"
                      dataKey="resolved"
                      stroke="#10B981"
                      fill="#10B981"
                      fillOpacity={0.18}
                      name="Resolved"
                    />
                    <Legend wrapperStyle={{ fontSize: "12px", color: "#A1A1AA" }} />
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
              <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-[#27272A] bg-[#09090B] text-center px-4">
                <p className="text-sm font-medium text-[#FAFAFA]">
                  No language data yet
                </p>
                <p className="mt-1 text-xs text-[#A1A1AA]">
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
                        backgroundColor: "#111114",
                        borderColor: "#27272A",
                        color: "#FAFAFA",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px", color: "#A1A1AA" }} />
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
              <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed border-[#27272A] bg-[#09090B] text-center px-4">
                <p className="text-sm font-medium text-[#FAFAFA]">
                  No customer intent data recorded yet
                </p>
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topReasons}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                    <XAxis dataKey="label" stroke="#A1A1AA" fontSize={12} />
                    <YAxis stroke="#A1A1AA" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      cursor={{ fill: "rgba(255, 255, 255, 0.04)" }}
                      contentStyle={{
                        backgroundColor: "#111114",
                        borderColor: "#27272A",
                        color: "#FAFAFA",
                      }}
                    />
                    <Bar
                      dataKey="count"
                      fill="#3B82F6"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={52}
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
