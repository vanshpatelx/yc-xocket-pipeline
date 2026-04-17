import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { AppSettings } from "./useSettings";
import { deriveTargets } from "@/lib/targets";

export interface DailyPlan {
  // This week totals
  invitesSentThisWeek: number;
  introDmsSentThisWeek: number;
  followupsSentThisWeek: number;
  // Weekly targets (from settings)
  weeklyInvites: number;
  weeklyIntroDms: number;
  weeklyFollowups: number;
  // Remaining this week
  invitesRemaining: number;
  introDmsRemaining: number;
  followupsRemaining: number;
  // Daily today (spread over remaining working days this week)
  invitesToday: number;
  introDmsToday: number;
  followupsToday: number;
  workingDaysLeftThisWeek: number;
  loading: boolean;
}

// Monday 00:00 of the current week (local time)
function startOfWeek(d = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const day = (x.getDay() + 6) % 7; // 0 = Monday
  x.setDate(x.getDate() - day);
  return x;
}

export function useWeeklyProgress(settings: AppSettings): DailyPlan {
  const t = deriveTargets(settings);
  const [plan, setPlan] = useState<DailyPlan>({
    invitesSentThisWeek: 0,
    introDmsSentThisWeek: 0,
    followupsSentThisWeek: 0,
    weeklyInvites: t.weeklyInvites,
    weeklyIntroDms: t.weeklyIntroDms,
    weeklyFollowups: t.weeklyFollowups,
    invitesRemaining: t.weeklyInvites,
    introDmsRemaining: t.weeklyIntroDms,
    followupsRemaining: t.weeklyFollowups,
    invitesToday: 0,
    introDmsToday: 0,
    followupsToday: 0,
    workingDaysLeftThisWeek: settings.working_days_per_week,
    loading: true,
  });

  useEffect(() => {
    (async () => {
      const since = startOfWeek().toISOString();
      const count = async (col: string) => {
        const { count } = await supabase
          .from("people")
          .select("*", { count: "exact", head: true })
          .gte(col, since);
        return count ?? 0;
      };
      // Count follow-ups this week via messages table
      const countFollowups = async () => {
        const { count: c } = await supabase
          .from("messages").select("*", { count: "exact", head: true })
          .eq("message_type", "followup")
          .gte("created_at", since);
        return c ?? 0;
      };

      const [invites, dms, fups] = await Promise.all([
        count("connection_sent_at"),
        count("intro_msg_sent_at"),
        countFollowups(),
      ]);

      const remInv  = Math.max(0, t.weeklyInvites  - invites);
      const remDms  = Math.max(0, t.weeklyIntroDms - dms);
      const remFup  = Math.max(0, t.weeklyFollowups - fups);

      setPlan({
        invitesSentThisWeek: invites,
        introDmsSentThisWeek: dms,
        followupsSentThisWeek: fups,
        weeklyInvites: t.weeklyInvites,
        weeklyIntroDms: t.weeklyIntroDms,
        weeklyFollowups: t.weeklyFollowups,
        invitesRemaining: remInv,
        introDmsRemaining: remDms,
        followupsRemaining: remFup,
        // Stable daily quotas — don't balloon late in the week
        invitesToday: t.dailyInvites,
        introDmsToday: t.dailyIntroDms,
        followupsToday: t.dailyFollowups,
        workingDaysLeftThisWeek: t.workingDaysPerWeek,
        loading: false,
      });
    })();
  }, [
    settings.campaign_start_date,
    settings.weekly_invites_target,
    settings.expected_acceptance_rate,
    settings.expected_reply_rate,
    settings.working_days_per_week,
  ]);

  return plan;
}
