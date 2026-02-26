# Functionalities

## Overview

Mini Library is a library management system with book CRUD operations, checkout/checkin workflows, AI-powered book summaries, role-based access control, and an admin panel for user management.

---

## 1. Authentication

### Google OAuth Login
- **Page:** `src/pages/Login.tsx`
- Single sign-in method via Google OAuth through Supabase Auth
- Centered card UI with app branding (BookOpen icon + "Mini Library" title)
- Auto-redirect to `/books` if already authenticated
- Session persists across browser refreshes via localStorage

### Logout
- Logout button in the Navbar (visible on all authenticated pages)
- Calls `supabase.auth.signOut()` followed by a full page reload to `/`
- Clears all in-memory state and storage

---

## 2. Books Management

### Books List (`/books`)
- **Page:** `src/pages/BooksList.tsx`
- **Features:**
  - Displays all books in a responsive table with columns: Title, Author, Genre, Status
  - **Search bar** — filters by title, author, ISBN, or genre (case-insensitive, real-time)
  - **Status filter** dropdown — "All Status", "Available", "Borrowed"
  - Color-coded status badges: green for Available, amber for Borrowed
  - Click any row to navigate to the book's detail page
  - "Add Book" button (visible only to admin/librarian)
  - Loading state with centered "Loading books..." message
  - Empty state with "No books found." message
  - Responsive: Author column hidden on small screens, Genre hidden on medium screens

### Book Details (`/books/:id`)
- **Page:** `src/pages/BookDetails.tsx`
- **Displays:**
  - Title, author, status badge
  - ISBN, published year, genre (2-column grid)
  - Borrower name and due date (when status is BORROWED)
  - Description section
  - AI Insights section (when AI summary/tags exist): summary text + tag badges with Sparkles icon
- **Actions (admin/librarian only):**
  - **Check Out** — Opens dialog with borrower name + due date fields
  - **Check In** — Resets book status to Available, clears borrower info
  - **Edit** — Navigates to `/books/:id/edit`
  - **Delete** — Deletes book with confirmation, navigates back to list
  - **AI Summary** — Generates AI summary & tags via server API
- "Back to Books" navigation link
- "Book not found" fallback with link back to list

### Add Book (`/books/new`)
- **Page:** `src/pages/BookForm.tsx`
- **Form fields:**
  - Title (text, required)
  - Author (text, required)
  - ISBN (text, required)
  - Published Year (number, min 1000, max current year)
  - Genre (select dropdown: Fiction, Non-Fiction, Science Fiction, Fantasy, Mystery, Biography, History, Self-Help, Technology, Other)
  - Description (textarea, required)
- **Validation:** Zod schema + react-hook-form with real-time error messages
- Success toast on save, redirects to `/books`
- Cancel button returns to books list

### Edit Book (`/books/:id/edit`)
- **Page:** `src/pages/BookForm.tsx` (shared with Add)
- Pre-populates form with existing book data
- Same validation as Add form
- Success toast "Book updated" on save

---

## 3. Checkout / Check-in Workflow

### Check Out a Book
- **Trigger:** "Check Out" button on Book Details page (only when status is AVAILABLE)
- **Flow:**
  1. Opens a dialog modal
  2. User enters borrower name (required) and due date (required, date picker)
  3. On confirm, updates book in Supabase: `status → 'BORROWED'`, sets `borrower_name` and `due_date`
  4. Toast: "Book checked out — Lent to {borrowerName}"
- **Access:** Admin and Librarian roles only

### Check In a Book
- **Trigger:** "Check In" button on Book Details page (only when status is BORROWED)
- **Flow:**
  1. Single click (no confirmation dialog)
  2. Updates book in Supabase: `status → 'AVAILABLE'`, clears `borrower_name` and `due_date`
  3. Toast: "Book checked in — Status set to Available"
- **Access:** Admin and Librarian roles only

---

## 4. AI-Powered Book Summary & Tags

### Feature Overview
- Uses OpenAI's GPT-4.1 model to generate a concise 2-3 sentence summary and 4-6 relevant tags for any book
- Server-side only — the OpenAI API key is never exposed to the browser

### User Flow
1. Navigate to any book's detail page
2. Click "AI Summary" button (Sparkles icon)
3. Button shows "Generating..." state while processing
4. On success: AI Insights section appears with summary text and tag badges
5. Data is persisted to Supabase (`ai_summary` and `ai_tags` columns)
6. AI Insights survive page reload

### Technical Flow
```
Client: POST /api/ai/summarize { title, author, genre, description }
    │
    ▼
Server: Rate limit check (10 req/min/IP)
    │
    ▼
Server: Input validation (title + author required)
    │
    ▼
Server: OpenAI Chat Completion (gpt-4.1, JSON response format)
    │
    ▼
Server: Parse & validate JSON { summary, tags }
    │
    ▼
Client: Receives { summary, tags }
    │
    ▼
Client: updateBook(id, { aiSummary, aiTags }) → Supabase
```

### AI Prompt Design
- System prompt: "You are a helpful librarian assistant"
- Instructs the model to produce JSON with `summary` and `tags` fields
- Rules: no hallucination, no personal data, lowercase tags
- Response format enforced: `{ type: "json_object" }`
- Temperature: 0.4 (moderately deterministic)
- Max tokens: 300

### Error Handling
- Missing API key → 503 "AI service not configured"
- Invalid API key → 503 "Invalid OpenAI API key"
- Rate limit (OpenAI) → 429 with specific message
- Quota exceeded → 429 "OpenAI quota exceeded"
- Empty/invalid response → 502 "AI returned invalid summary"
- Generic failure → 500 "AI generation failed"

---

## 5. Admin Panel

### Role Management (`/admin`)
- **Page:** `src/pages/Admin.tsx`
- **Access:** Admin only (RequireAdmin guard + RLS)
- **Features:**
  - Displays all user profiles in a table: Name, Role badge, Change Role dropdown
  - Role badges are color-coded: Admin (primary), Librarian (blue), Member (secondary)
  - Admins can change any other user's role via dropdown (member/librarian/admin)
  - Self-role change is disabled (shows "—" instead of dropdown)
  - Toast notifications on success/failure
  - Refreshes own profile after changes
- **Non-admin view:** Shows "Access Restricted" card with instructions on how to set admin role via Supabase Dashboard

---

## 6. Navigation & Layout

### Navbar
- **Component:** `src/components/Navbar.tsx`
- Sticky top bar with backdrop blur effect
- Left side: App logo (BookOpen icon) + "Mini Library" title + nav links
- Nav links: "Books" (always), "Admin" (admin only, with Shield icon)
- Right side: Role badge (hidden on mobile) + Logout button
- Responsive design

### App Layout
- **Component:** `src/components/AppLayout.tsx`
- Wraps all authenticated routes
- Renders Navbar + centered container with the route's content (`<Outlet />`)

---

## 7. Search & Filtering

### Books Search
- Real-time client-side filtering (no server round-trips)
- Searches across: title, author, ISBN, genre
- Case-insensitive matching
- Combined with status filter (AND logic)

### Status Filter
- Dropdown options: All Status, Available, Borrowed
- Combined with search text (AND logic)
- Immediate filtering (no debounce needed — client-side data)

---

## 8. Toast Notifications

Used throughout the app for user feedback:

| Action | Toast Message | Variant |
|--------|---------------|---------|
| Book added | "Book added" | Default |
| Book updated | "Book updated" | Default |
| Book deleted | "Book deleted" | Default |
| Book checked out | "Book checked out — Lent to {name}" | Default |
| Book checked in | "Book checked in — Status set to Available" | Default |
| AI summary generated | "AI summary generated" | Default |
| Role updated | "Role updated" | Default |
| Any error | "Error" + error message | Destructive |
| Self-role change attempt | "Cannot change your own role" | Destructive |

---

## 9. Data Types

### Book
```typescript
interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  publishedYear: number;
  genre: Genre;          // 10 genre options
  description: string;
  status: BookStatus;    // "AVAILABLE" | "BORROWED"
  borrowerName?: string;
  dueDate?: string;
  aiSummary?: string;
  aiTags?: string[];
}
```

### Genre Options
Fiction, Non-Fiction, Science Fiction, Fantasy, Mystery, Biography, History, Self-Help, Technology, Other

### User Profile
```typescript
interface Profile {
  id: string;           // UUID matching auth.users
  role: AppRole;        // "admin" | "librarian" | "member"
  full_name: string | null;
}
```

---

## 10. Error Handling & Edge Cases

- **Book not found:** Detail page shows "Book not found" with a link back to the books list
- **404 routes:** Catch-all route renders NotFound page with a link to home
- **Profile race condition:** If two tabs create a profile simultaneously, the insert failure triggers a retry SELECT
- **Stale profile fetch:** A ref counter prevents outdated async calls from overwriting newer state
- **Rate limiting:** AI endpoint limited to 10 requests per minute per IP (both Express and Lambda)
- **AI error forwarding:** All OpenAI errors are mapped to user-friendly messages
- **Form validation:** Zod schema enforces required fields, year range, and minimum lengths
