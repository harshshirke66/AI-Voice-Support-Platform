import { NextRequest, NextResponse } from "next/server";
import { getAgentSettings } from "@/lib/services/settings-service";
import { buildAriaSystemPrompt } from "@/lib/policies/aura-policies";
import { getVoiceOption } from "@/lib/constants/voices";

export async function GET(req: NextRequest) {
  try {
    const settings = await getAgentSettings();
    const voice = getVoiceOption(settings.voiceId);
    const systemPrompt = buildAriaSystemPrompt({
      tone: settings.tone,
      language: settings.language,
      replyLength: settings.replyLength,
      customInstructions: settings.customInstructions,
      voiceGender: voice.gender,
    });

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() ||
      `${req.nextUrl.protocol}//${req.nextUrl.host}`;
    const toolsServerUrl = `${appUrl}/api/vapi/tools`;

    const isMale = voice.gender === "male";
    const assistantName = isMale ? "Arjun" : "Aria";
    const saktaVerb = isMale ? "kar sakta hoon" : "kar sakti hoon";

    const firstMessageByLanguage: Record<string, string> = {
      AUTO: `Namaste! Welcome to Aura Skincare support. I am ${assistantName}. How can I help you today?`,
      EN: `Hello! Welcome to Aura Skincare support. I am ${assistantName}. How may I assist you today?`,
      HI: `Namaste! Aura Skincare support mein aapka swagat hai. Main ${assistantName} hoon, bataiye main aapki kya madad ${saktaVerb}?`,
      HINGLISH:
        `Hi! Aura Skincare support mein aapka welcome hai. Main ${assistantName} hoon — bataiye aaj main aapki order ya policy mein kaise help ${saktaVerb}?`,
    };

    const transcriberLanguage =
      settings.language === "EN"
        ? "en"
        : settings.language === "HI"
          ? "hi"
          : "multi";

    const assistantConfig = {
      name: "Aria - Aura Skincare Support",
      firstMessage: firstMessageByLanguage[settings.language] ?? firstMessageByLanguage.AUTO,
      transcriber: {
        provider: "deepgram",
        model: "nova-3",
        language: transcriberLanguage,
      },
      model: {
        provider: "groq",
        model: "llama-3.3-70b-versatile",
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content: systemPrompt,
          },
        ],
        tools: [
          {
            type: "function",
            server: { url: toolsServerUrl },
            function: {
              name: "get_order_details",
              description:
                "Verify customer identity using Order ID and the last 4 digits of their phone number, then retrieve Aura Skincare order details.",
              parameters: {
                type: "object",
                properties: {
                  orderId: {
                    type: "string",
                    description: "The Aura Skincare Order ID, e.g. ORD-101",
                  },
                  lastFourDigits: {
                    type: "string",
                    description: "The last 4 digits of the customer's registered phone number",
                  },
                },
                required: ["orderId", "lastFourDigits"],
              },
            },
          },
          {
            type: "function",
            server: { url: toolsServerUrl },
            function: {
              name: "cancel_order",
              description:
                "Cancel an Aura Skincare order ONLY after verifying the customer, confirming the order is in PROCESSING status, repeating details, and receiving explicit affirmative confirmation.",
              parameters: {
                type: "object",
                properties: {
                  orderId: {
                    type: "string",
                    description: "The Order ID to cancel, e.g. ORD-103",
                  },
                  lastFourDigits: {
                    type: "string",
                    description: "The last 4 digits of the customer's phone number",
                  },
                  confirmed: {
                    type: "boolean",
                    description:
                      "Must be true ONLY after the customer explicitly confirmed cancellation.",
                  },
                },
                required: ["orderId", "lastFourDigits", "confirmed"],
              },
            },
          },
          {
            type: "function",
            server: { url: toolsServerUrl },
            function: {
              name: "transfer_to_human",
              description:
                "Escalate the conversation to a human Aura Skincare specialist when a product arrives damaged, the customer asks for a human, or an unsupported policy question arises.",
              parameters: {
                type: "object",
                properties: {
                  reason: {
                    type: "string",
                    description: "Short reason for human escalation",
                  },
                  summary: {
                    type: "string",
                    description: "Concise summary of the conversation and customer issue",
                  },
                  customerName: {
                    type: "string",
                    description: "Customer name if known",
                  },
                  orderId: {
                    type: "string",
                    description: "Order ID if verified or provided",
                  },
                  isVerified: {
                    type: "boolean",
                    description: "Whether the customer order was verified",
                  },
                },
                required: ["reason", "summary"],
              },
            },
          },
        ],
      },
      voice: {
        provider: voice.vapiProvider,
        voiceId: voice.vapiVoiceId,
        model: "eleven_flash_v2_5",
        speed: Math.min(1.2, Math.max(0.7, settings.speed)),
      },
      silenceTimeoutSeconds: 20,
      responseDelaySeconds: 0.4,
      numWordsToInterruptAssistant: 2,
      endCallFunctionEnabled: true,
      endCallMessage:
        "Thank you for calling Aura Skincare. Have a great day!",
    };

    return NextResponse.json({
      publicKey: process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY?.trim() || null,
      assistantId: process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID?.trim() || null,
      settings,
      assistantConfig,
      toolsServerUrl,
    });
  } catch (error) {
    console.error("GET /api/vapi/config error:", error);
    return NextResponse.json(
      { error: "Failed to build voice agent configuration." },
      { status: 500 }
    );
  }
}
