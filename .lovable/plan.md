

# Mini Library Management System

A clean, modular library management app built with React + React Router, using local state/mock data — designed for easy Supabase integration later.

## Screens & Features

### 1. Login Screen
- Simple login page with a "Sign in with Google" button (placeholder, non-functional)
- Clean centered layout with app branding
- Redirects to the books list on click

### 2. Books List (Home)
- Table/card grid showing all books with title, author, genre, status badge (Available/Borrowed)
- **Search bar** filtering by title, author, ISBN, or genre
- **Status filter** dropdown (All / Available / Borrowed)
- "Add Book" button linking to the add form
- Click a book row to view details

### 3. Book Details View
- Full book info: title, author, ISBN, published year, genre, description
- Status badge with borrower name and due date if borrowed
- **Check-out button** (prompts for borrower name + due date) when Available
- **Check-in button** when Borrowed (resets status to Available)
- Edit and Delete actions

### 4. Add / Edit Book Form
- Shared form component for creating and editing books
- Fields: title, author, ISBN, published year, genre (select), description (textarea)
- Form validation with react-hook-form + zod
- Success toast on save, redirects back to books list

### 5. Admin Screen (Placeholder)
- Simple placeholder page showing a "Role Management" section
- Mock user list with role badges (Admin / Librarian / Member)
- Non-functional — ready to be wired up later

## Data & Architecture
- Centralized mock data store using React Context with a custom hook (`useLibrary`)
- Book type with all fields including checkout status, borrower info, due date
- All CRUD and check-out/check-in operations as context methods
- Clean separation so the context can be swapped to Supabase API calls later

## Navigation
- Top navbar with links: Books, Admin, and a logout button
- Protected layout wrapper (placeholder — no real auth)

## Design
- Clean, modern UI using the existing shadcn/ui components
- Responsive layout working on desktop and mobile
- Status badges color-coded (green for Available, amber for Borrowed)

