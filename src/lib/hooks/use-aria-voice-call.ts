"use client";

import { useEffect, useRef, useState } from "react";
import Vapi from "@vapi-ai/web";
import { toast } from "sonner";
import { useVoiceSessionStore } from "@/lib/store/voice-session-store";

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

async function extractVapiErrorMessageAsync(err: unknown): Promise<string> {
  if (typeof Response !== "undefined" && err instanceof Response) {
    try {
      const text = await err.text();
      return `Vapi HTTP ${err.status} (${err.statusText}): ${text || "Request rejected"}`;
    } catch {
      return `Vapi HTTP ${err.status} (${err.statusText})`;
    }
  }
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err.trim()) return err;
  if (typeof err === "object" && err !== null) {
    const obj = err as Record<string, unknown>;
    if (typeof obj.errorMsg === "string" && obj.errorMsg) return obj.errorMsg;
    if (typeof obj.message === "string" && obj.message) return obj.message;
    if (typeof obj.error === "object" && obj.error !== null) {
      const inner = obj.error as Record<string, unknown>;
      if (typeof inner.message === "string" && inner.message) return inner.message;
      if (Array.isArray(inner.message)) return inner.message.join("; ");
    }
    try {
      const json = JSON.stringify(err);
      if (json && json !== "{}") return json;
    } catch {
      // ignore
    }
  }
  return "Voice provider connection error occurred. Check browser Network tab for Vapi /call/web response.";
}

export function useAriaVoiceCall() {
  const {
    vapiInstance,
    activeCallDbId,
    callPhase,
    detectedLanguage,
    errorMessage,
    transcript,
    lastLatencyMs,
    startedAtMs,
    handoffNotice,
    setVapiInstance,
    setActiveCallDbId,
    setCallPhase,
    setDetectedLanguage,
    setErrorMessage,
    setStartedAtMs,
    setLastLatencyMs,
    setHandoffNotice,
    addTranscriptItem,
    resetSession,
  } = useVoiceSessionStore();

  const [elapsedSec, setElapsedSec] = useState(0);
  const userTurnEndedAtRef = useRef<number | null>(null);
  const activeCallIdRef = useRef<string | null>(null);
  const latenciesRef = useRef<number[]>([]);
  const pendingHandoffEndRef = useRef<boolean>(false);

  useEffect(() => {
    activeCallIdRef.current = activeCallDbId;
  }, [activeCallDbId]);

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
    const startMs = useVoiceSessionStore.getState().startedAtMs;
    const durationSeconds = startMs
      ? Math.max(1, Math.round((Date.now() - startMs) / 1000))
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

  const startCall = async () => {
    setErrorMessage(null);
    setHandoffNotice(null);
    setCallPhase("connecting");
    latenciesRef.current = [];
    userTurnEndedAtRef.current = null;
    pendingHandoffEndRef.current = false;
    setElapsedSec(0);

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
        "Voice provider is not configured. Missing NEXT_PUBLIC_VAPI_PUBLIC_KEY.";
      setErrorMessage(msg);
      setCallPhase("error");
      toast.error("Voice provider key missing.");
      return;
    }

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
      if (pendingHandoffEndRef.current) {
        pendingHandoffEndRef.current = false;
        setTimeout(() => {
          try {
            vapi.stop();
          } catch {
            // ignore
          }
        }, 1200);
        return;
      }
      setCallPhase("listening");
    });

    vapi.on("message", (rawMsg: unknown) => {
      if (typeof rawMsg !== "object" || rawMsg === null) return;
      const msg = rawMsg as Record<string, unknown>;

      if (msg.type === "tool-calls") {
        const list = (msg.toolCallList ?? msg.toolCalls) as
          | Array<{ function?: { name?: string } }>
          | undefined;
        if (list?.some((t) => t.function?.name === "transfer_to_human")) {
          pendingHandoffEndRef.current = true;
          setHandoffNotice(
            "You have been connected to a human support specialist. Your conversation summary has been shared—no need to repeat your details."
          );
        }
      }

      if (msg.type === "transcript" && msg.transcriptType === "final") {
        const role = msg.role === "user" ? "USER" : "ASSISTANT";
        const content =
          typeof msg.transcript === "string" ? msg.transcript.trim() : "";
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

          if (
            /human\s+(specialist|representative|agent)\s+is\s+being\s+connected/i.test(
              content
            )
          ) {
            pendingHandoffEndRef.current = true;
            setHandoffNotice(
              "You have been connected to a human support specialist. Your conversation summary has been shared—no need to repeat your details."
            );
          }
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
      void extractVapiErrorMessageAsync(err).then((errMsg) => {
        console.warn("Vapi error:", errMsg);
        setErrorMessage(errMsg);
        setCallPhase("error");
        if (activeCallIdRef.current) {
          void finalizeCallRecord(activeCallIdRef.current, "FAILED");
        }
        setVapiInstance(null);
        toast.error(errMsg);
      });
    });

    try {
      const startedCall = config.assistantId
        ? await vapi.start(config.assistantId, {
            variableValues: {
              tone: config.settings.tone,
              language: config.settings.language,
              replyLength: config.settings.replyLength,
            },
          })
        : await vapi.start(
            config.assistantConfig as Parameters<Vapi["start"]>[0]
          );

      const vapiCallId = (startedCall as { id?: string } | null | undefined)?.id;
      if (vapiCallId && activeCallIdRef.current) {
        void fetch(`/api/calls/${activeCallIdRef.current}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ vapiCallId }),
        });
      }
    } catch (err) {
      const msg = await extractVapiErrorMessageAsync(err);
      setErrorMessage(msg);
      setCallPhase("error");
      setVapiInstance(null);
      if (activeCallIdRef.current) {
        void finalizeCallRecord(activeCallIdRef.current, "FAILED");
      }
      toast.error(msg);
    }
  };

  const endCall = () => {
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

  const isCallActive =
    callPhase === "connecting" ||
    callPhase === "listening" ||
    callPhase === "thinking" ||
    callPhase === "speaking";

  return {
    callPhase,
    isCallActive,
    detectedLanguage,
    errorMessage,
    handoffNotice,
    transcript,
    lastLatencyMs,
    elapsedSec,
    startCall,
    endCall,
    resetSession,
  };
}
