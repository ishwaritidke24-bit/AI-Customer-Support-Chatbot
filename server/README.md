# Kairo Backend Server (Milestone 2 + Milestone 3A)

Node.js + Express + TypeScript + MongoDB (Mongoose) + Google GenAI (`@google/genai`) REST API under `/api/v1`.

## Setup

1. Copy `.env.example` to `.env` and configure `MONGODB_URI`, `JWT_SECRET`, and `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies and run:
   ```bash
   npm install
   npm run dev
   ```

## Retrieval & Grounded AI Approach

- **Retrieval Method**: Lexical retrieval using MongoDB `$text` search (`textScore` ranking) over published `KnowledgeArticle` documents, with a tokenized keyword regex fallback when `$text` returns zero hits. (Vector/embedding search is not enabled yet; `retrieval.service.ts` isolates the retrieval contract so embeddings can be added cleanly later.)
- **Grounding & Safety**: Retrieved article text is sanitized and wrapped inside `<evidence_document>` delimiters. Gemini (`@google/genai`) returns structured JSON with validated `articleId` citations, `evidenceStatus`, and `recommendEscalation`. Insufficient evidence or missing/failing Gemini calls safely fall back to human escalation.

## Scripts

- `npm run dev` — Run with `tsx watch`
- `npm run build` — Compile TypeScript (`tsc`) to `dist/`
- `npm run start` — Run compiled `dist/server.js`
- `npm run lint` — Run ESLint
- `npm run test` — Run Vitest + Supertest integration tests (`mongodb-memory-server`)

## API Endpoints (`/api/v1`)

- `GET /health` — Server & MongoDB connection health
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `GET /conversations`, `POST /conversations`, `GET /conversations/:id`, `PATCH /conversations/:id`
- `GET /conversations/:id/messages`, `POST /conversations/:id/messages`
- `POST /conversations/:id/ai-reply` — Persist customer message, retrieve KB evidence, generate grounded Gemini reply, and persist assistant message
- `GET /tickets`, `POST /tickets`, `GET /tickets/:id`, `PATCH /tickets/:id`, `PATCH /tickets/:id/assign`
- `GET /knowledge`, `GET /knowledge/:id`, `POST /knowledge`, `PATCH /knowledge/:id`, `DELETE /knowledge/:id`
