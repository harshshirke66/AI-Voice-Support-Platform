import { create } from "zustand";
import type Vapi from "@vapi-ai/web";
import type { AgentTone, LanguageCode, ReplyLength } from "@prisma/client";

export type CallPhase =
  | "idle"
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export interface LiveTranscriptItem {
  id: string;
  role: "USER" | "ASSISTANT" | "TOOL";
  content: string;
  timestamp: string;
  latencyMs?: number;
}

export interface VoiceSettingsState {
  speed: number;
  tone: AgentTone;
  voiceId: string;
  language: LanguageCode;
  replyLength: ReplyLength;
  customInstructions: string;
}

interface VoiceSessionStore {
  vapiInstance: Vapi | null;
  activeCallDbId: string | null;
  callPhase: CallPhase;
  detectedLanguage: string;
  errorMessage: string | null;
  transcript: LiveTranscriptItem[];
  lastLatencyMs: number | null;
  startedAtMs: number | null;
  handoffNotice: string | null;
  setVapiInstance: (instance: Vapi | null) => void;
  setActiveCallDbId: (id: string | null) => void;
  setCallPhase: (phase: CallPhase) => void;
  setDetectedLanguage: (lang: string) => void;
  setErrorMessage: (msg: string | null) => void;
  setStartedAtMs: (ms: number | null) => void;
  setLastLatencyMs: (ms: number | null) => void;
  setHandoffNotice: (notice: string | null) => void;
  addTranscriptItem: (item: LiveTranscriptItem) => void;
  resetSession: () => void;
}

export const useVoiceSessionStore = create<VoiceSessionStore>((set) => ({
  vapiInstance: null,
  activeCallDbId: null,
  callPhase: "idle",
  detectedLanguage: "Auto Detect",
  errorMessage: null,
  transcript: [],
  lastLatencyMs: null,
  startedAtMs: null,
  handoffNotice: null,
  setVapiInstance: (vapiInstance) => set({ vapiInstance }),
  setActiveCallDbId: (activeCallDbId) => set({ activeCallDbId }),
  setCallPhase: (callPhase) => set({ callPhase }),
  setDetectedLanguage: (detectedLanguage) => set({ detectedLanguage }),
  setErrorMessage: (errorMessage) => set({ errorMessage }),
  setStartedAtMs: (startedAtMs) => set({ startedAtMs }),
  setLastLatencyMs: (lastLatencyMs) => set({ lastLatencyMs }),
  setHandoffNotice: (handoffNotice) => set({ handoffNotice }),
  addTranscriptItem: (item) =>
    set((state) => ({
      transcript: [...state.transcript, item],
    })),
  resetSession: () =>
    set({
      activeCallDbId: null,
      callPhase: "idle",
      errorMessage: null,
      transcript: [],
      lastLatencyMs: null,
      startedAtMs: null,
      handoffNotice: null,
    }),
}));
