import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export interface AppSettings {
  campaign_start_date: string;          // ISO date
  working_days_per_week: number;

  // Weekly capacity
  weekly_invites_target: number;

  // Funnel projections
  expected_acceptance_rate: number;     // percent, 0–100
  expected_reply_rate: number;          // percent, 0–100

  // SLA
  wait_days_check_acceptance: number;   // after invite_sent, before we re-check

  // Follow-up cadence
  followup_interval_days: number;       // days of silence before next FU (all rounds)
  max_followups: number;                // after this many FUs → not_responsive
}

export const DEFAULT_SETTINGS: AppSettings = {
  campaign_start_date: new Date().toISOString().slice(0, 10),
  working_days_per_week: 5,
  weekly_invites_target: 100,
  expected_acceptance_rate: 35,
  expected_reply_rate: 20,
  wait_days_check_acceptance: 5,
  followup_interval_days: 5,
  max_followups: 10,
};

const KEYS = Object.keys(DEFAULT_SETTINGS) as (keyof AppSettings)[];
const NUMERIC_KEYS = new Set<keyof AppSettings>([
  "working_days_per_week",
  "weekly_invites_target",
  "expected_acceptance_rate",
  "expected_reply_rate",
  "wait_days_check_acceptance",
  "followup_interval_days",
  "max_followups",
]);

const listeners = new Set<(s: AppSettings) => void>();
let cache: AppSettings = { ...DEFAULT_SETTINGS };

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(cache);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("app_settings")
      .select("key, value")
      .in("key", KEYS);
    const next = { ...DEFAULT_SETTINGS };
    (data ?? []).forEach((r: any) => {
      if (!(r.key in next)) return;
      const v = r.value;
      (next as any)[r.key] = NUMERIC_KEYS.has(r.key) ? Number(v) : v;
    });
    cache = next;
    setSettings(next);
    listeners.forEach((l) => l(next));
    setLoading(false);
  }, []);

  useEffect(() => {
    const l = (s: AppSettings) => setSettings(s);
    listeners.add(l);
    reload();
    return () => { listeners.delete(l); };
  }, [reload]);

  const save = useCallback(async (patch: Partial<AppSettings>) => {
    setSaving(true);
    try {
      const rows = Object.entries(patch).map(([key, value]) => ({
        key,
        value: value as any,
      }));
      const { error } = await supabase
        .from("app_settings")
        .upsert(rows, { onConflict: "key" });
      if (error) throw error;
      await reload();
    } finally {
      setSaving(false);
    }
  }, [reload]);

  return { settings, loading, saving, save, reload };
}
