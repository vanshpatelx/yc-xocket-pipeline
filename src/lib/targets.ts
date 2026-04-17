import type { AppSettings } from "@/hooks/useSettings";

/**
 * Single source of truth: the only thing the user sets is weekly invite
 * capacity (the LinkedIn bottleneck). Everything else is derived.
 */
export interface DerivedTargets {
  weeklyInvites: number;
  weeklyIntroDms: number;      // = weeklyInvites × acceptRate
  weeklyFollowups: number;     // = weeklyIntroDms × (1 - replyRate)
  dailyInvites: number;
  dailyIntroDms: number;
  dailyFollowups: number;
  workingDaysPerWeek: number;
}

export function deriveTargets(settings: AppSettings): DerivedTargets {
  const days = Math.max(1, settings.working_days_per_week);
  const acceptRate = settings.expected_acceptance_rate / 100;
  const replyRate = settings.expected_reply_rate / 100;

  const weeklyInvites = Math.max(0, settings.weekly_invites_target);
  const weeklyIntroDms = Math.round(weeklyInvites * acceptRate);
  // Follow-ups: people who didn't reply, ongoing cadence
  const weeklyFollowups = Math.round(weeklyIntroDms * (1 - replyRate));

  return {
    weeklyInvites,
    weeklyIntroDms,
    weeklyFollowups,
    dailyInvites:    Math.ceil(weeklyInvites / days),
    dailyIntroDms:   Math.ceil(weeklyIntroDms / days),
    dailyFollowups:  Math.ceil(weeklyFollowups / days),
    workingDaysPerWeek: days,
  };
}
