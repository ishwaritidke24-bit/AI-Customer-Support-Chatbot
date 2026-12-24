# Kairo — AI Customer Support Platform (MERN Stack)

A production-quality MERN stack AI customer support platform featuring an immersive, scroll-driven animated web experience inspired by editorial motion storytelling.

## Project Structure

```
AI-CustomerSupport/
├── client/          # React 19 + TypeScript (strict) + Vite + Tailwind CSS v4 + GSAP + Lenis + R3F
└── server/          # Node.js + Express + MongoDB + Mongoose + Gemini API (Milestone 2)
```

## Milestone 1: Frontend Foundation, Performance & Accessibility

- **Framework**: React 19, TypeScript (`strict: true`), Vite 8
- **Styling**: Tailwind CSS v4 with custom architectural tokens (`Space Grotesk`, `Instrument Serif`, `JetBrains Mono`)
- **Motion & 3D**:
  - Lenis smooth scrolling synced with GSAP `ScrollTrigger`
  - Ref-driven scroll progress (`scrollProgressRef`) to avoid continuous React re-renders
  - Lazy-loaded React Three Fiber `HeroCore` with `IntersectionObserver` + `visibilitychange` demand-based pausing
  - Shared `usePrefersReducedMotion` hook respecting runtime OS motion preferences across GSAP, Lenis, CSS, and Three.js
- **Backend (`server/`)**:
  - Node.js, Express 5, TypeScript, MongoDB/Mongoose, Zod, JWT + bcryptjs
  - Grounded AI via `@google/genai` (`ai.service.ts`) + MongoDB `$text` search & tokenized keyword fallback (`retrieval.service.ts`)

## Running Locally

### Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```

### Backend (`server/`)
```bash
cd server
cp .env.example .env
npm install
npm run dev
```

## Verification Scripts

```bash
# Client
cd client && npm run lint && npm run test && npm run build

# Server
cd server && npm run lint && npm run test && npm run build
```
