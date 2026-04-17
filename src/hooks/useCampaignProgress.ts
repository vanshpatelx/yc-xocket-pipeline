import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { AppSettings } from "./useSettings";

export interface CampaignProgress {
  invitesSentSinceStart: number;
  workingDaysElapsed: number;
  loading: boolean;
  reload: () => Promise<void>;
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function workingDaysBetween(start: Date, end: Date, workingDaysPerWeek: number): number {
  if (end <= start) return 0;
  let n = 0;
  const cur = new Date(start);
  cur.setHours(0, 0, 0, 0);
  while (cur < end) {
    const dow = (cur.getDay() + 6) % 7;
    if (dow < workingDaysPerWeek) n++;
    cur.setDate(cur.getDate() + 1);
  }
  return n;
}

export function useCampaignProgress(settings: AppSettings): CampaignProgress {
  const [state, setState] = useState<Omit<CampaignProgress, "reload">>({
    invitesSentSinceStart: 0,
    workingDaysElapsed: 0,
    loading: true,
  });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    const startISO = new Date(settings.campaign_start_date + "T00:00:00").toISOString();

    const { count: invites } = await supabase
      .from("people")
      .select("*", { count: "exact", head: true })
      .gte("connection_sent_at", startISO);

    const workingDaysElapsed = workingDaysBetween(
      new Date(settings.campaign_start_date + "T00:00:00"),
      startOfToday(),
      Math.max(1, settings.working_days_per_week),
    );

    setState({
      invitesSentSinceStart: invites ?? 0,
      workingDaysElapsed,
      loading: false,
    });
  }, [settings.campaign_start_date, settings.working_days_per_week]);

  useEffect(() => { load(); }, [load]);

  return { ...state, reload: load };
}
