import type { AppSettings } from "@/hooks/useSettings";

/**
 * Pure math. Given the population size + weekly capacity + funnel rates,
 * produce a week-by-week campaign schedule.
 *
 * Assumptions:
 *   - Invites go out in weekly batches equal to weekly_invites_target.
 *   - Acceptances land the *following* week (LinkedIn lag).
 *   - Intro DMs are sent in the same week the connection accepts.
 *   - Follow-ups happen every followup_interval_days for non-repliers,
 *     up to max_followups rounds.
 */

export interface CampaignInputs {
  totalContacts: number;            // people in invite_queued or later
  invitesAlreadySent: number;       // already invite_sent+ (don't double-count)
  settings: AppSettings;
}

export interface WeekRow {
  weekIndex: number;                // 1-based
  startDate: string;                // Mon of the week (ISO)
  endDate: string;                  // Sun of the week (ISO)
  newInvites: number;
  cumulativeInvites: number;
  expectedAccepts: number;          // new this week
  introDmsToSend: number;           // new this week
  followups: number;                // total follow-ups due this week
  cumulativeConnections: number;
  done: boolean;                    // whole week is in the past
  current: boolean;                 // this is the week we're in right now
}

export interface CampaignPlan {
  totalContacts: number;
  invitesAlreadySent: number;
  invitesRemaining: number;
  weeksNeeded: number;
  workingDaysNeeded: number;
  estimatedEndDate: string;         // ISO
  expectedTotalAccepts: number;
  expectedTotalReplies: number;
  rows: WeekRow[];
}

// ---- date helpers ----
function toDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function isoDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function startOfWeek(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const day = (x.getDay() + 6) % 7; // Monday=0
  x.setDate(x.getDate() - day);
  return x;
}

export function computeCampaignPlan({
  totalContacts,
  invitesAlreadySent,
  settings,
}: CampaignInputs): CampaignPlan {
  const weeklyCap = Math.max(1, settings.weekly_invites_target);
  const invitesRemaining = Math.max(0, totalContacts - invitesAlreadySent);
  const weeksOfInvites = Math.ceil(invitesRemaining / weeklyCap);
  // Tail: after last invite week, follow-ups continue for several more weeks
  const fuIntervalWeeks = Math.ceil(settings.followup_interval_days / 7);
  const tailWeeks = Math.min(settings.max_followups, 5) * fuIntervalWeeks + 1;
  const weeksNeeded = Math.max(1, weeksOfInvites + tailWeeks);

  const acceptRate = settings.expected_acceptance_rate / 100;
  const replyRate  = settings.expected_reply_rate / 100;

  const campaignStart = startOfWeek(toDate(settings.campaign_start_date));
  const today = startOfWeek(new Date());

  const newInvitesByWeek: number[] = [];
  let remaining = invitesRemaining;
  for (let w = 0; w < weeksOfInvites; w++) {
    const n = Math.min(weeklyCap, remaining);
    newInvitesByWeek.push(n);
    remaining -= n;
  }
  while (newInvitesByWeek.length < weeksNeeded) newInvitesByWeek.push(0);

  const rows: WeekRow[] = [];
  let cumInvites = invitesAlreadySent;
  let cumConnects = 0;

  for (let w = 0; w < weeksNeeded; w++) {
    const weekStart = addDays(campaignStart, w * 7);
    const weekEnd   = addDays(weekStart, 6);

    const newInv = newInvitesByWeek[w];
    cumInvites += newInv;

    // Accepts land the week after the invite week
    const invitesDrivingAccepts = w >= 1 ? newInvitesByWeek[w - 1] : 0;
    const expectedAccepts = Math.round(invitesDrivingAccepts * acceptRate);
    cumConnects += expectedAccepts;

    // Intro DMs: sent same week as accepts
    const introDms = expectedAccepts;

    // Follow-ups: aggregate across all rounds that fall this week
    // Each round lands fuIntervalWeeks after the previous touch
    let followups = 0;
    for (let round = 1; round <= Math.min(settings.max_followups, 5); round++) {
      const lagWeeks = 1 + round * fuIntervalWeeks; // 1 week for accept + N rounds of interval
      const sourceWeek = w - lagWeeks;
      if (sourceWeek >= 0 && sourceWeek < newInvitesByWeek.length) {
        const cohort = Math.round(newInvitesByWeek[sourceWeek] * acceptRate);
        // Each round, only non-repliers from previous round remain
        const stillSilent = cohort * Math.pow(1 - replyRate, round);
        followups += Math.round(stillSilent);
      }
    }

    const weekStartISO = isoDate(weekStart);
    const weekEndISO   = isoDate(weekEnd);
    const done = weekEnd < today;
    const current = weekStart.getTime() === today.getTime();

    rows.push({
      weekIndex: w + 1,
      startDate: weekStartISO,
      endDate: weekEndISO,
      newInvites: newInv,
      cumulativeInvites: cumInvites,
      expectedAccepts,
      introDmsToSend: introDms,
      followups,
      cumulativeConnections: cumConnects,
      done,
      current,
    });
  }

  const lastWeek = rows[rows.length - 1];
  const workingDaysNeeded = weeksNeeded * settings.working_days_per_week;

  return {
    totalContacts,
    invitesAlreadySent,
    invitesRemaining,
    weeksNeeded,
    workingDaysNeeded,
    estimatedEndDate: lastWeek?.endDate ?? settings.campaign_start_date,
    expectedTotalAccepts: Math.round(invitesRemaining * acceptRate),
    expectedTotalReplies: Math.round(invitesRemaining * acceptRate * replyRate),
    rows,
  };
}
