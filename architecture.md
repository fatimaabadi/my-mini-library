# Architecture

## Overview

**Mini Library** is a full-stack library management system built as a React Single Page Application (SPA) with a Node.js/Express backend API and Supabase (PostgreSQL) as the database. The application follows a client-server architecture with a clear separation between the frontend SPA, a lightweight API server (for AI features), and the Supabase BaaS layer.

---

## High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser (Client)                     │
│  ┌───────────────────────────────────────────────────────┐  │
│  │         React SPA (Vite + TypeScript + shadcn/ui)     │  │
│  │                                                       │  │
│  │  main.tsx → App.tsx → BrowserRouter                   │  │
│  │    ├── AuthProvider (React Context)                   │  │
│  │    ├── LibraryProvider (React Context)                │  │
│  │    └── Routes                                         │  │
│  │         ├── / .............. Login (Google OAuth)      │  │
│  │         ├── /books ......... BooksList                 │  │
│  │         ├── /books/new ..... BookForm (Add)            │  │
│  │         ├── /books/:id ..... BookDetails               │  │
│  │         ├── /books/:id/edit  BookForm (Edit)           │  │
│  │         ├── /admin ......... Admin (Role Management)   │  │
│  │         └── * .............. NotFound (404)            │  │
│  └───────────────────────────────────────────────────────┘  │
│         │                              │                    │
│         │ Supabase JS Client           │ fetch /api/ai/*    │
│         ▼                              ▼                    │
└─────────┬──────────────────────────────┬────────────────────┘
          │                              │
          ▼                              ▼
┌──────────────────┐      ┌──────────────────────────┐
│   Supabase BaaS  │      │  Express API Server      │
│                  │      │  (server/index.mjs)      │
│  ┌────────────┐  │      │  Port: 3001              │
│  │ PostgreSQL │  │      │                          │
│  │  - profiles│  │      │  POST /api/ai/summarize  │
│  │  - books   │  │      │    ├── Rate limiter      │
│  ├────────────┤  │      │    ├── Input validation   │
│  │ Auth       │  │      │    └── OpenAI API call    │
│  │ (Google    │  │      │                          │
│  │  OAuth)    │  │      │  Static file serving     │
│  ├────────────┤  │      │  (production dist/)      │
│  │ Row Level  │  │      └──────────┬───────────────┘
│  │ Security   │  │                 │
│  └────────────┘  │                 ▼
└──────────────────┘      ┌──────────────────────────┐
                          │     OpenAI API           │
                          │     (gpt-4.1)            │
                          └──────────────────────────┘
```

**Production variant:** The Express server is replaced by an **AWS Lambda function** (`lambda-ai/index.mjs`) behind **API Gateway**, so the frontend calls the Lambda endpoint instead of `localhost:3001`.

---

## Directory Structure

```
lovable/
├── index.html                  # SPA entry HTML
├── package.json                # Dependencies & scripts
├── vite.config.ts              # Vite bundler config (proxy, plugins)
├── tailwind.config.ts          # Tailwind CSS theme & design tokens
├── tsconfig.json               # TypeScript project references
├── tsconfig.app.json           # TS config for src/
├── tsconfig.node.json          # TS config for Node tooling
├── vitest.config.ts            # Vitest test runner config
├── eslint.config.js            # ESLint flat config
├── postcss.config.js           # PostCSS (Tailwind + Autoprefixer)
├── components.json             # shadcn/ui component config
├── .env.local                  # Environment variables (gitignored)
│
├── src/                        # Frontend source code
│   ├── main.tsx                # React entry point
│   ├── App.tsx                 # Root component: providers, routing
│   ├── App.css                 # (unused/empty)
│   ├── index.css               # Global CSS: Tailwind layers + CSS vars
│   ├── vite-env.d.ts           # Vite type declarations
│   │
│   ├── components/
│   │   ├── AppLayout.tsx       # Authenticated shell (Navbar + Outlet)
│   │   ├── Navbar.tsx          # Top navigation bar
│   │   ├── NavLink.tsx         # Enhanced NavLink wrapper
│   │   ├── RequireAuth.tsx     # Route guard: must be logged in
│   │   ├── RequireAdmin.tsx    # Route guard: must be admin
│   │   └── ui/                 # ~40 shadcn/ui primitives
│   │
│   ├── context/
│   │   ├── AuthContext.tsx      # Auth state, profile, roles, signOut
│   │   └── LibraryContext.tsx   # Books CRUD, checkout/checkin
│   │
│   ├── pages/
│   │   ├── Login.tsx           # Google OAuth sign-in page
│   │   ├── BooksList.tsx       # Searchable/filterable books table
│   │   ├── BookDetails.tsx     # Single book view + actions
│   │   ├── BookForm.tsx        # Add/Edit book form (Zod validated)
│   │   ├── Admin.tsx           # User role management panel
│   │   ├── Index.tsx           # Unused fallback page
│   │   └── NotFound.tsx        # 404 page
│   │
│   ├── lib/
│   │   ├── supabase.ts         # Supabase client instance
│   │   ├── ai.ts               # Client-side AI API caller
│   │   └── utils.ts            # cn() utility (clsx + tailwind-merge)
│   │
│   ├── types/
│   │   └── book.ts             # Book interface, rowToBook, bookToRow
│   │
│   ├── data/
│   │   └── mock-books.ts       # Seed/demo data (6 books)
│   │
│   ├── hooks/
│   │   ├── use-toast.ts        # Toast hook
│   │   └── use-mobile.tsx      # Mobile breakpoint hook
│   │
│   └── test/
│       ├── setup.ts            # Vitest setup (jest-dom, matchMedia mock)
│       └── example.test.ts     # Smoke test
│
├── server/
│   └── index.mjs               # Express API server (dev + production)
│
├── lambda-ai/
│   ├── index.mjs               # AWS Lambda handler (AI summarize)
│   └── package.json            # Lambda-specific dependencies
│
├── supabase/
│   ├── schema.sql              # Full DB schema (profiles, books, RLS)
│   └── migrate-fix-rls.sql     # Migration: fix RLS infinite recursion
│
├── evidence/                    # E2E test screenshots & report
│   └── e2e-ai-feature.md
│
├── create-zip.mjs              # Custom ZIP creator for Amplify deploy
├── amplify-rules.json          # AWS Amplify SPA rewrite rules
├── amplify-update.json         # Amplify app config (appId + rules)
└── .lovable/
    └── plan.md                 # Original feature plan
```

---

## State Management

The app uses **React Context** for global state — no external state library (Redux, Zustand, etc.):

| Context | File | Responsibility |
|---------|------|----------------|
| `AuthContext` | `src/context/AuthContext.tsx` | Session, user, profile, roles, signOut |
| `LibraryContext` | `src/context/LibraryContext.tsx` | Books array, CRUD, checkout/checkin |

**Data flow:**
1. `AuthProvider` wraps the entire app. On mount, it calls `supabase.auth.getSession()` and listens to `onAuthStateChange`. When a user is detected, it fetches/creates a `profiles` row.
2. `LibraryProvider` fetches all books from Supabase on mount. All mutations (add, update, delete, checkOut, checkIn) go through Supabase and re-fetch the full list.

`@tanstack/react-query` (QueryClient) is initialized in `App.tsx` but is **not actively used** for data fetching — the contexts handle this directly via the Supabase client.

---

## Routing Architecture

| Path | Component | Guard | Description |
|------|-----------|-------|-------------|
| `/` | `Login` | None | Google OAuth login page |
| `/books` | `BooksList` | `RequireAuth` | Searchable books table |
| `/books/new` | `BookForm` | `RequireAuth` | Add new book |
| `/books/:id` | `BookDetails` | `RequireAuth` | Book detail + actions |
| `/books/:id/edit` | `BookForm` | `RequireAuth` | Edit existing book |
| `/admin` | `Admin` | `RequireAuth` + `RequireAdmin` | Role management |
| `*` | `NotFound` | None | 404 fallback |

Authenticated routes are nested under `<RequireAuth><AppLayout /></RequireAuth>`, which renders the `Navbar` and an `<Outlet />` for child routes.

---

## Database Schema (Supabase PostgreSQL)

### `profiles` table
| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` (PK) | References `auth.users(id)` |
| `role` | `text` | `'admin'`, `'librarian'`, or `'member'` (default) |
| `full_name` | `text` | Nullable |
| `created_at` | `timestamptz` | Default `now()` |

### `books` table
| Column | Type | Notes |
|--------|------|-------|
| `id` | `uuid` (PK) | Auto-generated |
| `title` | `text` | Required |
| `author` | `text` | Required |
| `isbn` | `text` | Default `''` |
| `published_year` | `int` | |
| `genre` | `text` | Default `'Other'` |
| `description` | `text` | Default `''` |
| `status` | `text` | `'AVAILABLE'` or `'BORROWED'` |
| `borrower_name` | `text` | Nullable |
| `due_date` | `text` | Nullable |
| `ai_summary` | `text` | AI-generated summary |
| `ai_tags` | `text[]` | AI-generated tags array |
| `created_at` | `timestamptz` | |
| `updated_at` | `timestamptz` | Auto-updated via trigger |

### Row Level Security (RLS)
- **profiles:** Users can read/insert/update their own row. Admins can read all and update any role.
- **books:** Any authenticated user can read. Only `admin` or `librarian` can insert/update/delete.
- A `SECURITY DEFINER` helper function `get_my_role()` prevents RLS infinite recursion when checking the caller's role.

---

## API Layer

### Client → Supabase (Direct)
All CRUD operations for books and profiles go directly through the Supabase JS client (`@supabase/supabase-js`). RLS policies enforce authorization at the database level.

### Client → Express/Lambda → OpenAI (AI Feature)
The AI summary feature uses a server-side proxy to keep the OpenAI API key secret:

1. Client calls `POST /api/ai/summarize` with `{ title, author, genre, description }`
2. Server validates input, checks rate limit (10 req/min/IP)
3. Server calls OpenAI Chat Completions API (model: `gpt-4.1`)
4. Server returns `{ summary, tags }` to the client
5. Client writes the result to Supabase via `updateBook()`

### Development Proxy
In dev mode, Vite proxies `/api` requests to `http://localhost:3001` (the Express server). In production, `VITE_AI_API_URL` points to the AWS API Gateway Lambda endpoint.

---

## Key Design Decisions

1. **Supabase as BaaS** — Eliminates the need for a custom auth/database server. RLS provides row-level authorization at the DB layer.
2. **Server-side AI proxy** — Keeps the `OPENAI_API_KEY` secret; never exposed to the browser.
3. **React Context over Redux** — Sufficient for the app's scale; no complex cross-cutting state.
4. **shadcn/ui components** — Copy-pasted Radix UI primitives with Tailwind styling; fully customizable, no black-box library.
5. **Dual deployment targets** — Express server for dev/simple hosting; Lambda for serverless production.
6. **Case conversion layer** — `rowToBook()` / `bookToRow()` functions bridge Supabase's snake_case columns with the frontend's camelCase TypeScript interfaces.
