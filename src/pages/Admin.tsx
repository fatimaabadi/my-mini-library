import { useEffect, useState } from "react";
import { useAuth, AppRole } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Shield } from "lucide-react";

interface ProfileRow {
  id: string;
  role: AppRole;
  full_name: string | null;
}

const roleBadgeClass: Record<AppRole, string> = {
  admin: "bg-primary text-primary-foreground",
  librarian: "bg-blue-600 text-white",
  member: "bg-secondary text-secondary-foreground",
};

export default function Admin() {
  const { user, profile, isAdmin, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, role, full_name")
        .order("created_at", { ascending: true });
      if (error) {
        console.error("Failed to load profiles:", error.message);
      }
      setProfiles((data as ProfileRow[]) ?? []);
      setLoading(false);
    })();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Admin</h1>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" /> Access Restricted
            </CardTitle>
            <CardDescription>
              You are signed in as <strong>{profile?.role ?? "member"}</strong>.
              Only admins can manage roles.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              If you are the project owner, set your role to admin in the Supabase
              Table Editor: <code>profiles</code> table → find your row → set{" "}
              <code>role</code> to <code>admin</code>.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleRoleChange = async (targetId: string, newRole: AppRole) => {
    if (targetId === user?.id) {
      toast({ title: "Cannot change your own role", variant: "destructive" });
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({ role: newRole })
      .eq("id", targetId);

    if (error) {
      toast({ title: "Failed to update role", description: error.message, variant: "destructive" });
      return;
    }

    setProfiles((prev) =>
      prev.map((p) => (p.id === targetId ? { ...p, role: newRole } : p))
    );
    toast({ title: "Role updated" });

    // Refresh own profile in case something changed
    await refreshProfile();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Admin</h1>

      <Card>
        <CardHeader>
          <CardTitle>Role Management</CardTitle>
          <CardDescription>
            Change user roles. You cannot demote yourself.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-6 text-center text-muted-foreground">Loading…</p>
          ) : profiles.length === 0 ? (
            <p className="py-6 text-center text-muted-foreground">
              No profiles found. Users appear here after their first login.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="w-[180px]">Change Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profiles.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      {p.full_name ?? "—"}
                      {p.id === user?.id && (
                        <span className="ml-2 text-xs text-muted-foreground">(you)</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={roleBadgeClass[p.role]}>{p.role}</Badge>
                    </TableCell>
                    <TableCell>
                      {p.id === user?.id ? (
                        <span className="text-xs text-muted-foreground">—</span>
                      ) : (
                        <Select
                          value={p.role}
                          onValueChange={(v) => handleRoleChange(p.id, v as AppRole)}
                        >
                          <SelectTrigger className="h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="member">member</SelectItem>
                            <SelectItem value="librarian">librarian</SelectItem>
                            <SelectItem value="admin">admin</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
