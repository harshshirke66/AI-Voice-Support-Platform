"use client";

import React, { useEffect, useRef, useState } from "react";
import Vapi from "@vapi-ai/web";
import { toast } from "sonner";
import {
  Mic,
  PhoneOff,
  Radio,
  Sparkles,
  AlertTriangle,
  Clock,
  Globe,
  Loader2,
  Sliders,
} from "lucide-react";
import {
  useVoiceSessionStore,
  type CallPhase,
} from "@/lib/store/voice-session-store";
import { DemoHelperPanel } from "@/components/voice/demo-helper-panel";
import { VoiceControlPanel } from "@/components/voice/voice-control-panel";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface VapiConfigResponse {
  publicKey: string | null;
  assistantId: string | null;
  settings: {
    speed: number;
    tone: string;
    voiceId: string;
    language: string;
    replyLength: string;
    customInstructions: string;
  };
  assistantConfig: Record<string, unknown>;
}

const PHASE_META: Record<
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

export default function LiveVoiceAgentPage() {
  const {
    vapiInstance,
    activeCallDbId,
    callPhase,
    detectedLanguage,
    errorMessage,
    transcript,
    lastLatencyMs,
    startedAtMs,
    setVapiInstance,
    setActiveCallDbId,
    setCallPhase,
    setDetectedLanguage,
    setErrorMessage,
    setStartedAtMs,
    setLastLatencyMs,
    addTranscriptItem,
    resetSession,
  } = useVoiceSessionStore();

  const [showControls, setShowControls] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const userTurnEndedAtRef = useRef<number | null>(null);
  const activeCallIdRef = useRef<string | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const latenciesRef = useRef<number[]>([]);

  useEffect(() => {
    activeCallIdRef.current = activeCallDbId;
  }, [activeCallDbId]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  useEffect(() => {
    if (!startedAtMs || callPhase === "idle" || callPhase === "error") {
      return;
    }
    const timer = setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startedAtMs) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [startedAtMs, callPhase]);

  const persistTranscriptMessage = async (
    callId: string,
    role: "USER" | "ASSISTANT" | "TOOL",
    content: string,
    latencyMs?: number
  ) => {
    try {
      await fetch(`/api/calls/${callId}/transcript`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, content, latencyMs }),
      });
    } catch (err) {
      console.error("Failed to persist transcript message:", err);
    }
  };

  const finalizeCallRecord = async (
    callId: string,
    status: "COMPLETED" | "FAILED" | "INTERRUPTED"
  ) => {
    const durationSeconds = startedAtMs
      ? Math.max(1, Math.round((Date.now() - startedAtMs) / 1000))
      : 0;
    const latencies = latenciesRef.current;
    const avgLatencyMs =
      latencies.length > 0
        ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length)
        : undefined;

    const currentTranscript = useVoiceSessionStore.getState().transcript;
    const summaryText =
      currentTranscript.length > 0
        ? `Voice session (${currentTranscript.length} messages). Latest topic: ${currentTranscript[currentTranscript.length - 1].content.slice(0, 180)}`
        : "Call ended without recorded transcript.";

    try {
      await fetch(`/api/calls/${callId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          durationSeconds,
          avgLatencyMs,
          resolutionStatus: status === "COMPLETED" ? "RESOLVED" : "UNRESOLVED",
          summary: summaryText,
          endedAt: new Date().toISOString(),
        }),
      });
    } catch (err) {
      console.error("Failed to finalize call record:", err);
    }
  };

  const handleStartCall = async () => {
    setErrorMessage(null);
    setCallPhase("connecting");
    latenciesRef.current = [];
    userTurnEndedAtRef.current = null;
    setElapsedSec(0);

    // 1. Verify microphone access first
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch (err) {
      const msg =
        err instanceof Error
          ? `Microphone permission denied or unavailable: ${err.message}`
          : "Microphone access is required to speak with Aria.";
      setErrorMessage(msg);
      setCallPhase("error");
      toast.error(msg);
      return;
    }

    // 2. Fetch server-side Vapi configuration + latest persisted AgentSettings
    let config: VapiConfigResponse;
    try {
      const res = await fetch("/api/vapi/config", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load voice configuration.");
      config = (await res.json()) as VapiConfigResponse;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to contact backend.";
      setErrorMessage(msg);
      setCallPhase("error");
      toast.error(msg);
      return;
    }

    if (!config.publicKey) {
      const msg =
        "NEXT_PUBLIC_VAPI_PUBLIC_KEY is not configured. Add your Vapi Public Key to .env to start real-time voice calls.";
      setErrorMessage(msg);
      setCallPhase("error");
      toast.error("Vapi Public Key missing.");
      return;
    }

    // 3. Create persistent Call record in PostgreSQL
    let callDbId: string | null = null;
    try {
      const createRes = await fetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: config.settings.language,
          voiceSettingsSnapshot: config.settings,
        }),
      });
      if (createRes.ok) {
        const created = (await createRes.json()) as { call: { id: string } };
        callDbId = created.call.id;
        setActiveCallDbId(callDbId);
        activeCallIdRef.current = callDbId;
      }
    } catch (err) {
      console.error("Could not create Call record:", err);
    }

    // 4. Initialize Vapi Web SDK
    const vapi = new Vapi(config.publicKey);
    setVapiInstance(vapi);
    setDetectedLanguage(config.settings.language);

    vapi.on("call-start", () => {
      setStartedAtMs(Date.now());
      setCallPhase("listening");
      toast.success("Connected to Aria.");
    });

    vapi.on("call-end", () => {
      if (activeCallIdRef.current) {
        void finalizeCallRecord(activeCallIdRef.current, "COMPLETED");
      }
      setVapiInstance(null);
      setCallPhase("idle");
      toast.info("Call ended.");
    });

    vapi.on("speech-start", () => {
      if (userTurnEndedAtRef.current) {
        const latency = Date.now() - userTurnEndedAtRef.current;
        if (latency > 0 && latency < 15000) {
          setLastLatencyMs(latency);
          latenciesRef.current.push(latency);
        }
        userTurnEndedAtRef.current = null;
      }
      setCallPhase("speaking");
    });

    vapi.on("speech-end", () => {
      setCallPhase("listening");
    });

    vapi.on("message", (rawMsg: unknown) => {
      if (typeof rawMsg !== "object" || rawMsg === null) return;
      const msg = rawMsg as Record<string, unknown>;

      if (msg.type === "transcript" && msg.transcriptType === "final") {
        const role = msg.role === "user" ? "USER" : "ASSISTANT";
        const content = typeof msg.transcript === "string" ? msg.transcript.trim() : "";
        if (!content) return;

        let latencyMs: number | undefined;
        if (role === "USER") {
          userTurnEndedAtRef.current = Date.now();
          setCallPhase("thinking");
        } else if (role === "ASSISTANT" && userTurnEndedAtRef.current) {
          latencyMs = Date.now() - userTurnEndedAtRef.current;
          if (latencyMs > 0 && latencyMs < 15000) {
            setLastLatencyMs(latencyMs);
            latenciesRef.current.push(latencyMs);
          }
          userTurnEndedAtRef.current = null;
        }

        addTranscriptItem({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          role,
          content,
          timestamp: new Date().toISOString(),
          latencyMs,
        });

        if (activeCallIdRef.current) {
          void persistTranscriptMessage(
            activeCallIdRef.current,
            role,
            content,
            latencyMs
          );
        }
      }
    });

    vapi.on("error", (err: unknown) => {
      console.error("Vapi error:", err);
      const errMsg =
        err instanceof Error
          ? err.message
          : "Voice provider connection error occurred.";
      setErrorMessage(errMsg);
      setCallPhase("error");
      if (activeCallIdRef.current) {
        void finalizeCallRecord(activeCallIdRef.current, "FAILED");
      }
      setVapiInstance(null);
      toast.error(errMsg);
    });

    try {
      if (config.assistantId) {
        await vapi.start(config.assistantId, {
          variableValues: {
            tone: config.settings.tone,
            language: config.settings.language,
            replyLength: config.settings.replyLength,
          },
        });
      } else {
        await vapi.start(
          config.assistantConfig as Parameters<Vapi["start"]>[0]
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Unable to start Vapi voice session.";
      setErrorMessage(msg);
      setCallPhase("error");
      setVapiInstance(null);
      if (activeCallIdRef.current) {
        void finalizeCallRecord(activeCallIdRef.current, "FAILED");
      }
      toast.error(msg);
    }
  };

  const handleEndCall = () => {
    try {
      vapiInstance?.stop();
    } catch (err) {
      console.error("Error stopping Vapi call:", err);
    }
    if (activeCallIdRef.current) {
      void finalizeCallRecord(activeCallIdRef.current, "COMPLETED");
    }
    setVapiInstance(null);
    setCallPhase("idle");
  };

  const phaseMeta = PHASE_META[callPhase];
  const isCallActive =
    callPhase === "connecting" ||
    callPhase === "listening" ||
    callPhase === "thinking" ||
    callPhase === "speaking";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F0F5F5]">
            Live AI Voice Agent
          </h1>
          <p className="mt-1 text-sm text-[#A6B5BC]">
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
        {/* Left: Voice Console & Live Transcript */}
        <div className="lg:col-span-7 space-y-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#24C6A5]/15 border border-[#24C6A5]/30 text-[#24C6A5]">
                  <Sparkles className="h-5 w-5" />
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
              {/* Telemetry Strip */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-[#283745] bg-[#101820] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A6B5BC]">
                    <Globe className="h-3.5 w-3.5 text-[#24C6A5]" />
                    Language
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#F0F5F5]">
                    {detectedLanguage}
                  </p>
                </div>
                <div className="rounded-lg border border-[#283745] bg-[#101820] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A6B5BC]">
                    <Clock className="h-3.5 w-3.5 text-[#24C6A5]" />
                    Last Latency
                  </div>
                  <p className="mt-1 font-mono text-sm font-medium text-[#F0F5F5]">
                    {lastLatencyMs !== null ? `${lastLatencyMs} ms` : "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-[#283745] bg-[#101820] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#A6B5BC]">
                    <Radio className="h-3.5 w-3.5 text-[#24C6A5]" />
                    Duration
                  </div>
                  <p className="mt-1 font-mono text-sm font-medium text-[#F0F5F5]">
                    {Math.floor(elapsedSec / 60)}:
                    {String(elapsedSec % 60).padStart(2, "0")}
                  </p>
                </div>
              </div>

              {/* Error Banner */}
              {errorMessage && (
                <div className="flex items-start gap-3 rounded-lg border border-[#E05252]/40 bg-[#E05252]/10 p-3.5 text-xs text-[#F0F5F5]">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#E05252] mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-medium text-[#E05252]">
                      Voice Session Error
                    </p>
                    <p className="text-[#A6B5BC]">{errorMessage}</p>
                  </div>
                </div>
              )}

              {/* Call Controls */}
              <div className="flex flex-wrap items-center gap-3">
                {!isCallActive ? (
                  <Button
                    type="button"
                    size="lg"
                    onClick={handleStartCall}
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
                    onClick={handleEndCall}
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

          {/* Live Transcript */}
          <Card>
            <CardHeader>
              <CardTitle>Live Transcript</CardTitle>
              <CardDescription>
                Real-time speech-to-text messages and response latency per turn.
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
                    Click &ldquo;Start Call with Aria&rdquo; and grant microphone access to begin speaking.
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
                          {item.role === "USER" ? "Customer" : "Aria"}
                        </Badge>
                        <div className="flex items-center gap-2 text-[11px] text-[#788890] font-mono">
                          {item.latencyMs !== undefined && (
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
                      <p className="text-[#F0F5F5] leading-relaxed">
                        {item.content}
                      </p>
                    </div>
                  ))}
                  <div ref={transcriptEndRef} />
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Demo Helper Panel */}
        <div className="lg:col-span-5">
          <DemoHelperPanel />
        </div>
      </div>
    </div>
  );
}
