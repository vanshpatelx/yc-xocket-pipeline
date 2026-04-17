import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const SESSION_KEY = "xocket_passcode_ok";

// Shared state across all useAuth() callers
const listeners = new Set<(v: boolean) => void>();
let current: boolean =
  typeof window !== "undefined" && window.localStorage.getItem(SESSION_KEY) === "1";
function setGlobal(v: boolean) {
  current = v;
  listeners.forEach((l) => l(v));
}

export function useAuth() {
  const [authed, setAuthed] = useState<boolean>(current);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const l = (v: boolean) => setAuthed(v);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);

  const tryPasscode = useCallback(async (input: string) => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "passcode")
        .single();
      if (error) throw error;
      // value is JSONB — supabase-js parses it, so it's already a JS string
      const stored = typeof data.value === "string" ? data.value : String(data.value);
      if (input.trim() === stored) {
        window.localStorage.setItem(SESSION_KEY, "1");
        setGlobal(true);
        return true;
      }
      setError("Wrong passcode. Try again.");
      return false;
    } catch (e: any) {
      console.error("Passcode check failed:", e);
      setError(e?.message || "Login failed. Check console.");
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(() => {
    window.localStorage.removeItem(SESSION_KEY);
    setGlobal(false);
  }, []);

  return { authed, loading, error, tryPasscode, signOut };
}
