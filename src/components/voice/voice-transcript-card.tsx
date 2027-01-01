"use client";

import React, { useEffect, useRef } from "react";
import { Mic } from "lucide-react";
import type { CallPhase, LiveTranscriptItem } from "@/lib/store/voice-session-store";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const CALL_PHASE_META: Record<
  CallPhase,
  { label: string; colorClass: string; dotClass: string }
> = {
  idle: {
    label: "Ready to Call",
    colorClass: "text-[#A6B5BC] border-[#283745] bg-[#202D38]",
    dotClass: "bg-[#788890]",
  },
  connecting: {
    label: "Connecting...",
    colorClass: "text-[#E5A93B] border-[#E5A93B]/30 bg-[#E5A93B]/15",
    dotClass: "bg-[#E5A93B] animate-pulse",
  },
  listening: {
    label: "Listening",
    colorClass: "text-[#24C6A5] border-[#24C6A5]/30 bg-[#24C6A5]/15",
    dotClass: "bg-[#24C6A5] animate-pulse",
  },
  thinking: {
    label: "Thinking...",
    colorClass: "text-sky-300 border-sky-500/30 bg-sky-500/15",
    dotClass: "bg-sky-400 animate-pulse",
  },
  speaking: {
    label: "Aria Speaking",
    colorClass: "text-[#24C6A5] border-[#24C6A5]/40 bg-[#24C6A5]/20",
    dotClass: "bg-[#24C6A5] animate-ping",
  },
  error: {
    label: "Connection Error",
    colorClass: "text-[#E05252] border-[#E05252]/30 bg-[#E05252]/15",
    dotClass: "bg-[#E05252]",
  },
};

export function VoiceTranscriptCard({
  transcript,
  showLatency = true,
  emptySubtitle = 'Click "Start Call with Aria" and grant microphone access to begin speaking.',
}: {
  transcript: LiveTranscriptItem[];
  showLatency?: boolean;
  emptySubtitle?: string;
}) {
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Live Transcript</CardTitle>
        <CardDescription>
          Real-time conversation transcript between you and Aria.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {transcript.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#283745] bg-[#101820] py-12 text-center px-4">
            <Mic className="h-7 w-7 text-[#788890]" />
            <p className="mt-2 text-sm font-medium text-[#F0F5F5]">
              No active conversation yet
            </p>
            <p className="mt-1 text-xs text-[#A6B5BC] max-w-sm">
              {emptySubtitle}
            </p>
          </div>
        ) : (
          <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
            {transcript.map((item) => (
              <div
                key={item.id}
                className={cn(
                  "rounded-lg border p-3 text-sm",
                  item.role === "USER"
                    ? "border-[#283745] bg-[#202D38] ml-6"
                    : "border-[#24C6A5]/25 bg-[#101820] mr-6"
                )}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Badge
                    variant={item.role === "USER" ? "secondary" : "default"}
                  >
                    {item.role === "USER" ? "You" : "Aria"}
                  </Badge>
                  <div className="flex items-center gap-2 text-[11px] text-[#788890] font-mono">
                    {showLatency && item.latencyMs !== undefined && (
                      <span className="text-[#24C6A5]">
                        {item.latencyMs}ms
                      </span>
                    )}
                    <span>
                      {new Date(item.timestamp).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
                <p className="text-[#F0F5F5] leading-relaxed">{item.content}</p>
              </div>
            ))}
            <div ref={transcriptEndRef} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
