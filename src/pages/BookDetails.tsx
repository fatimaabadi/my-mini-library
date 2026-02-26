import { useParams, useNavigate, Link } from "react-router-dom";
import { useLibrary } from "@/context/LibraryContext";
import { useAuth } from "@/context/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Edit, Trash2, Sparkles } from "lucide-react";
import { useState } from "react";
import { generateAiSummary } from "@/lib/ai";

export default function BookDetails() {
  const { id } = useParams<{ id: string }>();
  const { getBook, deleteBook, checkOut, checkIn, updateBook } = useLibrary();
  const { canWriteBooks } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const book = getBook(id!);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [borrowerName, setBorrowerName] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  if (!book) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20">
        <p className="text-muted-foreground">Book not found.</p>
        <Button variant="outline" asChild>
          <Link to="/books">Back to Books</Link>
        </Button>
      </div>
    );
  }

  const handleDelete = async () => {
    try {
      await deleteBook(book.id);
      toast({ title: "Book deleted" });
      navigate("/books");
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    }
  };

  const handleCheckOut = async () => {
    if (!borrowerName || !dueDate) return;
    try {
      await checkOut(book.id, borrowerName, dueDate);
      setCheckoutOpen(false);
      setBorrowerName("");
      setDueDate("");
      toast({ title: "Book checked out", description: `Lent to ${borrowerName}` });
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    }
  };

  const handleCheckIn = async () => {
    try {
      await checkIn(book.id);
      toast({ title: "Book checked in", description: "Status set to Available" });
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    }
  };

  const handleGenerateAi = async () => {
    setAiLoading(true);
    try {
      const { summary, tags } = await generateAiSummary(book);
      await updateBook(book.id, { aiSummary: summary, aiTags: tags });
      toast({ title: "AI summary generated" });
    } catch (e: unknown) {
      toast({ title: "Error", description: (e as Error).message, variant: "destructive" });
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link to="/books">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Books
        </Link>
      </Button>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-2xl">{book.title}</CardTitle>
            <p className="text-muted-foreground">by {book.author}</p>
          </div>
          <Badge
            className={
              book.status === "AVAILABLE"
                ? "bg-green-600 text-white"
                : "bg-amber-500 text-white"
            }
          >
            {book.status === "AVAILABLE" ? "Available" : "Borrowed"}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div><span className="font-medium text-muted-foreground">ISBN:</span> {book.isbn}</div>
            <div><span className="font-medium text-muted-foreground">Published:</span> {book.publishedYear}</div>
            <div><span className="font-medium text-muted-foreground">Genre:</span> {book.genre}</div>
            {book.status === "BORROWED" && (
              <>
                <div><span className="font-medium text-muted-foreground">Borrower:</span> {book.borrowerName}</div>
                <div><span className="font-medium text-muted-foreground">Due Date:</span> {book.dueDate}</div>
              </>
            )}
          </div>

          <div>
            <h3 className="mb-1 text-sm font-medium text-muted-foreground">Description</h3>
            <p className="text-sm leading-relaxed">{book.description}</p>
          </div>

          {(book.aiSummary || (book.aiTags && book.aiTags.length > 0)) && (
            <div className="rounded-md border bg-muted/50 p-4 space-y-2">
              <h3 className="text-sm font-medium flex items-center gap-1">
                <Sparkles className="h-4 w-4" /> AI Insights
              </h3>
              {book.aiSummary && (
                <p className="text-sm leading-relaxed">{book.aiSummary}</p>
              )}
              {book.aiTags && book.aiTags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {book.aiTags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-2">
            {book.status === "AVAILABLE" ? (
              <Button onClick={() => setCheckoutOpen(true)}>Check Out</Button>
            ) : (
              <Button onClick={handleCheckIn}>Check In</Button>
            )}
            {canWriteBooks && (
              <>
                <Button variant="outline" asChild>
                  <Link to={`/books/${book.id}/edit`}>
                    <Edit className="mr-2 h-4 w-4" /> Edit
                  </Link>
                </Button>
                <Button variant="destructive" onClick={handleDelete}>
                  <Trash2 className="mr-2 h-4 w-4" /> Delete
                </Button>
                <Button variant="secondary" onClick={handleGenerateAi} disabled={aiLoading}>
                  <Sparkles className="mr-2 h-4 w-4" />
                  {aiLoading ? "Generating…" : "AI Summary"}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Check Out Book</DialogTitle>
            <DialogDescription>Enter the borrower's name and a due date.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="borrower">Borrower Name</Label>
              <Input id="borrower" value={borrowerName} onChange={(e) => setBorrowerName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="due">Due Date</Label>
              <Input id="due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckoutOpen(false)}>Cancel</Button>
            <Button onClick={handleCheckOut} disabled={!borrowerName || !dueDate}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
