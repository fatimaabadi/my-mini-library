# DevOps

## Overview

The project uses a two-tier deployment model: the React SPA frontend is hosted on **AWS Amplify**, and the AI backend runs as an **AWS Lambda function** behind **API Gateway**. The database and authentication are managed by **Supabase Cloud**.

---

## Infrastructure Diagram

```
┌─────────────────────────────────────────────────────────┐
│                      AWS Cloud                          │
│                                                         │
│  ┌─────────────────────────┐  ┌──────────────────────┐  │
│  │     AWS Amplify         │  │  API Gateway (HTTP)  │  │
│  │                         │  │                      │  │
│  │  Static SPA Hosting     │  │  POST /api/ai/       │  │
│  │  ├── index.html         │  │    summarize         │  │
│  │  ├── assets/            │  └──────────┬───────────┘  │
│  │  └── SPA rewrite rules  │             │              │
│  │                         │             ▼              │
│  │  App ID: dokygxmqdcicd  │  ┌──────────────────────┐  │
│  │  Branch: main           │  │  AWS Lambda           │  │
│  └─────────────────────────┘  │                      │  │
│                               │  library-ai-summarize│  │
│                               │  Runtime: Node.js    │  │
│                               │  Handler: index.mjs  │  │
│                               │                      │  │
│                               │  Env: OPENAI_API_KEY │  │
│                               │       OPENAI_MODEL   │  │
│                               └──────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────┐
│                 Supabase Cloud                          │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │ PostgreSQL   │  │ Auth Service │  │ RLS Policies  │  │
│  │ - profiles   │  │ Google OAuth │  │               │  │
│  │ - books      │  │              │  │               │  │
│  └─────────────┘  └──────────────┘  └───────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## Build System

### Scripts (`package.json`)

| Script | Command | Purpose |
|--------|---------|---------|
| `dev` | `concurrently "vite" "node server/index.mjs"` | Run frontend (port 8080) + API server (port 3001) |
| `dev:client` | `vite` | Frontend only |
| `dev:server` | `node server/index.mjs` | API server only |
| `build` | `vite build` | Production build → `dist/` |
| `build:dev` | `vite build --mode development` | Development build |
| `start` | `node server/index.mjs` | Start API server (production) |
| `lint` | `eslint .` | Run ESLint checks |
| `preview` | `vite preview` | Preview production build locally |
| `test` | `vitest run` | Run tests once |
| `test:watch` | `vitest` | Run tests in watch mode |

### Vite Configuration

- **Dev server port:** 8080
- **API proxy:** `/api` → `http://localhost:3001` (dev only)
- **HMR overlay:** Disabled
- **Plugins:** `@vitejs/plugin-react-swc` + `lovable-tagger` (dev only)
- **Path alias:** `@` → `./src`

---

## Environment Variables

### Frontend (Vite — `VITE_` prefix)

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_SUPABASE_URL` | Supabase project URL | Yes |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable anon key | Yes |
| `VITE_AI_API_URL` | AI API base URL (empty for dev proxy, API Gateway URL for prod) | Yes (prod) |

### Backend (Server / Lambda)

| Variable | Description | Required |
|----------|-------------|----------|
| `OPENAI_API_KEY` | OpenAI API secret key | Yes |
| `OPENAI_MODEL` | OpenAI model name (default: `gpt-4.1`) | No |
| `PORT` | Express server port (default: `3001`) | No |

### File Location
- `.env.local` — Local development (gitignored via `*.local` and `.env.*` patterns)
- Lambda environment variables configured in AWS Console

---

## Testing

### Framework
- **Vitest** with jsdom environment
- **@testing-library/react** for component testing
- **@testing-library/jest-dom** for enhanced DOM assertions

### Configuration (`vitest.config.ts`)
- Environment: `jsdom`
- Globals: enabled
- Setup file: `src/test/setup.ts` (jest-dom + matchMedia mock)
- Include pattern: `src/**/*.{test,spec}.{ts,tsx}`

### Current Tests
- `src/test/example.test.ts` — Smoke test (always passes)

### E2E Evidence
- Manual E2E testing documented in `evidence/e2e-ai-feature.md`
- Screenshots captured for each test step in `evidence/` directory

---

## Linting

### ESLint Configuration (`eslint.config.js`)
- Flat config format (ESLint 9)
- Extends: `@eslint/js` recommended + `typescript-eslint` recommended
- Plugins: `react-hooks`, `react-refresh`
- Rules:
  - React hooks rules (recommended)
  - `react-refresh/only-export-components`: warn (allows constant exports)
  - `@typescript-eslint/no-unused-vars`: off
- Ignores: `dist/`

---

## TypeScript Configuration

### Project References (`tsconfig.json`)
- References `tsconfig.app.json` (src/) and `tsconfig.node.json` (tooling)
- Path alias: `@/*` → `./src/*`
- Relaxed settings: `strict: false`, `noImplicitAny: false`

### App Config (`tsconfig.app.json`)
- Target: ES2020
- Module: ESNext (bundler resolution)
- JSX: react-jsx
- No emit (Vite handles bundling)
- Includes: `src/`

---

## Rate Limiting

Both the Express server and Lambda function implement in-memory rate limiting:
- **Limit:** 10 requests per minute per IP address
- **Implementation:** In-memory Map with periodic cleanup
- **Scope:** Per-process (resets on server restart / Lambda cold start)

---

## Monitoring & Logging

- Express server logs OpenAI errors to `console.error` with status, message, and code
- Lambda logs are captured by CloudWatch
- Client-side errors logged to `console.error`
- 404 route access logged to console
- No structured logging or external monitoring service configured
