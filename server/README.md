# Kairo Backend Server (Milestone 2)

Node.js + Express + TypeScript + MongoDB (Mongoose) REST API under `/api/v1`.

## Setup

1. Copy `.env.example` to `.env` and configure `MONGODB_URI` and a strong `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies and run:
   ```bash
   npm install
   npm run dev
   ```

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
- `GET /tickets`, `POST /tickets`, `GET /tickets/:id`, `PATCH /tickets/:id`, `PATCH /tickets/:id/assign`
- `GET /knowledge`, `GET /knowledge/:id`, `POST /knowledge`, `PATCH /knowledge/:id`, `DELETE /knowledge/:id`
