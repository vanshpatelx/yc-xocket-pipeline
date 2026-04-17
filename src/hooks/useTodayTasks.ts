import { useCallback, useEffect, useState } from "react";
import { supabase, fetchAll } from "@/lib/supabase";
import type { Person } from "@/lib/types";
import type { AppSettings } from "./useSettings";
import { deriveTargets } from "@/lib/targets";

const SELECT = `id, company_id, full_name, role, linkedin_url, headline, location, priority, stage,
  connection_sent_at, connected_at, intro_msg_sent_at, followup_1_sent_at, followup_2_sent_at,
  followup_count, last_message_at, replied_at,
  last_touch_at, notes, created_at, updated_at,
  companies ( id, name, batch, yc_slug, yc_url, website, one_liner, long_description, industry_tags )`;

export interface TodayBuckets {
  checkAcceptance: Person[];   // invites past SLA — check on LinkedIn
  introDms: Person[];          // connected, no intro DM yet
  followups: Person[];         // messaging, silent for N days, under max FU
  newInvites: Person[];        // queued invites to send today
  loading: boolean;
  invitesToday: number;
  reload: () => Promise<void>;
}

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function startOfTodayISO(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export function useTodayTasks(settings: AppSettings): TodayBuckets {
  const [state, setState] = useState<Omit<TodayBuckets, "reload">>({
    checkAcceptance: [], introDms: [], followups: [], newInvites: [],
    loading: true, invitesToday: 0,
  });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));

    // 1) Check acceptance: invite_sent, connection_sent_at older than SLA
    const checkCutoff = daysAgo(settings.wait_days_check_acceptance);
    const checkAcceptance = await fetchAll<Person>(() =>
      supabase.from("people").select(SELECT)
        .eq("stage", "invite_sent")
        .lte("connection_sent_at", checkCutoff)
        .order("connection_sent_at", { ascending: true })
    );

    // 2) Intro DMs: connected, no intro sent yet
    const introDms = await fetchAll<Person>(() =>
      supabase.from("people").select(SELECT)
        .eq("stage", "connected")
        .is("intro_msg_sent_at", null)
        .order("connected_at", { ascending: true })
    );

    // 3) Follow-ups: messaging stage, intro DM sent, silent for N+ days, under max
    const fuCutoff = daysAgo(settings.followup_interval_days);
    const followups = await fetchAll<Person>(() =>
      supabase.from("people").select(SELECT)
        .eq("stage", "messaging")
        .not("intro_msg_sent_at", "is", null)
        .lt("followup_count", settings.max_followups)
        .lte("last_message_at", fuCutoff)
        .order("last_message_at", { ascending: true })
    );

    // 4) New invites — stable daily quota
    const { count: invitesToday_done } = await supabase
      .from("people").select("*", { count: "exact", head: true })
      .gte("connection_sent_at", startOfTodayISO());
    const { dailyInvites } = deriveTargets(settings);
    const invitesToday = Math.max(0, dailyInvites - (invitesToday_done ?? 0));

    const newInvites: Person[] = invitesToday > 0
      ? ((await supabase.from("people").select(SELECT)
          .eq("stage", "invite_queued")
          .order("priority", { ascending: true })
          .order("created_at", { ascending: false })
          .limit(invitesToday)
        ).data as unknown as Person[]) ?? []
      : [];

    setState({
      checkAcceptance,
      introDms,
      followups,
      newInvites,
      invitesToday,
      loading: false,
    });
  }, [
    settings.wait_days_check_acceptance,
    settings.followup_interval_days,
    settings.max_followups,
    settings.weekly_invites_target,
    settings.working_days_per_week,
  ]);

  useEffect(() => { load(); }, [load]);

  return { ...state, reload: load };
}
