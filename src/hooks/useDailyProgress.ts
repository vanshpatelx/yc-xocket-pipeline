import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export interface DailyProgress {
  invitesSentToday: number;
  introDmsSentToday: number;
  loading: boolean;
  reload: () => Promise<void>;
}

function startOfTodayISO(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

/**
 * What has the user actually finished today? Used to decrement the daily
 * quotas so "Today's batch" shrinks as you work through it.
 */
export function useDailyProgress(): DailyProgress {
  const [state, setState] = useState<Omit<DailyProgress, "reload">>({
    invitesSentToday: 0, introDmsSentToday: 0, loading: true,
  });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    const since = startOfTodayISO();

    const { count: invites } = await supabase
      .from("people")
      .select("*", { count: "exact", head: true })
      .gte("connection_sent_at", since);

    const { count: introDms } = await supabase
      .from("people")
      .select("*", { count: "exact", head: true })
      .gte("intro_msg_sent_at", since);

    setState({
      invitesSentToday: invites ?? 0,
      introDmsSentToday: introDms ?? 0,
      loading: false,
    });
  }, []);

  useEffect(() => { load(); }, [load]);

  return { ...state, reload: load };
}
