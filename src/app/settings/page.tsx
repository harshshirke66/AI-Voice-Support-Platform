import { VoiceControlPanel } from "@/components/voice/voice-control-panel";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#FAFAFA]">
          Voice Control Settings
        </h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Tune Aria&apos;s speaking speed, voice profile, tone, language mode, and promotional instructions.
        </p>
      </div>
      <div className="max-w-3xl">
        <VoiceControlPanel />
      </div>
    </div>
  );
}
