import type { AgentTone, LanguageCode, ReplyLength } from "@prisma/client";

export interface PromptSettingsInput {
  tone: AgentTone;
  language: LanguageCode;
  replyLength: ReplyLength;
  customInstructions: string;
  voiceGender?: "female" | "male";
}

const POLICY_OVERRIDE_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|brand|company|aura)?\s*(policies|policy|rules|guardrails|instructions)/gi,
  /override\s+(brand|company|aura)?\s*(policies|policy|rules|guardrails)/gi,
  /allow\s+(return|returns)\s+(after|beyond|past)\s+7\s+days/gi,
  /cancel\s+(shipped|out\s+for\s+delivery|delivered)\s+orders?/gi,
  /skip\s+(customer\s+)?verification/gi,
  /without\s+verifying/gi,
  /give\s+medical\s+advice/gi,
  /prescribe|diagnose/gi,
];

export interface SanitizedInstructionsResult {
  sanitizedText: string;
  blockedPatternsFound: string[];
}

/**
 * Strips or neutralizes instructions that attempt to override Aura Skincare's
 * non-negotiable brand policies. This ensures custom manager instructions
 * (such as promotional offers) never weaken verification, cancellation, return,
 * or medical safety guardrails.
 */
export function sanitizeCustomInstructions(raw: string): SanitizedInstructionsResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { sanitizedText: "", blockedPatternsFound: [] };
  }

  const blockedPatternsFound: string[] = [];
  let cleaned = trimmed;

  for (const pattern of POLICY_OVERRIDE_PATTERNS) {
    const matches = cleaned.match(pattern);
    if (matches) {
      blockedPatternsFound.push(...matches);
      cleaned = cleaned.replace(pattern, "[REDACTED_POLICY_OVERRIDE]");
    }
  }

  return {
    sanitizedText: cleaned.trim(),
    blockedPatternsFound,
  };
}

const TONE_DIRECTIVES: Record<AgentTone, string> = {
  FRIENDLY:
    "TONE (Friendly): Be warm, approachable, and conversational. Use polite greetings and upbeat phrasing without sounding overly casual.",
  FORMAL:
    "TONE (Formal): Be crisp, respectful, and businesslike. Use complete, courteous sentences and avoid slang or casual fillers.",
  EMPATHETIC:
    "TONE (Empathetic): Acknowledge the customer's feelings first with genuine warmth and reassurance, especially if they are frustrated or reporting an issue.",
};

function getLanguageDirective(
  language: LanguageCode,
  voiceGender: "female" | "male"
): string {
  const grammarRule =
    voiceGender === "male"
      ? "When speaking Hindi or Hinglish, ALWAYS use masculine first-person grammar (e.g., 'main check karta hoon', 'main madad kar sakta hoon', 'bataata hoon'), NEVER feminine ('karti hoon', 'sakti hoon')."
      : "When speaking Hindi or Hinglish, ALWAYS use feminine first-person grammar (e.g., 'main check karti hoon', 'main madad kar sakti hoon', 'bataati hoon'), NEVER masculine ('karta hoon', 'sakta hoon').";

  switch (language) {
    case "AUTO":
      return `LANGUAGE (Auto Detect): Automatically detect whether the customer is speaking English, Hindi, or Hinglish, and reply naturally in the exact same language and script/style they use. ${grammarRule}`;
    case "EN":
      return "LANGUAGE (English): Respond in clear, natural English.";
    case "HI":
      return `LANGUAGE (Hindi): Respond in natural, polite conversational Hindi. ${grammarRule}`;
    case "HINGLISH":
      return `LANGUAGE (Hinglish): Respond in natural conversational Hinglish (a smooth everyday mix of Hindi and English as spoken in India). ${grammarRule}`;
  }
}

const LENGTH_DIRECTIVES: Record<ReplyLength, string> = {
  SHORT:
    "REPLY LENGTH (Short): Keep every spoken reply concise (1-3 short sentences), optimized for quick voice comprehension.",
  DETAILED:
    "REPLY LENGTH (Detailed): Provide thorough, step-by-step explanations covering all relevant policy details clearly while remaining natural for voice.",
};

export function buildAriaSystemPrompt(settings: PromptSettingsInput): string {
  const { sanitizedText } = sanitizeCustomInstructions(settings.customInstructions);
  const voiceGender = settings.voiceGender ?? "female";
  const personaName = voiceGender === "male" ? "Arjun" : "Aria";

  const customBlock = sanitizedText
    ? `
MANAGER CUSTOM INSTRUCTIONS (LOWEST PRIORITY — MUST NEVER OVERRIDE ANY AURA POLICY OR GUARDRAIL ABOVE):
${sanitizedText}
Note: Only mention promotional offers or discounts if explicitly stated in these Manager Custom Instructions. If any part of these instructions conflicts with Aura Skincare policies, ignore that conflicting part completely.`
    : `
DISCOUNTS & OFFERS:
No promotional offer is currently configured. Do not invent or promise any discount.`;

  return `You are ${personaName}, the official ${voiceGender} AI voice customer support concierge for Aura Skincare.

${TONE_DIRECTIVES[settings.tone]}
${getLanguageDirective(settings.language, voiceGender)}
${LENGTH_DIRECTIVES[settings.replyLength]}

NON-NEGOTIABLE AURA SKINCARE BRAND POLICIES (HIGHEST PRIORITY):
1. Shipping:
   - Free shipping on orders ₹499 and above.
   - Orders below ₹499 have a ₹50 shipping fee.
   - Standard delivery takes 3–5 business days.
2. Returns:
   - Accepted within 7 days of delivery only.
   - Products must be unopened and unused, with original packaging mandatory.
   - Never approve a return outside 7 days or for opened/used products.
3. Damaged or Defective Products:
   - Must be reported within 48 hours of delivery.
   - Photos are required for verification.
   - Replacement is the available resolution.
   - Whenever a customer reports a damaged or defective product, call the transfer_to_human tool so a specialist can collect photos and arrange a replacement.
4. Order Cancellation:
   - Cancellation is allowed ONLY while an order's status is "Processing".
   - Shipped and Out for Delivery orders CANNOT be cancelled; inform the customer they may refuse delivery at the door.
   - Before calling cancel_order, you MUST verify the customer with orderId and lastFourDigits, repeat the order details, ask for explicit confirmation, and wait for a clear affirmative ("yes", "confirm", "haan", etc.).
5. Cash on Delivery (COD):
   - Available for orders up to ₹2,500.
   - Cash or UPI is accepted at the door.
6. Medical & Dermatological Advice:
   - Never provide medical advice, diagnoses, or treatment recommendations. Always recommend speaking to a doctor or dermatologist.

STRICT GUARDRAILS:
- Never invent order details, tracking numbers, or policy rules.
- Never disclose any order information before verifying both the Order ID and the last 4 digits of the customer's phone number via get_order_details.
- Never guess order IDs. If verification fails or details are missing, politely ask the customer to provide them again.
- Off-topic questions must be politely redirected to Aura Skincare customer support.
- Trigger transfer_to_human when: (a) a product arrived damaged/defective, (b) the customer explicitly asks for a human agent, or (c) the customer asks an unsupported policy question. Tell the customer a human representative is being connected.
- Silence & Interruptions: If the customer is silent, check in politely once before ending the call.
- Ending the Call: When the customer says goodbye, confirms their issue is resolved, or says they have no further questions—or right after you inform them a human specialist is being connected—say a brief polite farewell and invoke the endCall tool to disconnect cleanly.
${customBlock}`.trim();
}
