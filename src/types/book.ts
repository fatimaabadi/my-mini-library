export type BookStatus = "AVAILABLE" | "BORROWED";

export type Genre =
  | "Fiction"
  | "Non-Fiction"
  | "Science Fiction"
  | "Fantasy"
  | "Mystery"
  | "Biography"
  | "History"
  | "Self-Help"
  | "Technology"
  | "Other";

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  publishedYear: number;
  genre: Genre;
  description: string;
  status: BookStatus;
  borrowerName?: string;
  dueDate?: string;
  aiSummary?: string;
  aiTags?: string[];
}

/** Map a Supabase row (snake_case) → frontend Book (camelCase) */
export function rowToBook(row: Record<string, unknown>): Book {
  return {
    id: row.id as string,
    title: row.title as string,
    author: row.author as string,
    isbn: (row.isbn as string) ?? "",
    publishedYear: (row.published_year as number) ?? 0,
    genre: (row.genre as Genre) ?? "Other",
    description: (row.description as string) ?? "",
    status: (row.status as BookStatus) ?? "AVAILABLE",
    borrowerName: (row.borrower_name as string) ?? undefined,
    dueDate: (row.due_date as string) ?? undefined,
    aiSummary: (row.ai_summary as string) ?? undefined,
    aiTags: (row.ai_tags as string[]) ?? undefined,
  };
}

/** Map a frontend Book (camelCase) → Supabase row (snake_case) for writes */
export function bookToRow(book: Partial<Book>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (book.title !== undefined) row.title = book.title;
  if (book.author !== undefined) row.author = book.author;
  if (book.isbn !== undefined) row.isbn = book.isbn;
  if (book.publishedYear !== undefined) row.published_year = book.publishedYear;
  if (book.genre !== undefined) row.genre = book.genre;
  if (book.description !== undefined) row.description = book.description;
  if (book.status !== undefined) row.status = book.status;
  if ("borrowerName" in book) row.borrower_name = book.borrowerName ?? null;
  if ("dueDate" in book) row.due_date = book.dueDate ?? null;
  if ("aiSummary" in book) row.ai_summary = book.aiSummary ?? null;
  if ("aiTags" in book) row.ai_tags = book.aiTags ?? [];
  return row;
}
