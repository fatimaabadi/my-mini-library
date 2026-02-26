import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useCallback,
  useRef,
} from "react";
import { supabase } from "@/lib/supabase";
import type { User, Session } from "@supabase/supabase-js";

export type AppRole = "admin" | "librarian" | "member";

interface Profile {
  id: string;
  role: AppRole;
  full_name: string | null;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  isLibrarian: boolean;
  canWriteBooks: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const profileFetchId = useRef(0);

  const fetchProfile = useCallback(async (u: User) => {
    const id = ++profileFetchId.current;

    // Try to read existing profile
    const { data, error } = await supabase
      .from("profiles")
      .select("id, role, full_name")
      .eq("id", u.id)
      .maybeSingle();

    if (id !== profileFetchId.current) return; // stale call

    if (error) {
      console.error("Profile SELECT failed:", error.message);
    }

    if (data) {
      setProfile(data as Profile);
      return;
    }

    // No profile yet — create one
    const fullName =
      u.user_metadata?.full_name ??
      u.user_metadata?.name ??
      u.email ??
      null;

    const { data: inserted, error: insertErr } = await supabase
      .from("profiles")
      .insert({ id: u.id, full_name: fullName })
      .select("id, role, full_name")
      .single();

    if (id !== profileFetchId.current) return; // stale call

    if (inserted) {
      setProfile(inserted as Profile);
    } else if (insertErr) {
      console.error("Profile INSERT failed:", insertErr.message);
      // Retry fetch (race condition — another tab may have created it)
      const { data: retried } = await supabase
        .from("profiles")
        .select("id, role, full_name")
        .eq("id", u.id)
        .maybeSingle();
      if (id !== profileFetchId.current) return;
      setProfile(
        (retried as Profile) ?? { id: u.id, role: "member" as AppRole, full_name: fullName }
      );
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) await fetchProfile(user);
  }, [user, fetchProfile]);

  useEffect(() => {
    let mounted = true;

    // Helper: handle session state (called from both paths below)
    const handleSession = (sess: Session | null) => {
      if (!mounted) return;
      setSession(sess);
      setUser(sess?.user ?? null);
      setLoading(false); // Unblock rendering immediately

      if (sess?.user) {
        fetchProfile(sess.user); // Fire-and-forget — don't block
      } else {
        setProfile(null);
      }
    };

    // 1. Listen for auth state changes
    const { data: sub } = supabase.auth.onAuthStateChange((_event, sess) => {
      handleSession(sess);
    });

    // 2. Check current session
    supabase.auth.getSession().then(({ data }) => {
      handleSession(data.session);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    // Full page reload to guarantee all in-memory state + storage is cleared
    window.location.href = "/";
  }, []);

  const role = profile?.role ?? "member";

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        isAdmin: role === "admin",
        isLibrarian: role === "librarian",
        canWriteBooks: role === "admin" || role === "librarian",
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
