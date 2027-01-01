"use client";

import React, { useState } from "react";
import {
  Mic,
  PhoneOff,
  Radio,
  AlertTriangle,
  Clock,
  Globe,
  Loader2,
  Sliders,
} from "lucide-react";
import { useAriaVoiceCall } from "@/lib/hooks/use-aria-voice-call";
import { DemoHelperPanel } from "@/components/voice/demo-helper-panel";
import { VoiceControlPanel } from "@/components/voice/voice-control-panel";
import {
  CALL_PHASE_META,
  VoiceTranscriptCard,
} from "@/components/voice/voice-transcript-card";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function LiveVoiceAgentPage() {
  const {
    callPhase,
    isCallActive,
    detectedLanguage,
    errorMessage,
    transcript,
    lastLatencyMs,
    elapsedSec,
    startCall,
    endCall,
    resetSession,
  } = useAriaVoiceCall();

  const [showControls, setShowControls] = useState(false);
  const phaseMeta = CALL_PHASE_META[callPhase];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA]">
            Live AI Voice Agent
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Speak naturally with Aria in English, Hindi, or Hinglish with real-time tool execution.
          </p>
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setShowControls((v) => !v)}
        >
          <Sliders className="h-4 w-4" />
          {showControls ? "Hide Voice Controls" : "Live Voice Controls"}
        </Button>
      </div>

      {showControls && <VoiceControlPanel compact />}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#18181C] border border-[#27272A] text-[#FAFAFA]">
                  <Mic className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-base">Aria Voice Console</CardTitle>
                  <CardDescription>
                    Continuous WebRTC voice • Noise-resilient • Auto language detection
                  </CardDescription>
                </div>
              </div>

              <span
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
                  phaseMeta.colorClass
                )}
              >
                <span className={cn("h-2 w-2 rounded-full", phaseMeta.dotClass)} />
                {phaseMeta.label}
              </span>
            </CardHeader>

            <CardContent className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A1A1AA]">
                    <Globe className="h-3.5 w-3.5 text-[#FAFAFA]" />
                    Language
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#FAFAFA]">
                    {detectedLanguage}
                  </p>
                </div>
                <div className="rounded-lg border border-[#27272A] bg-[#09090B] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A1A1AA]">
                    <Clock className="h-3.5 w-3.5 text-[#FAFAFA]" />
                    Last Latency
                  </div>
                  <p className="mt-1 font-mono text-sm font-medium text-[#FAFAFA]">
                    {lastLatencyMs !== null ? `${lastLatencyMs} ms` : "—"}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1 rounded-lg border border-[#27272A] bg-[#09090B] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A1A1AA]">
                    <Radio className="h-3.5 w-3.5 text-[#FAFAFA]" />
                    Duration
                  </div>
                  <p className="mt-1 font-mono text-sm font-medium text-[#FAFAFA]">
                    {Math.floor(elapsedSec / 60)}:
                    {String(elapsedSec % 60).padStart(2, "0")}
                  </p>
                </div>
              </div>

              {errorMessage && (
                <div className="flex items-start gap-3 rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/10 p-3.5 text-xs text-[#FAFAFA]">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#F87171] mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-medium text-[#F87171]">
                      Voice Session Error
                    </p>
                    <p className="text-[#A1A1AA]">{errorMessage}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {!isCallActive ? (
                  <Button
                    type="button"
                    size="lg"
                    onClick={startCall}
                    className="flex-1 sm:flex-none"
                  >
                    <Mic className="h-4 w-4" />
                    Start Call with Aria
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="destructive"
                    size="lg"
                    onClick={endCall}
                    className="flex-1 sm:flex-none"
                  >
                    {callPhase === "connecting" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <PhoneOff className="h-4 w-4" />
                    )}
                    End Call
                  </Button>
                )}

                {transcript.length > 0 && !isCallActive && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={resetSession}
                  >
                    Clear Transcript
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <VoiceTranscriptCard transcript={transcript} showLatency />
        </div>

        <div className="lg:col-span-5">
          <DemoHelperPanel />
        </div>
      </div>
    </div>
  );
}
