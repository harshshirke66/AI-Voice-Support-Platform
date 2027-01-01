"use client";

import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Volume2,
  RotateCcw,
  Save,
  Radio,
  Clock,
  ShieldCheck,
  Loader2,
  Check,
} from "lucide-react";
import { VOICE_OPTIONS } from "@/lib/constants/voices";
import { useVoiceSessionStore, type VoiceSettingsState } from "@/lib/store/voice-session-store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const TONE_OPTIONS: Array<{
  value: VoiceSettingsState["tone"];
  label: string;
  desc: string;
}> = [
  { value: "FRIENDLY", label: "Friendly", desc: "Warm, upbeat & conversational" },
  { value: "FORMAL", label: "Formal", desc: "Crisp, polite & businesslike" },
  { value: "EMPATHETIC", label: "Empathetic", desc: "Reassuring & emotionally attuned" },
];

const LANGUAGE_OPTIONS: Array<{
  value: VoiceSettingsState["language"];
  label: string;
}> = [
  { value: "AUTO", label: "Auto Detect" },
  { value: "EN", label: "English" },
  { value: "HI", label: "Hindi" },
  { value: "HINGLISH", label: "Hinglish" },
];

const LENGTH_OPTIONS: Array<{
  value: VoiceSettingsState["replyLength"];
  label: string;
  desc: string;
}> = [
  { value: "SHORT", label: "Short", desc: "1–3 concise sentences" },
  { value: "DETAILED", label: "Detailed", desc: "Full policy walkthrough" },
];

export function VoiceControlPanel({ compact = false }: { compact?: boolean }) {
  const [settings, setSettings] = useState<VoiceSettingsState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const { vapiInstance, callPhase } = useVoiceSessionStore();
  const isCallActive =
    vapiInstance !== null && callPhase !== "idle" && callPhase !== "error";

  useEffect(() => {
    let active = true;
    fetch("/api/settings")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load voice settings");
        return res.json();
      })
      .then((data: { settings: VoiceSettingsState }) => {
        if (active) {
          setSettings({
            speed: data.settings.speed,
            tone: data.settings.tone,
            voiceId: data.settings.voiceId,
            language: data.settings.language,
            replyLength: data.settings.replyLength,
            customInstructions: data.settings.customInstructions ?? "",
          });
        }
      })
      .catch((err) => {
        console.error(err);
        toast.error("Could not load voice control settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const pushLiveUpdateToCall = (next: VoiceSettingsState) => {
    if (!isCallActive || !vapiInstance) return;
    try {
      vapiInstance.send({
        type: "add-message",
        message: {
          role: "system",
          content: [
            `RUNTIME SETTINGS UPDATE (apply starting on your very next reply; never override Aura brand policies):`,
            `- Tone: ${next.tone}`,
            `- Language preference: ${next.language}`,
            `- Reply length: ${next.replyLength}`,
            next.customInstructions.trim()
              ? `- Manager custom instructions: ${next.customInstructions.trim()}`
              : `- Manager custom instructions: None`,
          ].join("\n"),
        },
        triggerResponseEnabled: false,
      });
      toast.success("Live tone, language, and instructions pushed to active call.");
    } catch (err) {
      console.error("Failed to push live update:", err);
      toast.error("Saved to database, but failed to push live update to active call.");
    }
  };

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save settings");
      }

      setSettings({
        speed: data.settings.speed,
        tone: data.settings.tone,
        voiceId: data.settings.voiceId,
        language: data.settings.language,
        replyLength: data.settings.replyLength,
        customInstructions: data.settings.customInstructions ?? "",
      });

      if (data.blockedPatternsFound?.length > 0) {
        toast.warning(
          "Policy-override phrases in Custom Instructions were neutralized to protect Aura brand rules."
        );
      } else {
        toast.success("Voice settings saved.");
      }

      pushLiveUpdateToCall(data.settings);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    try {
      const res = await fetch("/api/settings", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reset failed");
      setSettings({
        speed: data.settings.speed,
        tone: data.settings.tone,
        voiceId: data.settings.voiceId,
        language: data.settings.language,
        replyLength: data.settings.replyLength,
        customInstructions: data.settings.customInstructions ?? "",
      });
      toast.success("Voice settings reset to defaults.");
      pushLiveUpdateToCall(data.settings);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reset settings");
    } finally {
      setResetting(false);
    }
  };

  const handlePreviewVoice = async (voiceId: string) => {
    if (!settings) return;
    setPreviewingVoiceId(voiceId);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    try {
      const res = await fetch("/api/voice/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voiceId, speed: settings.speed }),
      });

      const contentType = res.headers.get("content-type") ?? "";
      if (contentType.includes("audio/mpeg")) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          setPreviewingVoiceId(null);
          URL.revokeObjectURL(url);
        };
        audio.onerror = () => {
          setPreviewingVoiceId(null);
          URL.revokeObjectURL(url);
        };
        await audio.play();
        return;
      }

      const data = (await res.json()) as {
        mode?: string;
        text?: string;
        speed?: number;
        gender?: "female" | "male";
        pitch?: number;
      };

      if (
        data.mode === "browser-tts" &&
        data.text &&
        typeof window !== "undefined" &&
        "speechSynthesis" in window
      ) {
        const utterance = new SpeechSynthesisUtterance(data.text);
        utterance.rate = data.speed ?? settings.speed;
        utterance.pitch = data.pitch ?? 1.0;

        const voices = window.speechSynthesis.getVoices();
        const femalePattern =
          /female|zira|heera|neerja|aria|jenny|sonia|samantha|victoria|karen|moira|tessa|hazel|susan|eva/i;
        const malePattern =
          /male|david|prabhat|ravi|mark|guy|ryan|daniel|george|alex|fred/i;

        const matchedVoice =
          data.gender === "male"
            ? voices.find(
                (v) => v.lang.startsWith("en") && malePattern.test(v.name)
              ) ?? voices.find((v) => malePattern.test(v.name))
            : voices.find(
                (v) => v.lang.startsWith("en") && femalePattern.test(v.name)
              ) ?? voices.find((v) => femalePattern.test(v.name));

        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        utterance.onend = () => setPreviewingVoiceId(null);
        utterance.onerror = () => setPreviewingVoiceId(null);
        window.speechSynthesis.speak(utterance);
      } else {
        setPreviewingVoiceId(null);
        toast.error("Voice preview is unavailable in this browser.");
      }
    } catch (err) {
      console.error(err);
      setPreviewingVoiceId(null);
      toast.error("Could not play voice preview.");
    }
  };

  if (loading || !settings) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>Voice & Delivery Controls</CardTitle>
            <CardDescription>
              Configure Aria&apos;s speaking speed, voice profile, tone, language, and promotional instructions.
            </CardDescription>
          </div>
          {isCallActive && (
            <Badge variant="default" className="shrink-0 gap-1.5">
              <Radio className="h-3 w-3 animate-pulse" />
              Call Active
            </Badge>
          )}
        </CardHeader>
        <CardContent className={cn("space-y-6", compact && "space-y-4")}>
          {/* Speed Slider */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="voice-speed"
                  className="text-sm font-medium text-[#FAFAFA]"
                >
                  Speaking Speed
                </label>
                <Badge variant="secondary" className="gap-1 text-[11px]">
                  <Clock className="h-3 w-3" />
                  Applies from next call
                </Badge>
              </div>
              <span className="font-mono text-sm font-semibold text-[#FAFAFA]">
                {settings.speed.toFixed(2)}x
              </span>
            </div>
            <input
              id="voice-speed"
              type="range"
              min={0.7}
              max={1.3}
              step={0.05}
              value={settings.speed}
              onChange={(e) =>
                setSettings({ ...settings, speed: Number(e.target.value) })
              }
              className="w-full accent-[#FAFAFA] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#71717A]">
              <span>0.70x (Slower)</span>
              <span>1.00x (Normal)</span>
              <span>1.30x (Faster)</span>
            </div>
          </div>

          {/* Tone Selection */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#FAFAFA]">
                Conversational Tone
              </span>
              {isCallActive && (
                <Badge variant="default" className="text-[11px]">
                  Updates live on next reply
                </Badge>
              )}
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {TONE_OPTIONS.map((t) => {
                const selected = settings.tone === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setSettings({ ...settings, tone: t.value })}
                    className={cn(
                      "rounded-lg border p-3 text-left transition-colors cursor-pointer",
                      selected
                        ? "border-[#FAFAFA] bg-[#FAFAFA]/10"
                        : "border-[#27272A] bg-[#09090B] hover:bg-[#18181C]"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-[#FAFAFA]">
                        {t.label}
                      </span>
                      {selected && <Check className="h-4 w-4 text-[#FAFAFA]" />}
                    </div>
                    <p className="mt-1 text-xs text-[#A1A1AA]">{t.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Voice Selection + Preview */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#FAFAFA]">
                Voice Profile
              </span>
              <Badge variant="secondary" className="gap-1 text-[11px]">
                <Clock className="h-3 w-3" />
                Applies from next call
              </Badge>
            </div>
            <div className="space-y-2">
              {VOICE_OPTIONS.map((voice) => {
                const selected = settings.voiceId === voice.id;
                const isPreviewing = previewingVoiceId === voice.id;
                return (
                  <div
                    key={voice.id}
                    className={cn(
                      "flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border p-3 transition-colors",
                      selected
                        ? "border-[#FAFAFA] bg-[#FAFAFA]/10"
                        : "border-[#27272A] bg-[#09090B]"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSettings({ ...settings, voiceId: voice.id })
                      }
                      className="flex-1 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#FAFAFA]">
                          {voice.label}
                        </span>
                        {selected && (
                          <Badge variant="default" className="text-[10px]">
                            Selected
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-[#A1A1AA]">
                        {voice.description}
                      </p>
                    </button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => handlePreviewVoice(voice.id)}
                      disabled={isPreviewing}
                    >
                      {isPreviewing ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                      {isPreviewing ? "Playing..." : "Preview"}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Language & Reply Length */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#FAFAFA]">
                  Language Mode
                </span>
                {isCallActive && (
                  <Badge variant="default" className="text-[10px]">
                    Live
                  </Badge>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {LANGUAGE_OPTIONS.map((lang) => (
                  <button
                    key={lang.value}
                    type="button"
                    onClick={() =>
                      setSettings({ ...settings, language: lang.value })
                    }
                    className={cn(
                      "rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                      settings.language === lang.value
                        ? "border-[#FAFAFA] bg-[#FAFAFA]/12 text-[#FAFAFA]"
                        : "border-[#27272A] bg-[#09090B] text-[#A1A1AA] hover:bg-[#18181C]"
                    )}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#FAFAFA]">
                  Reply Length
                </span>
                {isCallActive && (
                  <Badge variant="default" className="text-[10px]">
                    Live
                  </Badge>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {LENGTH_OPTIONS.map((len) => (
                  <button
                    key={len.value}
                    type="button"
                    onClick={() =>
                      setSettings({ ...settings, replyLength: len.value })
                    }
                    className={cn(
                      "rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer",
                      settings.replyLength === len.value
                        ? "border-[#FAFAFA] bg-[#FAFAFA]/12"
                        : "border-[#27272A] bg-[#09090B] hover:bg-[#18181C]"
                    )}
                  >
                    <div className="text-xs font-medium text-[#FAFAFA]">
                      {len.label}
                    </div>
                    <div className="text-[11px] text-[#A1A1AA]">{len.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Custom Instructions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="custom-instructions"
                className="text-sm font-medium text-[#FAFAFA]"
              >
                Manager Custom Instructions
              </label>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#FAFAFA]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Cannot override brand policies
              </span>
            </div>
            <Textarea
              id="custom-instructions"
              rows={3}
              value={settings.customInstructions}
              onChange={(e) =>
                setSettings({ ...settings, customInstructions: e.target.value })
              }
              placeholder="Example: Tell customers about this week's offer: 10% off orders above ₹999."
            />
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#27272A]">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={resetting || saving}
              className="w-full sm:w-auto"
            >
              {resetting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              Reset to Defaults
            </Button>

            <Button
              type="button"
              onClick={handleSave}
              disabled={saving || resetting}
              className="w-full sm:w-auto"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isCallActive ? "Save & Push Live Update" : "Save Settings"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
