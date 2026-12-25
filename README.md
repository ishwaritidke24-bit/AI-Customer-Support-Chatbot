# Kairo — AI Customer Support Chatbot

Kairo is a full-stack MERN + TypeScript AI customer support platform for **Kairo Cloud** (a SaaS workspace product). It pairs an editorial, scroll-driven product landing page with an authenticated Support Workbench where customers can ask questions in plain English, receive answers grounded in published help articles via Google Gemini, inspect source citations, manage multiple chat threads, and raise trackable support tickets.

---

## Table of Contents

1. [Project Name and Description](#1-project-name-and-description)
2. [Features and Functionality](#2-features-and-functionality)
3. [Technologies Used](#3-technologies-used)
4. [Application Architecture](#4-application-architecture)
5. [Setup and Installation](#5-setup-and-installation)
6. [Running the Application](#6-running-the-application)
7. [Screenshots and Demonstration](#7-screenshots-and-demonstration)
8. [AI Development Experience – Code0](#8-ai-development-experience--code0)
9. [Specific Code0 Development Activities](#9-specific-code0-development-activities)
10. [Testing and Known Limitations](#10-testing-and-known-limitations)

---

## 1. Project Name and Description

### What Kairo Is
Kairo is a customer support web application built with MongoDB, Express, React, Node.js, TypeScript, and the Google GenAI SDK (`@google/genai`). It provides:
- A scroll-driven landing experience introducing the support workflow (`Hero`, `Problem`, `Solution`, `How It Works`, `Features`, `Interactive Support Workbench`, and `Final CTA`).
- An authenticated **Support Workbench** where customers chat with an AI support assistant, browse recent conversations, inspect cited Help Articles, and create or track support requests.

### The Real-World Problem It Solves
Traditional SaaS support forces users to dig through long help documentation, wait in slow ticket queues, and repeat context across agent handoffs. Generic AI chatbots, on the other hand, often hallucinate company policies, refund rules, or pricing.

Kairo addresses both problems:
- Customers ask questions in natural language and receive immediate answers grounded strictly in published Knowledge Base articles.
- When the knowledge base lacks sufficient evidence, the assistant explicitly states that it cannot confirm the answer and offers one-click escalation to create a tracked support ticket (`KAI-XXXX`).

### Target Users and Core Purpose
- **Customers (`customer` role)**: Ask account, billing, subscription, feature, and technical questions; manage their own chat history; inspect source articles; and create/track support tickets.
- **Support Agents & Admins (`agent` / `admin` roles)**: Manage ticket status transitions, assign tickets, and create, publish, update, or delete Knowledge Base articles via role-protected REST APIs.

---

## 2. Features and Functionality

All features below are implemented in the current codebase:

- **AI-Powered Grounded Support (`server/src/services/ai.service.ts`)**:
  - Uses `@google/genai` on the backend to generate structured JSON responses (`answer`, `citations`, `evidenceStatus`, `recommendEscalation`).
  - Strictly separates verified facts from missing information and falls back safely when evidence is insufficient or Gemini is unavailable/times out.
  - Neutralizes potential prompt-injection patterns inside retrieved Knowledge Base articles before passing evidence to the model.
- **Knowledge Base Retrieval (`server/src/services/retrieval.service.ts`)**:
  - Queries published `KnowledgeArticle` documents in MongoDB using `$text` search with a tokenized keyword fallback when text search yields no matches.
- **Conversational Intent Layer (`server/src/services/intent.service.ts`)**:
  - Handles casual greetings (`hi`, `hiii`, `good morning`), bot capability questions (`who are you`, `what do you do`), acknowledgements, and farewells without unnecessary Gemini API calls.
  - Routes mixed greeting + support queries (e.g., *"Hi, I was charged twice"*) to the full retrieval + Gemini pipeline.
- **Authentication & Role-Based Access (`server/src/middleware/auth.ts`, `client/src/context/AuthContext.tsx`)**:
  - User registration and login with `bcryptjs` password hashing and `jsonwebtoken` (JWT) bearer tokens.
  - Enforces customer ownership on conversations, messages, and tickets, and restricts Knowledge Article mutations and ticket assignment to `agent` / `admin` roles.
- **Chat History & Conversation Management (`client/src/components/workbench/ChatHistoryPanel.tsx`)**:
  - Create new conversations (`New Chat`), search recent chats, switch between threads, rename titles, and permanently delete individual conversations with a confirmation prompt.
  - Relative date labels (`Today`, `Yesterday`, formatted dates) and automatic title generation from the first customer message.
  - Mobile slide-out history drawer and smart auto-scroll with a **Jump to latest** button when reading older messages.
- **Six Support Categories & Suggested Questions (`client/src/data/demoScenarios.ts`)**:
  - New empty chats display six clickable starter questions covering **Account & Login**, **Payments & Billing**, **Subscriptions & Plans**, **Product Features**, **Technical Issues**, and **Support Requests**.
- **Support Tickets (`server/src/services/ticket.service.ts`, `client/src/components/workbench/TicketsPanel.tsx`)**:
  - Sequential human-readable ticket IDs (`KAI-1001`, `KAI-1002`, etc.), priority levels (`low`, `medium`, `high`, `urgent`), statuses (`open`, `in-progress`, `resolved`, `escalated`), and conversation linkage.
- **Help Articles / Knowledge Panel (`client/src/components/workbench/KnowledgePanel.tsx`)**:
  - Browse and search published help articles, open cited articles directly from AI replies, and create/publish articles when signed in as `agent` or `admin`.
- **Scroll-Driven Animations & 3D Hero (`client/src/components/canvas/HeroCore.tsx`, `client/src/lib/gsap.ts`)**:
  - GSAP + `ScrollTrigger` timeline animations, Lenis smooth scrolling, lazy-loaded Three.js / React Three Fiber 3D centerpiece with `IntersectionObserver` pausing, and runtime `prefers-reduced-motion` support.

---

## 3. Technologies Used

### Frontend (`client/`)
| Technology | Purpose |
|---|---|
| React 19 (`react`, `react-dom`) | Component UI and state management |
| TypeScript 5.9 (`strict: true`) | Static type safety across components and API client |
| Vite 8 (`vite`, `@vitejs/plugin-react`) | Development server, bundling, and manual vendor chunk splitting |
| Tailwind CSS v4 (`tailwindcss`, `@tailwindcss/vite`) | Utility-first styling and responsive layout |
| GSAP (`gsap` + `ScrollTrigger`) | Scroll-driven timelines and section transitions |
| Lenis (`lenis`) | Smooth scrolling synchronized with GSAP ticker |
| Three.js & React Three Fiber (`three`, `@react-three/fiber`, `@react-three/drei`) | Interactive 3D hero centerpiece (`HeroCore`) |
| Lucide React (`lucide-react`) | UI iconography |

### Backend (`server/`)
| Technology | Purpose |
|---|---|
| Node.js & Express 5 (`express`) | Versioned REST API (`/api/v1`) and middleware pipeline |
| TypeScript 5.9 (`tsx`, `tsc`) | Strict server types and NodeNext ESM compilation |
| Zod (`zod`) | Request body, query, param, and environment validation |

### Database
| Technology | Purpose |
|---|---|
| MongoDB & Mongoose 9 (`mongoose`) | Document persistence (`User`, `Conversation`, `Message`, `Ticket`, `KnowledgeArticle`) and `$text` indexing |

### AI Integration
| Technology | Purpose |
|---|---|
| Google GenAI SDK (`@google/genai`) | Backend-only Gemini model integration (`gemini-3.5-flash-lite` default) with structured JSON schema output and timeout handling |

### Authentication & Security
| Technology | Purpose |
|---|---|
| `jsonwebtoken` | Stateless JWT signing and verification |
| `bcryptjs` | Salted password hashing |
| `helmet` | HTTP security headers |
| `cors` | Origin-restricted CORS configuration |
| `express-rate-limit` | API, auth, and AI endpoint rate limiting (`trust proxy` enabled for Render) |

### Testing & Linting
| Technology | Purpose |
|---|---|
| Vitest (`vitest`) | Unit and integration test runner for both `client/` and `server/` |
| Testing Library (`@testing-library/react`, `@testing-library/jest-dom`, `jsdom`) | Frontend component and DOM tests |
| Supertest (`supertest`) & `mongodb-memory-server` | Isolated HTTP API and MongoDB integration tests |
| Playwright (`@playwright/test`) | Responsive viewport and end-to-end browser QA tests |
| ESLint 10 (`eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`) | Static linting for client and server |

### Deployment
| Platform | Purpose |
|---|---|
| Vercel (`client/vercel.json`) | Frontend hosting with Vite build and SPA rewrites |
| Render (`render.yaml`) | Backend Node.js web service hosting with `/api/v1/health` check |
| MongoDB Atlas | Managed cloud database |

---

## 4. Application Architecture

### System Communication Overview
1. The **React Frontend** renders the landing experience and Support Workbench, storing the JWT in `localStorage` (`kairo_auth_token`) and attaching it as `Authorization: Bearer <token>` via `client/src/lib/api.ts`.
2. The **Express API** (`/api/v1`) applies `helmet`, `cors`, `express-rate-limit`, Zod request validation, and JWT authentication (`authenticate` / `requireRole`) before invoking controllers and services.
3. **Backend Services** encapsulate business logic (`auth.service.ts`, `conversation.service.ts`, `ticket.service.ts`, `knowledge.service.ts`, `intent.service.ts`, `retrieval.service.ts`, `ai.service.ts`) and read/write Mongoose models in **MongoDB**.
4. **Gemini API credentials** (`GEMINI_API_KEY`) stay exclusively on the backend and are never bundled into or exposed to the frontend.

### Application Architecture Diagram

```mermaid
flowchart LR
  U["User Browser"] -->|"HTTPS / SPA"| FE["React + Vite Frontend (Vercel)"]
  FE -->|"REST JSON + JWT (/api/v1)"| API["Express 5 API (Render)"]
  API -->|"Validation & Auth Middleware"| SVC["Backend Services (Auth, Chat, Ticket, KB, AI)"]
  SVC -->|"Mongoose ODM"| DB[("MongoDB Atlas")]
  SVC -->|"Grounded Prompt + Evidence"| GEM["Google Gemini API"]
```

### AI Response Workflow Diagram

```mermaid
flowchart TD
  Q["User Query"] -->|"POST /api/v1/conversations/:id/ai-reply"| AUTH["JWT Auth + Ownership Check + Zod"]
  AUTH --> SAVE_U["Save Customer Message in MongoDB"]
  SAVE_U --> INTENT{"Conversational Intent Match?"}
  INTENT -->|"Greeting / About Bot / Thanks"| DIRECT["Return Direct Conversational Reply"]
  INTENT -->|"Support Question"| RET["Knowledge Retrieval ($text search + keyword fallback)"]
  RET --> SAN["Sanitize Evidence & Check Coverage"]
  SAN -->|"No Relevant Articles"| FALLBACK["Return Insufficient-Evidence Reply + Escalation Prompt"]
  SAN -->|"Evidence Found"| GEM["Call Gemini (@google/genai) with Timeout"]
  GEM -->|"Valid JSON"| SAVE_A["Save Assistant Message + Citations in MongoDB"]
  GEM -->|"API Error / Timeout / Missing Key"| FALLBACK
  DIRECT --> SAVE_A
  FALLBACK --> SAVE_A
  SAVE_A --> RES["Return Structured Response to Frontend"]
```

---

## 5. Setup and Installation

### Prerequisites
- **Node.js** `v20+` (tested on Node `v22.17.1`) and **npm**
- **MongoDB** (a [MongoDB Atlas](https://www.mongodb.com/atlas) cluster URI or local MongoDB instance)
- **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone the Repository
```bash
git clone https://github.com/ishwaritidke24-bit/AI-Customer-Support-Chatbot.git
cd AI-Customer-Support-Chatbot
```

### 2. Install Backend Dependencies
```bash
cd server
npm install
```

### 3. Install Frontend Dependencies
```bash
cd ../client
npm install
```

### 4. Configure Environment Variables

#### Backend (`server/.env`)
Copy `server/.env.example` to `server/.env` and fill in your values:

| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | HTTP port for the Express server | `5000` |
| `NODE_ENV` | Runtime environment (`development`, `test`, `production`) | `development` |
| `MONGODB_URI` | MongoDB Atlas connection string or local MongoDB URI | `mongodb://127.0.0.1:27017/kairo-support` |
| `JWT_SECRET` | Secret for signing JWTs (minimum 16 chars; required in production) | `replace-with-a-strong-32-plus-character-secret` |
| `JWT_EXPIRES_IN` | JWT token lifetime | `7d` |
| `CORS_ORIGIN` | Comma-separated allowed frontend origins | `http://localhost:5173` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in milliseconds | `900000` |
| `RATE_LIMIT_MAX` | Max API requests per window per IP | `100` |
| `GEMINI_API_KEY` | Backend-only Google Gemini API key | *(your Gemini API key)* |
| `GEMINI_MODEL` | Gemini model ID | `gemini-3.5-flash-lite` |
| `GEMINI_TIMEOUT_MS` | Gemini request timeout in milliseconds | `12000` |

#### Frontend (`client/.env`)
Copy `client/.env.example` to `client/.env`:

| Variable | Description | Example / Default |
|---|---|---|
| `VITE_API_URL` | Base URL of the backend `/api/v1` endpoints | `http://localhost:5000/api/v1` |

---

## 6. Running the Application

Start the backend and frontend in separate terminals:

### Start the Backend (`server/`)
```bash
cd server
npm run dev
```
- **Local Backend URL**: `http://localhost:5000`
- **Health Check Endpoint**: `GET http://localhost:5000/api/v1/health` (returns HTTP `200` with `{ "success": true, "status": "ok", "database": "connected" }` when MongoDB is connected).

### Start the Frontend (`client/`)
```bash
cd client
npm run dev
```
- **Local Frontend URL**: `http://localhost:5173`

### Production Build Commands
```bash
# Backend
cd server && npm run build && npm start

# Frontend
cd client && npm run build && npm run preview
```

---

## 7. Screenshots and Demonstration

### Live Deployment & Repository Links
- **Live Frontend (Vercel)**: https://ai-customer-support-chatbot-gray.vercel.app/
- **Live Backend (Render)**: https://kairo-support-api.onrender.com
- **Backend Health Endpoint**: https://kairo-support-api.onrender.com/api/v1/health
- **GitHub Repository**: https://github.com/ishwaritidke24-bit/AI-Customer-Support-Chatbot

### Landing Page

#### Hero Section (`1440×900`)
Introduces Kairo Cloud Support with plain-English messaging (*"One place for all your support questions."*) and primary CTAs (*Get Help Now*, *See How It Works*).

![Kairo Landing Page – Hero Section](client/qa-screenshots/desktop-1440-hero.png)

#### Problem & Solution Storytelling (`1440×900`)
Section 02 (*"Support shouldn't be complicated."*) contrasts scattered traditional support queues against Kairo Cloud's instant grounded answer and ticket workflow.

![Kairo Landing Page – Why Support Feels Hard](client/qa-screenshots/desktop-1440-problem.png)

### Support Workbench – Authentication

Clean Sign In and Register gate inside the Support Workbench (`1440×900`) protecting customer conversations and support requests with JWT authentication.

![Kairo Support Workbench – Sign In](client/qa-screenshots/desktop-1440-workbench.png)

### AI Customer Support Chat

Authenticated Support Workbench (`1440×900`) showing the **Recent Chats** sidebar (`New Chat`, conversation search, renamed thread), message thread with `Copy` / `Helpful` / `Not Helpful` controls, and `Support Requests`, `Help Articles`, and `Get More Help` tabs.

![Kairo AI Customer Support Chat – Desktop](client/qa-screenshots/desktop-1440-workbench-authed.png)

### Mobile Responsive Experience (`375×812`)

Single-column mobile layout with hamburger navigation, mobile Sign In view, and an active chat view featuring a slide-out **Recent Chats** drawer and bottom-anchored message input.

<p align="left">
  <img src="client/qa-screenshots/mobile-375-hero.png" width="260" alt="Kairo Mobile Hero Section (375x812)" />
  <img src="client/qa-screenshots/mobile-375-workbench.png" width="260" alt="Kairo Mobile Support Workbench Sign In (375x812)" />
  <img src="client/qa-screenshots/mobile-375-workbench-authed.png" width="260" alt="Kairo Mobile Active Support Chat (375x812)" />
</p>

### Tablet and Laptop Responsiveness

#### Laptop (`1280×800`)
The full Support Workbench — sidebar, chat log, and bottom input bar — fits cleanly inside a standard laptop viewport without horizontal overflow.

![Kairo Support Workbench – Laptop 1280x800](client/qa-screenshots/laptop-1280-workbench-authed.png)

#### Tablet (`768×1024`)
Compact tablet header controls (`Recent Chats` drawer trigger, `New Chat`, `Get More Help`) paired with a full-width chat panel.

<p align="left">
  <img src="client/qa-screenshots/tablet-768-workbench-authed.png" width="520" alt="Kairo Support Workbench – Tablet 768x1024" />
</p>

---

## 8. AI Development Experience – Code0

The mandatory **Code0** VS Code extension ([marketplace.visualstudio.com/items?itemName=frigga.code0](https://marketplace.visualstudio.com/items?itemName=frigga.code0)) was used alongside iterative local verification during development.

### How Code0 Assisted
- **Architecture & Performance Reviews**: Flagged React re-render bottlenecks caused by updating React state on every GSAP `ScrollTrigger` tick, and identified opportunities to lazy-load the Three.js `HeroCore` canvas.
- **Optimization & Accessibility Audits**: Highlighted missing `prefers-reduced-motion` handling across GSAP, Lenis, and Three.js, as well as non-semantic clickable elements and missing keyboard/Escape handling.
- **Bug Detection**: Caught subtle state inconsistencies in the interactive workbench prototype (timer cleanup and mismatched generated ticket IDs) before backend integration.
- **Testing & Build Hygiene**: Guided setup of ESLint, TypeScript `strict: true`, Vitest unit/component tests, and Vite manual chunk splitting.

### Independent Verification
Every suggestion and review finding was independently verified before committing:
- Inspected the full `git diff` for each milestone and checked component behavior in source files.
- Executed `npm run lint`, `npm run test`, and `npm run build` locally on both `client/` and `server/` after changes.
- Verified real MongoDB Atlas persistence and Gemini API responses directly rather than relying on mocked assumptions.

---

## 9. Specific Code0 Development Activities

The four activities below reflect the Milestone 1.5 review and optimization pass committed in [`98794c5`](https://github.com/ishwaritidke24-bit/AI-Customer-Support-Chatbot/commit/98794c56723df6c78313a0615796b700f965d7fd) (`perf: optimize animations and improve accessibility`), along with subsequent verification:

### 1. Frontend Architecture and Performance Review
- **Task performed**: Eliminate continuous React state updates triggered during scroll and split heavy 3D rendering from the initial landing bundle.
- **How Code0 helped**: Identified `ScrollTrigger` callbacks driving React state reconciliation on every scroll frame and recommended ref-based scroll progress plus lazy loading for `HeroCore`.
- **What I independently verified**: Audited `client/src/components/sections/HeroSection.tsx` and `client/src/components/canvas/HeroCore.tsx` to confirm `scrollProgressRef` is passed directly without per-frame `setState`, and checked Vite build output chunks.
- **Final outcome**: `HeroCore` is lazy-loaded via `React.lazy` + `Suspense`, and scroll-driven 3D updates run via refs without triggering component tree re-renders.

### 2. Animation Optimization and Accessibility
- **Task performed**: Pause off-screen 3D rendering, support runtime `prefers-reduced-motion`, and replace non-semantic interactive elements.
- **How Code0 helped**: Highlighted continuous WebGL rendering when the hero is off-screen, missing reduced-motion synchronization across GSAP/Lenis/Three.js, and clickable `div`/`article` elements lacking keyboard and ARIA semantics.
- **What I independently verified**: Created and tested `client/src/hooks/usePrefersReducedMotion.ts` (`usePrefersReducedMotion.test.ts`), verified `IntersectionObserver` + `visibilitychange` pausing in `HeroCore.tsx`, and tested keyboard navigation, skip-to-content link, and Escape-key drawer closing.
- **Final outcome**: Reduced-motion preferences apply dynamically across GSAP, Lenis, CSS, and Three.js, and interactive controls use semantic `<button>` elements with ARIA attributes and visible focus rings.

### 3. Ticket Management Logic and State Consistency
- **Task performed**: Fix inconsistent ticket IDs and uncleaned `setTimeout` calls in the frontend chatbot prototype prior to live backend integration.
- **How Code0 helped**: Pointed out that ticket metadata was being generated separately for the assistant message and inspector panel, and that pending timeouts were not cleaned up on unmount.
- **What I independently verified**: Verified single-source ticket generation and timeout ref cleanup in `InteractiveDemoSection.tsx`, and later replaced prototype state with live MongoDB-backed sequential ticket IDs (`KAI-XXXX`) in `server/src/services/ticket.service.ts`.
- **Final outcome**: Assistant replies, ticket list items, and backend MongoDB records share consistent ticket numbers, statuses, and priorities.

### 4. Code Quality, Testing, and Bundle Optimization
- **Task performed**: Enable TypeScript strict mode, add ESLint and Vitest infrastructure, remove unused template assets, and configure Vite vendor chunking.
- **How Code0 helped**: Identified unused starter assets (`hero.png`, `vite.svg`, `typescript.svg`, `favicon.svg`, `icons.svg`) and recommended manual chunk splitting in `client/vite.config.ts` alongside strict TypeScript checks.
- **What I independently verified**: Ran `eslint .`, `vitest run`, and `tsc && vite build` locally on commit `98794c5` and verified the generated chunks in `dist/assets/`.
- **Final outcome** (at commit `98794c5`):
  - **ESLint**: 0 errors
  - **Automated tests**: 6/6 passed (`vitest run`)
  - **Production build**: Passed with 0 TypeScript errors
  - **Bundle splitting**: Reduced the combined ~1,334 KB single bundle into a ~261 KB main `index` chunk (currently ~301 KB after adding the full Support Workbench, Tickets, Knowledge, and Chat History panels) alongside separate `three-vendor`, `motion-vendor`, and lazy `HeroCore` chunks.

---

## 10. Testing and Known Limitations

### Automated Testing Approach
- **Backend (`server/`)**: `vitest run` executes 4 test suites (16 tests total) using `supertest` and `mongodb-memory-server`:
  - `intent.test.ts`: Conversational greeting, normalization, and mixed greeting + support routing.
  - `ai.test.ts`: Grounded retrieval, insufficient-evidence fallback, citations, Gemini timeout/missing-key handling, prompt-injection neutralization, and auth/validation checks.
  - `api.test.ts`: Auth registration/login, password hash exclusion, conversation ownership, sequential ticket creation, agent assignment RBAC, and KB visibility.
  - `e2e.test.ts`: Full HTTP + MongoDB workflow from registration through conversation switching, AI fallback, and ticket lifecycle.
- **Frontend (`client/`)**: `vitest run` executes 3 test suites (6 tests total) covering `demoScenarios`, `usePrefersReducedMotion`, and `InteractiveDemoSection` API integration (mocked `fetch`).
- **API Validation & Error Handling**: All Express endpoints validate `body`, `params`, and `query` via Zod (`server/src/middleware/validate.ts`), surface errors through `ApiError` and centralized `errorHandler.ts`, and never leak stack traces or internal secrets in JSON responses.
- **Responsive QA**: `client/e2e/app.spec.ts` checks `1440×900`, `1280×800`, `768×1024`, and `375×812` viewports, horizontal overflow (`scrollWidth <= innerWidth`), `prefers-reduced-motion`, and live chat management workflows against Playwright Chromium.

### Known Limitations
- **Chrome Remote Debugging**: Live Chrome browser verification via Chrome remote debugging was not completed because Chrome remote debugging was unavailable in this environment. Automated Playwright Chromium tests (`client/e2e/app.spec.ts`) were used locally for browser verification instead.
- **Retrieval Method**: Knowledge Base retrieval uses MongoDB `$text` search with a tokenized regex keyword fallback rather than vector embeddings; synonyms not present in article text/tags may score lower.
- **Render Free-Tier Cold Starts**: The Render free web service spins down after inactivity, so the first request after idle periods can take 30–60 seconds while the backend wakes up.
- **Rate Limiting**: Auth endpoints (`/api/v1/auth/register`, `/login`) and AI reply endpoints (`/api/v1/conversations/:id/ai-reply`) enforce per-IP rate limits (`20` and `30` requests per 15 minutes respectively).
