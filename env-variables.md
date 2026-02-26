# Environment Variables & Secrets Management

This document describes how environment variables are stored, classified, and protected across the Mini Library application.

---

## Variable Inventory

| Variable | Sensitive | Runtime | Consumed By |
|----------|-----------|---------|-------------|
| `VITE_SUPABASE_URL` | No (Publishable) | Frontend | `src/lib/supabase.ts` — Supabase client initialization |
| `VITE_SUPABASE_ANON_KEY` | No (Publishable) | Frontend | `src/lib/supabase.ts` — Supabase client initialization |
| `VITE_AI_API_URL` | No | Frontend | `src/lib/ai.ts` — Base URL for AI summarize endpoint |
| `OPENAI_API_KEY` | **Yes (Secret)** | Backend only | `server/index.mjs`, `lambda-ai/index.mjs` — OpenAI API authentication |
| `OPENAI_MODEL` | No | Backend only | `server/index.mjs`, `lambda-ai/index.mjs` — Model selection (defaults to `gpt-4.1`) |
| `PORT` | No | Backend only | `server/index.mjs` — Express server port (defaults to `3001`) |

---

## How Variables Are Stored

### Local Development (`.env.local`)

All environment variables live in a single `.env.local` file at the project root. This file is loaded by:

- **Vite** — Automatically reads `.env.local` and exposes variables prefixed with `VITE_` to the client bundle via `import.meta.env`.
- **dotenv** — The Express server (`server/index.mjs`) calls `dotenv.config()` to load non-prefixed variables like `OPENAI_API_KEY` into `process.env`.

The `.env.local` file is **never committed to version control**. The `.gitignore` file contains three rules that prevent this:

```
.env
.env.*
*.local
```

### Production — Frontend (AWS Amplify)

Frontend environment variables are set in the **AWS Amplify Console** under the branch's environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_AI_API_URL` (set to the API Gateway endpoint)

These are baked into the static JavaScript bundle at build time by Vite. Since they are publishable keys, this is safe — security is enforced by Supabase Row Level Security (RLS), not key secrecy.

### Production — Backend (AWS Lambda)

Backend secrets are configured as **Lambda environment variables** in the AWS Console:

- `OPENAI_API_KEY`
- `OPENAI_MODEL`

These are never included in the deployed code artifact (`lambda-ai-deploy.zip`). They exist only in the Lambda runtime environment.

---

## Sensitive vs Publishable — Why It Matters

### Publishable Keys (Safe in Client Bundle)

**`VITE_SUPABASE_URL`** and **`VITE_SUPABASE_ANON_KEY`** are designed to be public. Supabase's security model relies on Row Level Security (RLS) policies at the database level, not on hiding these keys. Every request is evaluated against RLS rules using the authenticated user's JWT token.

**`VITE_AI_API_URL`** is simply the API Gateway endpoint URL — a public address.

### Secret Keys (Server-Side Only)

**`OPENAI_API_KEY`** is a billing-sensitive secret. If exposed, anyone could make API calls charged to the account holder.

This key is **only ever referenced** in two server-side files:

| File | Line | Code |
|------|------|------|
| `server/index.mjs` | 58 | `const apiKey = process.env.OPENAI_API_KEY;` |
| `lambda-ai/index.mjs` | 43 | `const apiKey = process.env.OPENAI_API_KEY;` |

It is **never** imported, referenced, or accessible in any file under `src/` (the client codebase).

---

## Protection Mechanisms

### 1. Vite Build Boundary

Vite only injects variables prefixed with `VITE_` into the client bundle. The `OPENAI_API_KEY` variable (no `VITE_` prefix) is invisible to the frontend build process. There is no custom configuration in `vite.config.ts` that overrides this behavior.

### 2. Server-Side Proxy Architecture

The client never calls OpenAI directly. Instead:

1. Client sends a POST to `/api/ai/summarize` (via `src/lib/ai.ts`)
2. The server (`server/index.mjs` in dev, `lambda-ai/index.mjs` in prod) receives the request
3. The server authenticates with OpenAI using the secret key from `process.env`
4. The server returns the result to the client

This ensures the API key stays entirely on the server side.

### 3. Runtime Validation

Both server implementations validate the key's presence before attempting an OpenAI call:

```javascript
// server/index.mjs (line 58-60)
const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  return res.status(503).json({ error: "AI service not configured" });
}
```

```javascript
// lambda-ai/index.mjs (line 43-46)
const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  return { statusCode: 503, body: JSON.stringify({ error: "AI service not configured" }) };
}
```

### 4. Error Response Sanitization

When errors occur, the server returns generic error messages to the client. The actual API key is never included in error responses or logs.

### 5. Rate Limiting

Both the Express server and Lambda function implement in-memory rate limiting (10 requests per minute per IP) to prevent abuse of the AI endpoint and excessive OpenAI billing.

---

## Security Checklist

| Check | Status |
|-------|--------|
| `.env.local` is gitignored | Yes — via `*.local` and `.env.*` rules |
| `OPENAI_API_KEY` is absent from client bundle | Yes — verified by inspecting `dist/` output |
| `OPENAI_API_KEY` has no `VITE_` prefix | Yes — Vite cannot inject it |
| No `src/` file references `OPENAI_API_KEY` | Yes — only `server/` and `lambda-ai/` |
| Production secrets are in AWS Lambda env vars, not in code | Yes |
| Supabase security relies on RLS, not key secrecy | Yes |
| AI endpoint has rate limiting | Yes — 10 req/min/IP |
| Error responses do not leak secrets | Yes |
