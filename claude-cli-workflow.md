# How Claude CLI Built Mini Library — End-to-End Workflow

This document details how **Claude Code** (Claude CLI) was used as the primary development tool to implement, test, deploy, and document the entire Mini Library application from start to finish.

---

## What Is Claude Code?

Claude Code is Anthropic's official command-line interface for Claude. It is an interactive AI agent that operates directly in the terminal, with full access to the filesystem, shell, and a rich ecosystem of MCP (Model Context Protocol) tools. Unlike chat-based AI assistants, Claude Code can read files, write code, run commands, interact with browsers, and orchestrate complex multi-step workflows autonomously.

---

## MCP Tools & Agents Used

### 1. Playwright MCP (`mcp__playwright`)

The **Playwright MCP server** was the primary tool for end-to-end testing. It provides Claude Code with direct browser automation capabilities — no test scripts need to be written beforehand. Claude Code interacts with a live browser session through structured tool calls.

**Tools used from Playwright MCP:**

| Tool | Purpose |
|------|---------|
| `browser_navigate` | Navigate to URLs (login page, book details, admin panel) |
| `browser_snapshot` | Capture accessibility tree to understand page structure and find interactive elements |
| `browser_click` | Click buttons (Sign in, Check Out, Check In, AI Summary, Delete) |
| `browser_fill_form` | Fill form fields (email, password, book title, borrower name) |
| `browser_take_screenshot` | Capture visual evidence as PNG files |
| `browser_run_code` | Execute custom Playwright JS (e.g., wait for loading, evaluate state) |
| `browser_select_option` | Select dropdown values (genre, status filter) |
| `browser_console_messages` | Monitor browser console for errors during testing |

**How it worked in practice:**
- Claude Code navigated to the production Amplify URL
- Filled in login credentials and clicked Sign In
- Verified page content by reading the accessibility snapshot
- Clicked through every feature (CRUD, checkout, checkin, AI summary, admin panel)
- Captured screenshots at each step as evidence
- Tested both admin and member roles
- Verified error handling (wrong password, 404 pages, unauthorized access)

### 2. Supabase MCP (`mcp__supabase`)

The **Supabase MCP server** provided direct database access for executing SQL migrations, querying tables, and managing the database schema without leaving the CLI.

**Tools used from Supabase MCP:**

| Tool | Purpose |
|------|---------|
| `execute_sql` | Run SQL queries (create policies, insert users, update roles, confirm emails) |
| `apply_migration` | Apply database schema changes |
| `list_tables` | Inspect existing table structure |
| `get_project` | Retrieve project configuration details |

**Key operations performed:**
- Applied RLS policy migration to allow all authenticated users to checkout/checkin books
- Created test users (admin@minilib.com, member@minilib.com) via Supabase Auth API
- Confirmed email addresses for test users
- Created corresponding profile rows with correct roles
- Debugged RLS policy issues when raw SQL user creation failed

### 3. Built-in Claude Code Tools

Claude Code's core toolset was used throughout every phase:

| Tool | Usage |
|------|-------|
| **Read** | Read every source file in the project for deep analysis before making changes |
| **Write** | Create new files (documentation, migration SQL, evidence markdown) |
| **Edit** | Modify existing files with precise string replacements (Login.tsx, BookDetails.tsx, .gitignore, .env.local) |
| **Glob** | Find files by pattern (e.g., all `.tsx` pages, all `.sql` migrations) |
| **Grep** | Search across the codebase (e.g., find all references to `canWriteBooks`, `OPENAI_API_KEY`) |
| **Bash** | Run shell commands (npm build, AWS CLI deployments, git operations, zip packaging) |

---

## Phase-by-Phase Workflow

### Phase 1: Deep Codebase Analysis

Claude Code began by reading **every file** in the repository — source code, configuration, SQL schemas, deployment scripts, environment files. This comprehensive analysis produced a complete understanding of:

- Project architecture (React SPA + Supabase + Express + Lambda)
- Authentication flow (Google OAuth via Supabase Auth)
- Role-based access control (admin, librarian, member)
- Database schema and RLS policies
- AI integration (OpenAI via server-side proxy)
- Deployment pipeline (AWS Amplify + Lambda + API Gateway)

**Output:** Six documentation files — `architecture.md`, `techstack.md`, `authentication.md`, `functionalities.md`, `devops.md`, `deploymentsteps.md`

### Phase 2: Git Hygiene & Cleanup

Before any feature work, Claude Code identified files that should not be tracked in version control:

- Analyzed git status and untracked files
- Updated `.gitignore` to exclude: `*.zip`, `deploy-output.json`, `deploy7.json`, `upload-url.txt`, `create-zip.mjs`, `amplify-rules.json`, `amplify-update.json`, `bun.lockb`, `lambda-ai/package-lock.json`
- Removed already-tracked files (`upload-url.txt`, `bun.lockb`) from git index
- Committed the cleanup along with the documentation files

### Phase 3: Feature Implementation

#### Email/Password Authentication

Claude Code modified `src/pages/Login.tsx` to add:
- Email and password input fields
- Form submission handler using `supabase.auth.signInWithPassword()`
- Loading state and inline error display
- Visual "or continue with" divider between email form and Google OAuth button

#### Checkout/Checkin Bug Fix

Claude Code identified that the checkout/checkin buttons were incorrectly gated behind `canWriteBooks` (admin/librarian only). The fix in `src/pages/BookDetails.tsx`:
- Moved the Check Out / Check In buttons **outside** the `canWriteBooks` conditional block
- Kept Edit, Delete, and AI Summary inside the admin-only guard
- Applied a corresponding RLS policy in Supabase allowing all authenticated users to update books

#### Test User Creation

Creating test users required multiple approaches due to Supabase Auth constraints:
1. **Attempt 1:** Raw SQL INSERT into `auth.users` — Failed (GoTrue returned "Database error querying schema")
2. **Attempt 2:** Added `confirmed_at` column — Failed (generated column, can't insert)
3. **Attempt 3:** Used `supabase.auth.signUp()` via Playwright MCP's `browser_evaluate` — **Succeeded**
4. Confirmed emails and created profile rows via SQL

### Phase 4: Deployment to AWS

Claude Code executed the full deployment pipeline using the AWS CLI with the `moh-cli` profile:

1. **Build:** `npm run build` — Produced optimized `dist/` bundle
2. **Create deployment:** `aws amplify create-deployment --app-id dokygxmqdcicd --branch-name main`
3. **Package:** `node create-zip.mjs` — Created `dist-deploy-fixed.zip`
4. **Upload:** `curl -T dist-deploy-fixed.zip "<presigned-s3-url>"`
5. **Deploy:** `aws amplify start-deployment --app-id dokygxmqdcicd --branch-name main --job-id <id>`
6. **Verify:** `aws amplify get-job` — Confirmed deployment status `SUCCEED`

When the AI feature failed in production (returning HTML instead of JSON), Claude Code:
- Diagnosed the root cause: empty `VITE_AI_API_URL` in the production build
- Found the API Gateway endpoint via `aws apigatewayv2 get-apis`
- Updated `.env.local` with the correct endpoint
- Rebuilt and redeployed (Amplify job 11)

### Phase 5: End-to-End Testing

Claude Code performed **16 comprehensive E2E tests** against the live production deployment using Playwright MCP:

| # | Test | Result |
|---|------|--------|
| 1 | Login page renders with email/password form | Pass |
| 2 | Admin login with email/password | Pass |
| 3 | Add a new book (Dune) | Pass |
| 4 | Checkout a book (admin) | Pass |
| 5 | Checkin a book (admin) | Pass |
| 6 | Member login with email/password | Pass |
| 7 | Member book detail (only Check Out visible, no Edit/Delete/AI) | Pass |
| 8 | Member checkout a book | Pass |
| 9 | Member checkin a book | Pass |
| 10 | Search filter by title/author | Pass |
| 11 | Status filter (Available/Borrowed) | Pass |
| 12 | Member blocked from /admin route | Pass |
| 13 | Admin panel shows users and role management | Pass |
| 14 | Wrong password displays error message | Pass |
| 15 | 404 page for unknown routes | Pass |
| 16 | AI Summary generation (summary + tags + persistence after reload) | Pass |

Each test was documented with screenshots saved to the `evidence/` directory.

### Phase 6: Documentation

Claude Code generated all project documentation by analyzing the codebase and writing structured markdown files:

- `architecture.md` — System architecture, component hierarchy, data flow
- `techstack.md` — Technology stack with versions and rationale
- `authentication.md` — Auth flows, role-based access, RLS policies
- `functionalities.md` — Feature descriptions and user workflows
- `devops.md` — Infrastructure, CI/CD, monitoring
- `deploymentsteps.md` — Step-by-step deployment guide
- `env-variables.md` — Environment variables and secrets management
- `delivery-email.md` — Professional delivery email with test credentials
- `claude-cli-workflow.md` — This document

---

## Key Problem-Solving Moments

### 1. AWS Profile Misconfiguration
Claude Code initially tried to use a wrong AWS profile. After being corrected, it read `.env.local` to identify the correct profile (`moh-cli`) and used `AWS_PROFILE=moh-cli` for all subsequent AWS CLI commands.

### 2. Supabase Auth User Creation
Raw SQL inserts into `auth.users` don't work with GoTrue's expectations. Claude Code pivoted to using the Supabase Auth API (`signUp`) via browser evaluation, which properly creates users through the official authentication flow.

### 3. Stuck Amplify Deployment
An in-progress Amplify job blocked new deployments. Claude Code resolved this by running `aws amplify stop-job` to cancel the stuck job, then creating a fresh deployment.

### 4. AI Endpoint Returning HTML
In production, the AI endpoint returned `<!doctype html>` instead of JSON because `VITE_AI_API_URL` was empty. Claude Code diagnosed this by reading the error message, checked the API Gateway configuration, updated the environment variable, rebuilt, and redeployed — all within minutes.

---

## What Makes This Workflow Unique

1. **No context switching** — Code analysis, implementation, deployment, and testing all happened in one continuous CLI session without switching between IDE, browser, terminal, and AWS console.

2. **Real browser testing** — Playwright MCP enabled testing against the actual production URL with real user interactions, not mocked environments.

3. **Iterative debugging** — When something failed (user creation, deployment, AI endpoint), Claude Code diagnosed the issue in real-time, tried alternative approaches, and resolved it without manual intervention.

4. **Full traceability** — Every action (file read, code change, shell command, browser interaction) was logged in the conversation, creating a complete audit trail of the development process.

5. **Documentation as a byproduct** — Because Claude Code understood the entire codebase, it generated accurate documentation that reflects the actual implementation rather than aspirational specs.
