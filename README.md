# Mini Library

A full-stack library management application with dual authentication (Google OAuth + email/password), role-based access control, AI-powered book insights, and a complete checkout/checkin workflow.

**Live:** [https://main.dokygxmqdcicd.amplifyapp.com](https://main.dokygxmqdcicd.amplifyapp.com)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| State | React Context (AuthContext, LibraryContext), TanStack React Query |
| Routing | React Router DOM v6 with route guards |
| Database | Supabase PostgreSQL with Row Level Security (RLS) |
| Authentication | Supabase Auth (Google OAuth + email/password) |
| AI Backend | OpenAI GPT-4.1 via Express.js (dev) / AWS Lambda (prod) |
| Hosting | AWS Amplify (frontend), AWS API Gateway + Lambda (AI endpoint) |

---

## Features

- **Dual Authentication** — Sign in with Google OAuth or email/password credentials via Supabase Auth.
- **Book Management (CRUD)** — Add, edit, delete books with title, author, ISBN, genre, published year, and description. Admin and librarian roles only.
- **Checkout / Checkin** — All authenticated users can checkout available books (with borrower name and due date) and checkin borrowed books.
- **AI-Powered Summaries** — Generate AI summaries and keyword tags for any book using OpenAI GPT-4.1. Summaries persist in the database.
- **Search & Filtering** — Real-time search by title, author, ISBN, or genre. Filter by status (All, Available, Borrowed).
- **Role-Based Access Control** — Three roles enforced at both UI and database level via RLS policies.
- **Admin Panel** — View all registered users and manage their roles (admin only).
- **Responsive Design** — Clean, modern interface that works across desktop and mobile devices.
- **SPA Routing** — Client-side routing with proper 404 handling and deep link support.

---

## Roles & Permissions

| Capability | Admin | Librarian | Member |
|-----------|:-----:|:---------:|:------:|
| View books | Yes | Yes | Yes |
| Checkout / Checkin books | Yes | Yes | Yes |
| Add / Edit / Delete books | Yes | Yes | No |
| Generate AI summaries | Yes | Yes | No |
| Manage user roles (Admin panel) | Yes | No | No |

- The **Admin** nav link only appears for admins.
- The **Add Book** button only appears for admins and librarians.
- **Edit**, **Delete**, and **AI Summary** buttons on book details are hidden for members.
- All permissions are enforced at the database level via Supabase RLS policies.

---

## Project Structure

```
src/
├── components/
│   ├── AppLayout.tsx          # Shell with Navbar + Outlet
│   ├── Navbar.tsx             # Top nav (role-aware links)
│   ├── NavLink.tsx            # Active-state nav link
│   ├── RequireAuth.tsx        # Auth guard (redirects to login)
│   ├── RequireAdmin.tsx       # Admin guard (redirects to /books)
│   └── ui/                    # shadcn/ui components (30+)
├── context/
│   ├── AuthContext.tsx         # Auth state, profile, role helpers
│   └── LibraryContext.tsx      # Book CRUD, checkout/checkin via Supabase
├── lib/
│   ├── supabase.ts            # Supabase client initialization
│   ├── ai.ts                  # AI summary API client
│   └── utils.ts               # Utility functions (cn)
├── pages/
│   ├── Login.tsx              # Email/password + Google OAuth login
│   ├── BooksList.tsx          # Book list with search and status filter
│   ├── BookDetails.tsx        # Book detail + checkout/checkin + AI
│   ├── BookForm.tsx           # Add/Edit book form
│   ├── Admin.tsx              # User role management (admin only)
│   ├── Index.tsx              # Landing redirect
│   └── NotFound.tsx           # 404 page
├── types/
│   └── book.ts                # Book type definitions + DB row mappers
├── data/
│   └── mock-books.ts          # Sample book data
└── App.tsx                    # Routes and provider hierarchy

server/
└── index.mjs                  # Express.js AI proxy (local development)

lambda-ai/
├── index.mjs                  # AWS Lambda AI handler (production)
└── package.json               # Lambda dependencies (openai)

supabase/
├── schema.sql                 # DB schema, RLS policies, triggers
├── migrate-fix-rls.sql        # RLS policy fix migration
└── migration-checkin-and-email-auth.sql  # Checkin + email auth migration
```

---

## Local Development Setup

### Prerequisites

- Node.js v18+
- npm
- A Supabase project ([supabase.com/dashboard](https://supabase.com/dashboard))
- An OpenAI API key ([platform.openai.com](https://platform.openai.com))

### 1. Install Dependencies

```bash
git clone <YOUR_GIT_URL>
cd mini-library
npm install
```

### 2. Create `.env.local`

Create a file called `.env.local` in the project root:

```env
VITE_SUPABASE_URL=https://<YOUR_PROJECT_REF>.supabase.co
VITE_SUPABASE_ANON_KEY=<YOUR_SUPABASE_ANON_KEY>

OPENAI_API_KEY=<YOUR_OPENAI_API_KEY>
OPENAI_MODEL=gpt-4.1

# Empty for local dev (Vite proxy handles /api routing to Express server)
VITE_AI_API_URL=
```

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` — Find these in Supabase → Settings → API. Use the **anon/public** key (not the service-role key).
- `OPENAI_API_KEY` — Your OpenAI secret key. This is **never** exposed to the client.

### 3. Set Up the Database

1. Open your Supabase project → **SQL Editor**.
2. Paste and run the contents of `supabase/schema.sql`.
3. Then run `supabase/migration-checkin-and-email-auth.sql`.
4. If you encounter RLS recursion errors, also run `supabase/migrate-fix-rls.sql`.

This creates:
- `profiles` table with role-based RLS policies
- `books` table with RLS policies for CRUD and checkout/checkin
- `get_my_role()` security definer function
- `updated_at` trigger on books

### 4. Configure Google OAuth

1. Go to Supabase → **Authentication** → **Providers** → **Google**.
2. Enable it and add your **Google Client ID** and **Client Secret**.
3. Register the Supabase callback URL in Google Cloud Console.
4. Go to Supabase → **Authentication** → **URL Configuration**:
   - **Site URL:** `http://localhost:8080`
   - **Additional Redirect URLs:** `http://localhost:8080`

### 5. Start the Development Servers

```bash
npm run dev
```

This starts:
- **Vite dev server** on `http://localhost:8080` (frontend)
- **Express API server** on `http://localhost:3001` (AI backend)
- Vite proxies `/api` requests to the Express server automatically

### 6. Bootstrap Your Admin Role

After your first login:

1. Go to Supabase → **Authentication** → **Users** and copy your user UUID.
2. Go to Supabase → **SQL Editor** and run:

```sql
UPDATE profiles SET role = 'admin' WHERE id = '<YOUR_USER_UUID>';
```

Now you have full admin access in the app.

---

## Environment Variables

| Variable | Sensitive | Runtime | Purpose |
|----------|:---------:|---------|---------|
| `VITE_SUPABASE_URL` | No | Frontend | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | No | Frontend | Supabase publishable key (security via RLS) |
| `VITE_AI_API_URL` | No | Frontend | AI endpoint URL (empty for local dev) |
| `OPENAI_API_KEY` | **Yes** | Backend only | OpenAI API authentication |
| `OPENAI_MODEL` | No | Backend only | OpenAI model (defaults to `gpt-4.1`) |

- Variables prefixed with `VITE_` are injected into the client bundle by Vite.
- `OPENAI_API_KEY` is **never** exposed to the frontend — it only exists on the server side.
- See `env-variables.md` for a detailed secrets management guide.

---

## Production Deployment

The application is deployed on AWS:

- **Frontend:** AWS Amplify (static SPA hosting with SPA rewrite rules)
- **AI Backend:** AWS Lambda + API Gateway

See `deploymentsteps.md` for the full step-by-step deployment guide covering:
- Supabase setup and configuration
- AWS Amplify deployment
- AWS Lambda packaging and deployment
- API Gateway CORS configuration
- Environment variable management

### Quick Deploy (Frontend Update)

```bash
# 1. Build
npm run build

# 2. Create deployment
AWS_PROFILE=<your-profile> aws amplify create-deployment --app-id <app-id> --branch-name main

# 3. Package
node create-zip.mjs

# 4. Upload
curl -T dist-deploy-fixed.zip "<zipUploadUrl>"

# 5. Deploy
AWS_PROFILE=<your-profile> aws amplify start-deployment --app-id <app-id> --branch-name main --job-id <jobId>
```

---

## Database Schema

### `profiles` Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | References `auth.users.id` |
| `role` | text | `admin`, `librarian`, or `member` (default: `member`) |
| `full_name` | text | User display name |
| `created_at` | timestamptz | Auto-set on insert |

### `books` Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Auto-generated |
| `title` | text | Book title |
| `author` | text | Book author |
| `isbn` | text | ISBN number |
| `published_year` | integer | Publication year |
| `genre` | text | Book genre |
| `description` | text | Book description |
| `status` | text | `AVAILABLE` or `BORROWED` |
| `borrower_name` | text | Current borrower (null if available) |
| `due_date` | date | Return due date (null if available) |
| `ai_summary` | text | AI-generated summary |
| `ai_tags` | text[] | AI-generated keyword tags |
| `created_at` | timestamptz | Auto-set on insert |
| `updated_at` | timestamptz | Auto-updated via trigger |

### RLS Policies

| Policy | Table | Action | Rule |
|--------|-------|--------|------|
| Authenticated users can read books | books | SELECT | `auth.uid() IS NOT NULL` |
| Admin/librarian can insert books | books | INSERT | `get_my_role() IN ('admin','librarian')` |
| Admin/librarian can update books | books | UPDATE | `get_my_role() IN ('admin','librarian')` |
| Authenticated users can checkout/checkin | books | UPDATE | `auth.uid() IS NOT NULL` |
| Admin/librarian can delete books | books | DELETE | `get_my_role() IN ('admin','librarian')` |

---

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start frontend (port 8080) + API server (port 3001) concurrently |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview production build locally |
| `npm test` | Run unit tests with Vitest |
| `npm run lint` | Lint with ESLint |

---

## Documentation

| File | Description |
|------|-------------|
| `architecture.md` | System architecture and component hierarchy |
| `techstack.md` | Technology stack details and versions |
| `authentication.md` | Authentication and authorization flows |
| `functionalities.md` | Feature descriptions and user workflows |
| `devops.md` | DevOps and infrastructure overview |
| `deploymentsteps.md` | Step-by-step deployment guide |
| `env-variables.md` | Environment variables and secrets management |
| `claude-cli-workflow.md` | How Claude CLI was used to build and test this project |

---

## Testing

End-to-end testing was performed using Playwright against the live production deployment. All 16 test scenarios passed:

- Login (email/password for both admin and member)
- Book CRUD operations (add, edit, delete)
- Checkout and checkin (both admin and member roles)
- Role-based restrictions (member cannot edit/delete/AI)
- Search and status filtering
- Admin panel access control
- AI summary generation and persistence
- Error handling (wrong password, 404 pages)

Test evidence (screenshots) is available in the `evidence/` directory.

---

## Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| Blank page on Amplify | Missing SPA rewrite rules | Apply custom rules (see `deploymentsteps.md`) |
| Google login fails | Missing redirect URI | Add your domain to Supabase Auth → Google → Redirect URIs |
| AI Summary returns error | Missing or wrong `VITE_AI_API_URL` | Set to your API Gateway endpoint |
| AI Summary returns 503 | Missing `OPENAI_API_KEY` on Lambda | Set environment variable in Lambda config |
| Books not loading after login | Session race condition | Fixed — `LibraryContext` re-fetches when session changes |
| RLS infinite recursion | Missing `get_my_role()` function | Run `supabase/migrate-fix-rls.sql` |
| CORS error on AI endpoint | API Gateway CORS not configured | Add CORS headers in API Gateway settings |
