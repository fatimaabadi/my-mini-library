import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
  useEffect,
} from "react";
import { Book, BookStatus, rowToBook, bookToRow } from "@/types/book";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

interface LibraryContextType {
  books: Book[];
  loading: boolean;
  addBook: (book: Omit<Book, "id" | "status">) => Promise<void>;
  updateBook: (id: string, data: Partial<Book>) => Promise<void>;
  deleteBook: (id: string) => Promise<void>;
  getBook: (id: string) => Book | undefined;
  checkOut: (id: string, borrowerName: string, dueDate: string) => Promise<void>;
  checkIn: (id: string) => Promise<void>;
  refreshBooks: () => Promise<void>;
}

const LibraryContext = createContext<LibraryContextType | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBooks = useCallback(async () => {
    if (!session) {
      setBooks([]);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from("books")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch books:", error.message);
      return;
    }
    setBooks((data ?? []).map(rowToBook));
    setLoading(false);
  }, [session]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const addBook = useCallback(
    async (book: Omit<Book, "id" | "status">) => {
      const row = bookToRow({ ...book, status: "AVAILABLE" as BookStatus });
      const { error } = await supabase.from("books").insert(row);
      if (error) throw new Error(error.message);
      await fetchBooks();
    },
    [fetchBooks]
  );

  const updateBook = useCallback(
    async (id: string, data: Partial<Book>) => {
      const row = bookToRow(data);
      const { error } = await supabase.from("books").update(row).eq("id", id);
      if (error) throw new Error(error.message);
      await fetchBooks();
    },
    [fetchBooks]
  );

  const deleteBook = useCallback(
    async (id: string) => {
      const { error } = await supabase.from("books").delete().eq("id", id);
      if (error) throw new Error(error.message);
      await fetchBooks();
    },
    [fetchBooks]
  );

  const getBook = useCallback(
    (id: string) => books.find((b) => b.id === id),
    [books]
  );

  const checkOut = useCallback(
    async (id: string, borrowerName: string, dueDate: string) => {
      const { error } = await supabase
        .from("books")
        .update({
          status: "BORROWED",
          borrower_name: borrowerName,
          due_date: dueDate,
        })
        .eq("id", id);
      if (error) throw new Error(error.message);
      await fetchBooks();
    },
    [fetchBooks]
  );

  const checkIn = useCallback(
    async (id: string) => {
      const { error } = await supabase
        .from("books")
        .update({
          status: "AVAILABLE",
          borrower_name: null,
          due_date: null,
        })
        .eq("id", id);
      if (error) throw new Error(error.message);
      await fetchBooks();
    },
    [fetchBooks]
  );

  return (
    <LibraryContext.Provider
      value={{
        books,
        loading,
        addBook,
        updateBook,
        deleteBook,
        getBook,
        checkOut,
        checkIn,
        refreshBooks: fetchBooks,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used within LibraryProvider");
  return ctx;
}
