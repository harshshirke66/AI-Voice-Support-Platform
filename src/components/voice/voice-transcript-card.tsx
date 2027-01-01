"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Mic } from "lucide-react";
import type { CallPhase, LiveTranscriptItem } from "@/lib/store/voice-session-store";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const CALL_PHASE_META: Record<
  CallPhase,
  { label: string; colorClass: string; dotClass: string }
> = {
  idle: {
    label: "Ready to Call",
    colorClass: "text-[#A1A1AA] border-[#27272A] bg-[#18181C]",
    dotClass: "bg-[#71717A]",
  },
  connecting: {
    label: "Connecting...",
    colorClass: "text-[#FBBF24] border-[#F59E0B]/30 bg-[#F59E0B]/10",
    dotClass: "bg-[#F59E0B] animate-pulse",
  },
  listening: {
    label: "Listening",
    colorClass: "text-[#4ADE80] border-[#22C55E]/30 bg-[#22C55E]/10",
    dotClass: "bg-[#22C55E] animate-pulse",
  },
  thinking: {
    label: "Thinking...",
    colorClass: "text-[#FAFAFA] border-[#3F3F46] bg-[#18181C]",
    dotClass: "bg-[#FAFAFA] animate-pulse",
  },
  speaking: {
    label: "Aria Speaking",
    colorClass: "text-[#4ADE80] border-[#22C55E]/35 bg-[#22C55E]/15",
    dotClass: "bg-[#22C55E] animate-ping",
  },
  error: {
    label: "Connection Error",
    colorClass: "text-[#F87171] border-[#EF4444]/30 bg-[#EF4444]/10",
    dotClass: "bg-[#EF4444]",
  },
};

export function VoiceTranscriptCard({
  transcript,
  showLatency = true,
  emptySubtitle = 'Click "Start Call" and grant microphone access to begin speaking.',
}: {
  transcript: LiveTranscriptItem[];
  showLatency?: boolean;
  emptySubtitle?: string;
}) {
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  // Merge consecutive chunks from the same speaker so the transcript reads cleanly
  const groupedMessages = useMemo(() => {
    const groups: LiveTranscriptItem[] = [];
    for (const item of transcript) {
      const prev = groups[groups.length - 1];
      if (prev && prev.role === item.role) {
        prev.content = `${prev.content} ${item.content}`.trim();
        prev.timestamp = item.timestamp;
        if (item.latencyMs !== undefined) {
          prev.latencyMs = item.latencyMs;
        }
      } else {
        groups.push({ ...item });
      }
    }
    return groups;
  }, [transcript]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [groupedMessages]);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Live Transcript</CardTitle>
            <CardDescription>
              Real-time conversation log between you and Aria.
            </CardDescription>
          </div>
          {groupedMessages.length > 0 && (
            <span className="text-xs font-mono text-[#71717A]">
              {groupedMessages.length} {groupedMessages.length === 1 ? "turn" : "turns"}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] sm:h-[380px] overflow-y-auto rounded-lg border border-[#27272A] bg-[#09090B] p-3 sm:p-4">
          {groupedMessages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center px-4">
              <Mic className="h-6 w-6 text-[#71717A]" />
              <p className="mt-2.5 text-sm font-medium text-[#FAFAFA]">
                No active conversation yet
              </p>
              <p className="mt-1 text-xs text-[#A1A1AA] max-w-sm">
                {emptySubtitle}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#27272A]/60">
              {groupedMessages.map((item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={cn(
                        "text-xs font-semibold tracking-wide",
                        item.role === "USER" ? "text-[#A1A1AA]" : "text-[#FAFAFA]"
                      )}
                    >
                      {item.role === "USER" ? "You" : "Aria"}
                    </span>
                    <div className="flex items-center gap-2 text-[11px] font-mono text-[#71717A]">
                      {showLatency && item.latencyMs !== undefined && (
                        <span className="text-[#4ADE80]">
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
                  <p className="text-sm text-[#E4E4E7] leading-relaxed">
                    {item.content}
                  </p>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
