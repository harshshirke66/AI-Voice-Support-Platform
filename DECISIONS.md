# Engineering Decisions

## 1. Who Uses This and Why

Two people use this app for very different reasons:

- **The customer (`/call`)** just wants a quick, accurate answer about their Aura Skincare order—where it is, whether they can cancel it, or how to get a replacement for a broken bottle—in English, Hindi, or Hinglish, without logging in or clicking through menus.
- **The support manager (`/`, `/agent`, `/settings`, `/calls`, `/orders`, `/handoffs`)** needs to control how Aria sounds, add temporary promo instructions without breaking company rules, and see what actually happened on every call and handoff.

---

## 2. Three Choices I Made (and What I Rejected)

### 1. Enforcing order rules inside Prisma transactions instead of the prompt
All verification and cancellation rules live in `src/lib/services/order-service.ts`, and `cancelOrderWithConfirmation` runs inside `prisma.$transaction`. Even if the LLM hallucinates or a user tries to talk Aria into cancelling a `SHIPPED` order (`ORD-105`), the backend function checks `order.status === "PROCESSING"` and `confirmed === true` before touching the database.

- **Rejected:** Letting the system prompt handle cancellation eligibility and only calling a generic `update_order_status` endpoint. Prompts are easy to confuse in multi-turn Hinglish conversations; a database transaction is not.

### 2. Being honest about what updates live mid-call vs. next call
With `@vapi-ai/web`, `vapi.send({ type: "add-message", ... })` lets us inject updated tone, language, reply length, and custom instructions silently into the active call so they take effect on the very next reply. However, Vapi's WebRTC client doesn't let you swap the TTS `voiceId` or `speed` mid-stream without tearing down the call.

- **Rejected:** Secretly disconnecting and reconnecting the WebRTC call whenever someone drags the speed slider, or pretending speed changed live. Instead, I kept tone/language/length/instructions live and labeled Voice and Speed as **"Applies from next call"**.

### 3. Using Vapi transient assistant config + Groq (`llama-3.3-70b-versatile`) + ElevenLabs (`eleven_flash_v2_5`)
Instead of hardcoding a static assistant in the Vapi dashboard, `/api/vapi/config` builds the assistant payload dynamically from the latest `AgentSettings` row in Neon PostgreSQL. Groq keeps LLM response time well under the 2-second target, and ElevenLabs Flash handles English, Hindi, and Hinglish pronunciation much more naturally than English-only TTS models.

- **Rejected:** Maintaining a static Vapi assistant ID in the dashboard. A static assistant wouldn't pick up manager changes from the Voice Control Panel without manual syncing.

---

## 3. Mistakes Caught Along the Way

1. **Deepgram `voice.speed` 400 error:** I initially configured Vapi's `voice` block with `provider: "deepgram"` and passed `speed` directly on it. When testing `/call`, Vapi rejected the session with an opaque `{}` error in the console. After inspecting Vapi's `CreateAssistantDTO` rules and improving error extraction for `Response` objects, I found that Deepgram voices don't accept `speed` in Vapi's schema, so I switched to ElevenLabs `eleven_flash_v2_5`.
2. **`vapiCallId` not linked to `Call` records:** When testing `/handoffs`, the handoff ticket saved fine, but the *"View Call Transcript"* link was missing. Checking the flow showed `POST /api/calls` ran *before* `vapi.start()` returned the Vapi call ID, so `/api/vapi/tools` couldn't match `vapiCallId` back to the `Call` row. Capturing the ID returned by `vapi.start()` and patching the `Call` record fixed it.

---

## 4. What Would Break First at 50 Concurrent Calls

1. **PostgreSQL connection slots:** Every active call creates a `Call` row, patches `vapiCallId`, writes a `TranscriptMessage` on every turn, runs tool queries, and updates summary/intent on hangup. Even with Neon's `-pooler` endpoint, 50 concurrent calls firing per-turn writes from serverless Vercel functions would quickly hit connection pool contention without batching transcript writes.
2. **Serverless cold starts on `/api/vapi/tools`:** Vapi tool webhooks expect fast responses to stay under the ~1.5–2s voice latency budget. Cold starts on Vercel Hobby/serverless functions would cause noticeable pauses during `get_order_details` or `cancel_order`.
3. **Browser-side transcript persistence:** Currently the browser posts each final transcript turn to `/api/calls/[id]/transcript`. Moving transcript ingestion to Vapi's server-side `end-of-call-report` webhook would be much more resilient if a customer closes their tab mid-call.
