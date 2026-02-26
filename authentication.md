# Authentication & Authorization

## Overview

The application uses **Supabase Auth** with **Google OAuth** as the sole authentication provider. Authorization is enforced at two levels: **frontend route guards** (React components) and **database Row Level Security (RLS)** policies in PostgreSQL.

---

## Authentication Flow

### 1. Login (Google OAuth)

```
User clicks "Sign in with Google"
        │
        ▼
supabase.auth.signInWithOAuth({ provider: "google" })
        │
        ▼
Redirect to Google consent screen
        │
        ▼
Google redirects back to window.location.origin
        │
        ▼
Supabase processes OAuth callback, creates session
        │
        ▼
onAuthStateChange fires → AuthProvider updates state
        │
        ▼
fetchProfile() loads or creates profiles row
        │
        ▼
User redirected to /books
```

**File:** `src/pages/Login.tsx`
- Calls `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } })`
- If a session already exists, automatically redirects to `/books`

### 2. Session Management

**File:** `src/context/AuthContext.tsx`

On mount, the `AuthProvider` performs two actions:
1. **Listens** to `supabase.auth.onAuthStateChange()` for real-time session updates
2. **Checks** the current session via `supabase.auth.getSession()`

Both paths call `handleSession()` which:
- Sets `session` and `user` state
- Sets `loading = false` (unblocks rendering immediately)
- If a user exists, fires `fetchProfile()` (non-blocking)

**Session persistence:** Supabase stores the session in `localStorage`. The `onAuthStateChange` listener automatically handles token refresh.

### 3. Profile Bootstrap (Auto-Creation)

When a user logs in for the first time, there is no `profiles` row. The `fetchProfile()` function handles this:

1. Attempts `SELECT` from `profiles` where `id = user.id`
2. If no row found, performs `INSERT` with:
   - `id`: user's UUID
   - `full_name`: from `user_metadata.full_name` or `user_metadata.name` or `user.email`
   - `role`: defaults to `'member'` (set by DB default)
3. If insert fails (race condition from another tab), retries the SELECT
4. If all else fails, uses a fallback in-memory profile

**Stale call protection:** A `profileFetchId` ref counter ensures only the latest async call updates state.

### 4. Logout

**File:** `src/context/AuthContext.tsx`

```typescript
const signOut = async () => {
  await supabase.auth.signOut();
  window.location.href = "/";  // Full page reload to clear all state
};
```

A full page reload (not just a React navigation) ensures all in-memory state, localStorage, and Supabase client caches are cleared.

---

## Authorization Model

### Roles

| Role | Value | Description |
|------|-------|-------------|
| **Admin** | `'admin'` | Full access: manage books, manage user roles |
| **Librarian** | `'librarian'` | Can manage books (add, edit, delete, checkout/checkin) |
| **Member** | `'member'` | Read-only access to books (default role) |

Roles are stored in the `profiles.role` column in Supabase.

### Derived Permissions (AuthContext)

```typescript
isAdmin: role === "admin"
isLibrarian: role === "librarian"
canWriteBooks: role === "admin" || role === "librarian"
```

### Frontend Route Guards

| Guard Component | File | Behavior |
|----------------|------|----------|
| `RequireAuth` | `src/components/RequireAuth.tsx` | Redirects to `/` (login) if no session |
| `RequireAdmin` | `src/components/RequireAdmin.tsx` | Redirects to `/books` if not admin |

**Route structure in `App.tsx`:**
```
/ ...................... Login (no guard)
├── /books ............. RequireAuth
├── /books/new ......... RequireAuth
├── /books/:id ......... RequireAuth
├── /books/:id/edit .... RequireAuth
└── /admin ............. RequireAuth + RequireAdmin
```

Both guards return `null` while `loading` is true (prevents flash of wrong content).

### UI-Level Authorization

Beyond route guards, the UI conditionally renders actions based on roles:

| Feature | Condition | Effect |
|---------|-----------|--------|
| "Add Book" button | `canWriteBooks` | Hidden for members |
| Edit/Delete buttons | `canWriteBooks` | Hidden for members |
| Check Out/Check In | `canWriteBooks` | Hidden for members |
| "AI Summary" button | `canWriteBooks` | Hidden for members |
| Admin nav link | `isAdmin` | Hidden for non-admins |
| Role change dropdown | `isAdmin` | Only admins see the Admin page |
| Self-role protection | `targetId === user.id` | Admins cannot change their own role |

### Database-Level Authorization (RLS)

Even if the UI is bypassed, Supabase RLS policies enforce authorization at the database layer:

#### Profiles Table Policies

| Policy | Operation | Rule |
|--------|-----------|------|
| Users can read own profile | SELECT | `auth.uid() = id` |
| Admins can read all profiles | SELECT | `get_my_role() = 'admin'` |
| Users can insert own profile | INSERT | `auth.uid() = id` |
| Users can update own profile (not role) | UPDATE | `auth.uid() = id AND role = get_my_role()` |
| Admins can update any profile | UPDATE | `get_my_role() = 'admin'` |

#### Books Table Policies

| Policy | Operation | Rule |
|--------|-----------|------|
| Authenticated users can read | SELECT | `auth.uid() IS NOT NULL` |
| Admin/librarian can insert | INSERT | `get_my_role() IN ('admin', 'librarian')` |
| Admin/librarian can update | UPDATE | `get_my_role() IN ('admin', 'librarian')` |
| Admin/librarian can delete | DELETE | `get_my_role() IN ('admin', 'librarian')` |

#### RLS Helper Function

```sql
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE(
    (SELECT role FROM public.profiles WHERE id = auth.uid()),
    'member'
  )
$$;
```

This `SECURITY DEFINER` function reads the caller's role **without triggering RLS recursion** on the `profiles` table. It's used in all policies that need to check the current user's role.

---

## Environment Variables

| Variable | Purpose |
|----------|---------|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase publishable (anon) API key |

Both are prefixed with `VITE_` so Vite exposes them to the client bundle. These are **publishable keys** — security is enforced by RLS, not key secrecy.

---

## Admin Bootstrap Process

After the first user signs in:
1. A `profiles` row is auto-created with `role = 'member'`
2. To become admin, manually update in Supabase Dashboard:
   ```sql
   UPDATE profiles SET role = 'admin' WHERE id = '<YOUR_USER_UUID>';
   ```
3. Find your UUID in Supabase Dashboard → Authentication → Users
4. Once an admin exists, they can promote other users to admin/librarian via the Admin page

---

## Security Considerations

1. **No email/password auth** — Only Google OAuth, reducing credential-related attack surface
2. **Server-side AI key** — `OPENAI_API_KEY` never reaches the browser
3. **Double authorization** — Both UI guards and RLS policies enforce access control
4. **Self-demotion protection** — Admins cannot change their own role (prevents accidental lockout)
5. **Race condition handling** — Profile creation handles concurrent tab scenarios gracefully
6. **Session auto-refresh** — Supabase JS client handles token refresh automatically
7. **Full reload on logout** — Prevents stale state from persisting after sign-out
