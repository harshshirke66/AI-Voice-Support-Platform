<div align="center">

<img src="assets/banner.svg" alt="ARIA: Intelligent AI Voice Support Platform" width="100%">

<br>

**A real-time AI voice customer support platform built for Aura Skincare,<br>combining conversational AI, automated order management, and policy-enforced workflows.**

<br>

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![Vapi](https://img.shields.io/badge/Vapi-AI%20Voice-24C6A5?style=for-the-badge)

[Overview](#overview) &nbsp;•&nbsp;
[Features](#features) &nbsp;•&nbsp;
[Architecture](#architecture) &nbsp;•&nbsp;
[Tech Stack](#tech-stack) &nbsp;•&nbsp;
[Getting Started](#getting-started) &nbsp;•&nbsp;
[Testing](#testing-and-verification) &nbsp;•&nbsp;
[Limitations](#known-limitations)

</div>

---

## Overview

**ARIA** is a browser-based AI voice customer support platform designed to automate repetitive customer service operations for Aura Skincare.

Instead of navigating menus or waiting for a support representative, customers can simply open the application, start a voice conversation, and interact naturally with Aria.

Aria can understand customer queries, retrieve verified order information, process eligible cancellations, explain brand policies, and escalate unsupported issues to human support.

<table>
<tr>
<td width="50%" valign="top">

### 🎙️ Customer Experience

A standalone, authentication-free voice interface at **`/call`**.

</td>
<td width="50%" valign="top">

### 📊 Manager Experience

An operational dashboard for monitoring calls, managing voice behaviour, reviewing orders, and handling escalations.

</td>
</tr>
</table>

### What makes ARIA different?

- Real-time multilingual voice conversations.
- Actual backend tool execution instead of simulated chatbot responses.
- Database-enforced business rules.
- Configurable AI personality and speaking behaviour.
- Persistent transcripts and call analytics.
- Human escalation with contextual handoff records.

---

## Application Experience

### Customer Voice Interface

Customers can interact with Aria directly through their browser microphone and speaker.

- One-click voice conversations.
- English, Hindi and Hinglish support.
- Automatic language detection.
- Live conversation transcript.
- Real-time call status.
- Natural interruptions and silence handling.

### Manager Operations Console

A centralized workspace for managing the AI support experience.

| Section              | Purpose                                 |
| :------------------- | :-------------------------------------- |
| **Overview**         | Support performance and analytics       |
| **Live Voice Agent** | Voice testing and demo orders           |
| **Call History**     | Recorded conversations and transcripts  |
| **Orders**           | Customer order records                  |
| **Voice Controls**   | Agent behaviour and voice configuration |
| **Human Handoffs**   | Escalated customer support cases        |

---

## Features

### 01 · Real-Time AI Voice Conversations

Powered by the Vapi Web SDK, ARIA enables browser-based voice conversations without requiring a phone number or external calling application.

- Continuous voice interaction.
- English, Hindi and Hinglish.
- Automatic language detection.
- Natural interruption handling.
- Silence detection and polite call termination.
- Live transcript updates.
- Response latency tracking.

**Conversation states**

`Ready` → `Connecting` → `Listening` → `Thinking` → `Aria Speaking`

### 02 · Dynamic Voice Control Panel

Managers can configure how Aria communicates with customers.

| Setting             | Available Configuration               | Applies        |
| :------------------ | :------------------------------------ | :------------- |
| Speaking Speed      | 0.70x – 1.30x                         | From next call |
| Voice Profile       | 3 selectable voice profiles           | From next call |
| Conversational Tone | Friendly, Formal, Empathetic          | Live           |
| Language            | Auto Detect, English, Hindi, Hinglish | Live           |
| Reply Length        | Short, Detailed                       | Live           |
| Custom Instructions | Manager-defined guidance              | Live           |

Voice settings are persisted in PostgreSQL. Live settings are updated during an active conversation through live context updates. Voice profile and speaking speed apply from the next call where the provider does not support safe mid-call mutation.

> [!IMPORTANT]
> Custom instructions are sanitized to prevent overriding mandatory brand policies.

### 03 · Intelligent Order Management

Aria interacts with actual order records stored in PostgreSQL. Three backend tools power customer support:

<table>
<tr>
<th width="33%"><code>get_order_details</code></th>
<th width="33%"><code>cancel_order</code></th>
<th width="33%"><code>transfer_to_human</code></th>
</tr>
<tr>
<td valign="top">

- Requests the order ID and last four phone digits.
- Validates both against the database.
- Returns order information only after successful verification.

</td>
<td valign="top">

- Requires successful customer verification.
- Checks the order's current status.
- Requires explicit customer confirmation.
- Allows cancellation only for Processing orders.
- Executes the update inside a Prisma transaction.

</td>
<td valign="top">

- Handles damaged product complaints.
- Handles explicit requests for human support.
- Escalates unsupported policy questions.
- Creates a persistent handoff record with conversation context.

</td>
</tr>
</table>

### 04 · Policy-Enforced AI Guardrails

Aria follows predefined Aura Skincare business policies.

| Policy               | Rule                                           |
| :------------------- | :--------------------------------------------- |
| 🚚 Shipping          | Free above or equal to ₹499; otherwise ₹50     |
| 📦 Delivery          | 3–5 business days                              |
| ↩️ Returns           | Within 7 days, unopened and unused             |
| 🩹 Damaged Products  | Report within 48 hours with photos             |
| ❌ Cancellation      | Only while Processing                          |
| 💵 COD               | Available up to ₹2,500                         |
| 🩺 Medical Advice    | Not provided; customer is referred to a doctor |
| 🏷️ Discounts         | Only manager-configured offers                 |

Critical policies are enforced through backend business logic, not solely through AI instructions.

> [!CAUTION]
> Aria must never invent order details, bypass verification, or approve prohibited cancellations.

### 05 · Call History and Conversation Records

Every completed call generates a persistent record.

| Identity and intent | Outcome             | Conversation detail          |
| :------------------ | :------------------ | :--------------------------- |
| Unique call ID      | Verification status | Conversation language        |
| Customer intent     | Resolution status   | Customer sentiment           |
| Order ID            | Tools executed      | Voice configuration snapshot |
| Call summary        | Human handoff status | Full timestamped transcript |
|                     |                     | Per-turn response latency    |

Managers can search, filter, sort and inspect previous conversations.

### 06 · Manager Analytics Dashboard

The dashboard provides an overview of actual customer support performance.

- Total calls handled.
- Resolved calls.
- Resolution percentage.
- Calls requiring follow-up.
- Human handoff statistics.
- Calls over time.
- Language distribution.
- Top customer reasons.

Analytics are calculated from persisted database records rather than fabricated dashboard values.

### 07 · Human Handoff Management

Escalated cases are stored as persistent support tickets. Each handoff includes:

- Customer information.
- Associated order, where verified.
- Escalation reason.
- Conversation summary.
- Linked call transcript.
- Created timestamp.
- Ticket status.

**Supported ticket statuses:** `OPEN` · `IN_PROGRESS` · `RESOLVED`

### 08 · Demo Testing Environment

The application includes six predefined Aura Skincare orders for testing order verification, tracking and cancellation workflows.

A **Reset Demo Data** action restores the original sample order records and statuses.

---

## Architecture

ARIA follows a modular full-stack architecture using Next.js Route Handlers, domain services and Prisma.

```mermaid
flowchart TD
    subgraph Client["Client"]
        A["Customer Browser /call"]
        C["Manager Dashboard"]
    end

    subgraph Voice["Voice Layer"]
        B["Vapi Web SDK"]
        E["Vapi Voice Platform"]
        F["Deepgram STT"]
        G["Groq LLM"]
        H["ElevenLabs TTS"]
    end

    subgraph App["Next.js Application"]
        D["App Router"]
        I["Backend Tool Endpoint"]
        J["Route Handlers"]
        K["Domain Services"]
        L["Prisma ORM"]
    end

    subgraph Data["Neon PostgreSQL"]
        M[("Database")]
        N["Orders"]
        O["Calls and Transcripts"]
        P["Agent Settings"]
        Q["Human Handoffs"]
    end

    A --> B --> E
    C --> D --> J --> K
    E --> F
    E --> G
    E --> H
    E --> I --> K
    K --> L --> M
    M --> N
    M --> O
    M --> P
    M --> Q
```

### Voice Processing Pipeline

| Component         | Technology | Model                     |
| :---------------- | :--------- | :------------------------ |
| Speech-to-Text    | Deepgram   | `nova-3`                  |
| Language Model    | Groq       | `llama-3.3-70b-versatile` |
| Text-to-Speech    | ElevenLabs | `eleven_flash_v2_5`       |
| Browser Voice SDK | Vapi       | `@vapi-ai/web`            |

### Backend Processing

1. Customer speaks with Aria through the browser.
2. Vapi processes the real-time voice conversation.
3. When an action is required, Vapi invokes the backend tool endpoint.
4. The server validates the request using Zod.
5. Domain services enforce business policies.
6. Prisma performs database operations.
7. The result is returned to the voice agent.
8. Call records and relevant events are persisted.

---

## Tech Stack

| Layer                    | Technology                                |
| :----------------------- | :---------------------------------------- |
| **Frontend**             | Next.js 16, TypeScript, Tailwind CSS      |
| **UI**                   | Lucide React (icons), Recharts (charts), Sonner (notifications) |
| **State Management**     | Zustand                                   |
| **Backend**              | Next.js Route Handlers                    |
| **Validation**           | Zod                                       |
| **Database**             | Neon PostgreSQL, Prisma ORM               |
| **Voice Infrastructure** | Vapi                                      |
| **AI Models**            | Deepgram (STT), Groq (LLM), ElevenLabs (TTS) |
| **Testing**              | Vitest                                    |
| **Deployment**           | Vercel                                    |
| **Version Control**      | GitHub                                    |

---

## Project Structure

<details>
<summary><b>View folder structure</b></summary>

<br>

```text
aria/
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
│
├── public/
│
├── src/
│   ├── app/
│   │   ├── (dashboard)/
│   │   │   ├── page.tsx
│   │   │   ├── agent/
│   │   │   ├── calls/
│   │   │   ├── orders/
│   │   │   ├── settings/
│   │   │   └── handoffs/
│   │   │
│   │   ├── call/
│   │   └── api/
│   │       └── vapi/
│   │           └── tools/
│   │
│   ├── components/
│   │   ├── dashboard/
│   │   ├── voice/
│   │   ├── orders/
│   │   ├── calls/
│   │   └── ui/
│   │
│   ├── lib/
│   │   ├── prisma.ts
│   │   ├── validations/
│   │   └── __tests__/
│   │
│   └── services/
│       ├── order.service.ts
│       ├── call.service.ts
│       ├── handoff.service.ts
│       └── settings.service.ts
│
├── .env.example
├── DECISIONS.md
├── README.md
└── package.json
```

*The structure above describes the intended module organization; consult the actual repository for the current implementation.*

</details>

---

## Getting Started

### Prerequisites

- Node.js (compatible with your Next.js version)
- npm
- Git
- Neon PostgreSQL account
- Vapi account
- Groq API access
- ElevenLabs voice access

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd aria
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

```env
DATABASE_URL="YOUR_NEON_DATABASE_URL"

NEXT_PUBLIC_VAPI_PUBLIC_KEY="YOUR_VAPI_PUBLIC_KEY"

GROQ_API_KEY="YOUR_GROQ_API_KEY"

NEXT_PUBLIC_APP_URL="YOUR_PUBLIC_APPLICATION_URL"
```

> [!WARNING]
> Never commit `.env` or expose private API keys in browser code.

### 4. Initialize the database

```bash
npx prisma generate    # Generate the Prisma client
npx prisma db push     # Apply the database schema
npm run db:seed        # Seed the Aura Skincare demo orders
```

### 5. Start the development server

```bash
npm run dev
```

| Interface                | URL                          |
| :----------------------- | :--------------------------- |
| Manager Dashboard        | `http://localhost:3000`      |
| Customer Voice Interface | `http://localhost:3000/call` |

> [!NOTE]
> Vapi cloud tool webhooks cannot directly reach localhost. Use a publicly accessible HTTPS deployment or an ngrok tunnel for end-to-end voice tool execution.

---

## Testing and Verification

```bash
npm run typecheck          # TypeScript validation
npm run lint               # ESLint
npm test                   # Unit tests
npx next build --webpack   # Production build
```

<details>
<summary><b>Critical scenarios to verify</b></summary>

<br>

- [ ] Successful customer verification
- [ ] Incorrect phone digits rejection
- [ ] Unknown order handling
- [ ] Successful Processing-order cancellation
- [ ] Cancellation rejection for Shipped orders
- [ ] Cancellation rejection for Out for Delivery orders
- [ ] Explicit cancellation confirmation
- [ ] Brand policy enforcement
- [ ] Human handoff creation
- [ ] Call transcript persistence
- [ ] Voice configuration persistence
- [ ] Database reset functionality

</details>

Run actual browser-based voice tests separately to verify microphone access, multilingual behaviour, interruptions, and provider integration.

---

## Known Limitations

| Area                             | Limitation |
| :------------------------------- | :--------- |
| **Mid-call voice configuration** | Vapi's current WebRTC configuration does not support changing all TTS parameters during an active stream. Voice profile and speaking speed therefore apply from the next call. Other supported conversational settings can be updated through live context messages. |
| **ElevenLabs speed ceiling**     | The configured ElevenLabs integration supports a maximum speed of 1.2x. Higher slider values require a verified provider alternative or an explicitly documented limitation. |
| **Human handoff**                | Handoffs are simulated through persistent database tickets. The application does not currently bridge calls to a live PSTN support centre. |
| **Localhost webhooks**           | Vapi cloud services require a publicly reachable HTTPS endpoint for backend tool execution. A local development server alone is insufficient. |

---

## Documentation

### Engineering Decisions

ARIA prioritizes:

- Server-side policy enforcement over prompt-only restrictions.
- Persistent relational storage over browser-only state.
- A shared backend for customer and manager experiences.
- Modular domain services for maintainability.
- Explicit provider limitations over misleading feature claims.

For further implementation decisions, trade-offs and technical observations, see [`DECISIONS.md`](./DECISIONS.md).

### Assessment Scope

ARIA implements the requested AI voice support workflow, including multilingual conversations, order lookup, conditional cancellation, configurable voice behaviour, persistent call records, human escalation, and manager analytics.

The additional feature selected is **Option A — Manager Dashboard**.

---

<div align="center">

### Author

**Harsh Shirke**<br>
Full Stack Developer | AI/ML Engineer

[GitHub](https://github.com/YOUR_GITHUB_USERNAME) &nbsp;•&nbsp; [LinkedIn](https://www.linkedin.com/in/YOUR_LINKEDIN_USERNAME/)

<br>

**ARIA — Making customer support more intelligent, one conversation at a time.**<br>
<sub>Built with precision, powered by AI.</sub>

</div>