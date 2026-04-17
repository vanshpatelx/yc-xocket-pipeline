import type { Person } from "./types";
import type { AppSettings } from "@/hooks/useSettings";

export interface SplitQueue {
  today: Person[];
  overdue: Person[];
  backlog: Person[];
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / 86400000);
}

/**
 * Split a queue into today / overdue / backlog.
 *
 *  - invite_queued   → quota-based (daily invite budget)
 *  - invite_sent     → SLA-based (wait_days_check_acceptance)
 *  - connected       → send intro DM within 24h
 *  - messaging       → follow-up due if last_message_at + followup_interval_days passed
 */
export function splitQueue(
  key: string,
  people: Person[],
  settings: AppSettings,
  dailyInviteBudget: number,
  inviteOverdue: number = 0,
): SplitQueue {
  const today = startOfToday();

  // Quota-based: invite queue
  if (key === "invite_queued") {
    const od = Math.min(inviteOverdue, people.length);
    return {
      overdue: people.slice(0, od),
      today:   people.slice(od, od + dailyInviteBudget),
      backlog: people.slice(od + dailyInviteBudget),
    };
  }

  // SLA-based: check acceptance
  if (key === "invite_sent") {
    const sla = settings.wait_days_check_acceptance;
    const now: Person[] = [];
    const late: Person[] = [];
    const wait: Person[] = [];
    for (const p of people) {
      if (!p.connection_sent_at) { wait.push(p); continue; }
      const sent = new Date(p.connection_sent_at);
      sent.setHours(0, 0, 0, 0);
      const age = daysBetween(sent, today);
      if (age > sla) late.push(p);
      else if (age === sla) now.push(p);
      else wait.push(p);
    }
    return { today: now, overdue: late, backlog: wait };
  }

  // Connected: send intro DM within 24h
  if (key === "connected") {
    const now: Person[] = [];
    const late: Person[] = [];
    for (const p of people) {
      const acc = p.connected_at ? new Date(p.connected_at) : null;
      if (!acc) { late.push(p); continue; }
      const hours = (Date.now() - acc.getTime()) / 3_600_000;
      if (hours <= 24) now.push(p);
      else late.push(p);
    }
    return { today: now, overdue: late, backlog: [] };
  }

  // Messaging: follow-ups due based on last_message_at + interval
  if (key === "messaging" || key === "followup") {
    const interval = settings.followup_interval_days;
    const maxFU = settings.max_followups;
    const now: Person[] = [];
    const late: Person[] = [];
    const wait: Person[] = [];
    for (const p of people) {
      // If already at max follow-ups, skip (should be not_responsive)
      if (p.followup_count >= maxFU) { continue; }
      const lastSent = p.last_message_at ? new Date(p.last_message_at) : null;
      if (!lastSent) { late.push(p); continue; }
      lastSent.setHours(0, 0, 0, 0);
      const age = daysBetween(lastSent, today);
      if (age > interval) late.push(p);
      else if (age === interval) now.push(p);
      else wait.push(p);
    }
    return { today: now, overdue: late, backlog: wait };
  }

  // Fallback
  return { today: people, overdue: [], backlog: [] };
}
