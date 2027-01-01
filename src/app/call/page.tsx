"use client";

import React from "react";
import {
  Mic,
  PhoneOff,
  Sparkles,
  AlertTriangle,
  Globe,
  Clock,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useAriaVoiceCall } from "@/lib/hooks/use-aria-voice-call";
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

export default function CustomerCallPage() {
  const {
    callPhase,
    isCallActive,
    detectedLanguage,
    errorMessage,
    handoffNotice,
    transcript,
    elapsedSec,
    startCall,
    endCall,
    resetSession,
  } = useAriaVoiceCall();

  const phaseMeta = CALL_PHASE_META[callPhase];

  return (
    <div className="min-h-screen bg-[#101820] text-[#F0F5F5] flex flex-col">
      {/* Standalone Aura Skincare Customer Header — No Manager Sidebar or Nav */}
      <header className="border-b border-[#283745] bg-[#17232E]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#24C6A5]/15 border border-[#24C6A5]/30 text-[#24C6A5]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-[#F0F5F5]">
                Aura Skincare Support
              </h1>
              <p className="text-xs text-[#A6B5BC]">
                Aria — AI Customer Support Voice Assistant
              </p>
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
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Speak with Aria
            </CardTitle>
            <CardDescription>
              Ask about your Aura Skincare order status, cancellations, shipping, returns, or product support in English, Hindi, or Hinglish.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-lg border border-[#283745] bg-[#101820] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-[#A6B5BC]">
                  <Globe className="h-3.5 w-3.5 text-[#24C6A5]" />
                  Language Support
                </div>
                <p className="mt-1 text-sm font-medium text-[#F0F5F5]">
                  {detectedLanguage === "AUTO"
                    ? "EN / HI / Hinglish"
                    : detectedLanguage}
                </p>
              </div>

              <div className="rounded-lg border border-[#283745] bg-[#101820] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-[#A6B5BC]">
                  <Clock className="h-3.5 w-3.5 text-[#24C6A5]" />
                  Call Duration
                </div>
                <p className="mt-1 font-mono text-sm font-medium text-[#F0F5F5]">
                  {Math.floor(elapsedSec / 60)}:
                  {String(elapsedSec % 60).padStart(2, "0")}
                </p>
              </div>

              <div className="col-span-2 sm:col-span-1 rounded-lg border border-[#283745] bg-[#101820] p-3">
                <div className="flex items-center gap-1.5 text-[11px] text-[#A6B5BC]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#24C6A5]" />
                  Verification
                </div>
                <p className="mt-1 text-xs text-[#A6B5BC]">
                  Keep Order ID &amp; last 4 phone digits handy
                </p>
              </div>
            </div>

            {handoffNotice && (
              <div className="flex items-start gap-3 rounded-lg border border-[#24C6A5]/40 bg-[#24C6A5]/10 p-3.5 text-xs text-[#F0F5F5]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#24C6A5] mt-0.5" />
                <div className="space-y-1">
                  <p className="font-medium text-[#24C6A5]">
                    Human Support Handoff Created
                  </p>
                  <p className="text-[#A6B5BC]">{handoffNotice}</p>
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="flex items-start gap-3 rounded-lg border border-[#E05252]/40 bg-[#E05252]/10 p-3.5 text-xs text-[#F0F5F5]">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#E05252] mt-0.5" />
                <div className="space-y-1">
                  <p className="font-medium text-[#E05252]">
                    Unable to Connect Call
                  </p>
                  <p className="text-[#A6B5BC]">{errorMessage}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {!isCallActive ? (
                <Button
                  type="button"
                  size="lg"
                  onClick={startCall}
                  className="w-full sm:w-auto"
                >
                  <Mic className="h-4 w-4" />
                  Start Call
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="destructive"
                  size="lg"
                  onClick={endCall}
                  className="w-full sm:w-auto"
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

        <VoiceTranscriptCard
          transcript={transcript}
          showLatency={false}
          emptySubtitle='Click "Start Call" and allow microphone access to speak naturally with Aria.'
        />
      </main>
    </div>
  );
}
