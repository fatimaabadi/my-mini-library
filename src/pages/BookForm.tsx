import { useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLibrary } from "@/context/LibraryContext";
import { Genre } from "@/types/book";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";

const genres: Genre[] = [
  "Fiction", "Non-Fiction", "Science Fiction", "Fantasy", "Mystery",
  "Biography", "History", "Self-Help", "Technology", "Other",
];

const bookSchema = z.object({
  title: z.string().min(1, "Title is required"),
  author: z.string().min(1, "Author is required"),
  isbn: z.string().min(1, "ISBN is required"),
  publishedYear: z.coerce.number().min(1000).max(new Date().getFullYear()),
  genre: z.string().min(1, "Genre is required"),
  description: z.string().min(1, "Description is required"),
});

type BookFormValues = z.infer<typeof bookSchema>;

export default function BookForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const { getBook, addBook, updateBook } = useLibrary();
  const navigate = useNavigate();
  const { toast } = useToast();

  const form = useForm<BookFormValues>({
    resolver: zodResolver(bookSchema),
    defaultValues: { title: "", author: "", isbn: "", publishedYear: new Date().getFullYear(), genre: "", description: "" },
  });

  useEffect(() => {
    if (isEdit) {
      const book = getBook(id!);
      if (book) {
        form.reset({
          title: book.title,
          author: book.author,
          isbn: book.isbn,
          publishedYear: book.publishedYear,
          genre: book.genre,
          description: book.description,
        });
      }
    }
  }, [id, isEdit, getBook, form]);

  const onSubmit = async (values: BookFormValues) => {
    try {
      if (isEdit) {
        await updateBook(id!, values as Record<string, unknown> as Parameters<typeof updateBook>[1]);
        toast({ title: "Book updated" });
      } else {
        await addBook(values as Record<string, unknown> as Parameters<typeof addBook>[0]);
        toast({ title: "Book added" });
      }
      navigate("/books");
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/books">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Books
        </Link>
      </Button>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>{isEdit ? "Edit Book" : "Add New Book"}</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField control={form.control} name="title" render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="author" render={({ field }) => (
                <FormItem>
                  <FormLabel>Author</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField control={form.control} name="isbn" render={({ field }) => (
                  <FormItem>
                    <FormLabel>ISBN</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="publishedYear" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Published Year</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="genre" render={({ field }) => (
                <FormItem>
                  <FormLabel>Genre</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select genre" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {genres.map((g) => (
                        <SelectItem key={g} value={g}>{g}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="description" render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl><Textarea rows={4} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="flex gap-2 pt-2">
                <Button type="submit">{isEdit ? "Save Changes" : "Add Book"}</Button>
                <Button type="button" variant="outline" onClick={() => navigate("/books")}>Cancel</Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
