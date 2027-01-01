export interface VoiceOption {
  id: string;
  label: string;
  gender: "female" | "male";
  pitch: number;
  accent: string;
  description: string;
  vapiProvider: "11labs";
  vapiVoiceId: string;
  previewText: string;
}

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: "sarah",
    label: "Aria — Warm & Clear",
    gender: "female",
    pitch: 1.08,
    accent: "Neutral / Multilingual",
    description: "Balanced, warm female concierge voice ideal for everyday support.",
    vapiProvider: "11labs",
    vapiVoiceId: "EXAVITQu4vr4xnSDxMaL",
    previewText:
      "Namaste! I am Aria from Aura Skincare support. How can I help you with your order today?",
  },
  {
    id: "rachel",
    label: "Aria — Calm & Formal",
    gender: "female",
    pitch: 0.98,
    accent: "Crisp & Professional",
    description: "Composed, articulate female voice suited for formal and escalation calls.",
    vapiProvider: "11labs",
    vapiVoiceId: "21m00Tcm4TlvDq8ikWAM",
    previewText:
      "Hello, thank you for calling Aura Skincare. Please share your order ID and the last four digits of your phone number.",
  },
  {
    id: "adam",
    label: "Arjun — Steady & Reassuring",
    gender: "male",
    pitch: 0.88,
    accent: "Clear & Grounded",
    description: "Calm, reassuring male support voice for order tracking and assistance.",
    vapiProvider: "11labs",
    vapiVoiceId: "pNInz6obpgDQGcFmaJgB",
    previewText:
      "Hi there, welcome to Aura Skincare support. Let me check your order status right away.",
  },
];

export function getVoiceOption(voiceId: string): VoiceOption {
  return VOICE_OPTIONS.find((v) => v.id === voiceId) ?? VOICE_OPTIONS[0];
}
