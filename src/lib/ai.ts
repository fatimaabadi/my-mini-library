import type { Book } from "@/types/book";

const AI_API_URL = import.meta.env.VITE_AI_API_URL || "";

/**
 * Call the server-side AI endpoint to generate a summary and tags.
 * The server calls OpenAI — no secrets are exposed in the browser.
 */
export async function generateAiSummary(
  book: Pick<Book, "title" | "author" | "genre" | "description">
): Promise<{ summary: string; tags: string[] }> {
  const res = await fetch(`${AI_API_URL}/api/ai/summarize`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: book.title,
      author: book.author,
      genre: book.genre,
      description: book.description,
    }),
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `AI generation failed (${res.status})`);
  }

  return res.json();
}
