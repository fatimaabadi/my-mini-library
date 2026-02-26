import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, LogOut, Shield } from "lucide-react";

export function Navbar() {
  const { signOut, isAdmin, profile } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 items-center justify-between">
        <div className="flex items-center gap-6">
          <Link to="/books" className="flex items-center gap-2 font-bold text-lg">
            <BookOpen className="h-5 w-5 text-primary" />
            <span>Mini Library</span>
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link to="/books" className="text-muted-foreground transition-colors hover:text-foreground">
              Books
            </Link>
            {isAdmin && (
              <Link to="/admin" className="text-muted-foreground transition-colors hover:text-foreground flex items-center gap-1">
                <Shield className="h-3.5 w-3.5" />
                Admin
              </Link>
            )}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          {profile && (
            <Badge variant="outline" className="hidden sm:inline-flex capitalize">
              {profile.role}
            </Badge>
          )}
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}
