export interface VoiceOption {
  id: string;
  label: string;
  accent: string;
  description: string;
  vapiProvider: "deepgram";
  vapiVoiceId: "asteria" | "luna" | "orion";
  previewText: string;
}

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: "sarah",
    label: "Aria — Warm & Clear",
    accent: "Neutral / Multilingual",
    description: "Balanced, warm female concierge voice ideal for everyday support.",
    vapiProvider: "deepgram",
    vapiVoiceId: "asteria",
    previewText:
      "Namaste! I am Aria from Aura Skincare support. How can I help you with your order today?",
  },
  {
    id: "rachel",
    label: "Aria — Calm & Formal",
    accent: "Crisp & Professional",
    description: "Composed, articulate voice suited for formal and escalation calls.",
    vapiProvider: "deepgram",
    vapiVoiceId: "luna",
    previewText:
      "Hello, thank you for calling Aura Skincare. Please share your order ID and the last four digits of your phone number.",
  },
  {
    id: "adam",
    label: "Arjun — Steady & Reassuring",
    accent: "Clear & Grounded",
    description: "Calm, reassuring male support voice for order tracking and assistance.",
    vapiProvider: "deepgram",
    vapiVoiceId: "orion",
    previewText:
      "Hi there, welcome to Aura Skincare support. Let me check your order status right away.",
  },
];

export function getVoiceOption(voiceId: string): VoiceOption {
  return VOICE_OPTIONS.find((v) => v.id === voiceId) ?? VOICE_OPTIONS[0];
}
