import type { PersonStage } from "./types";

export const STAGES: { value: PersonStage; label: string; color: string }[] = [
  { value: "invite_queued",   label: "Invite Queued",   color: "bg-amber-50 text-amber-800 border-amber-200" },
  { value: "invite_sent",     label: "Invite Sent",     color: "bg-brand-50 text-brand-700 border-brand-200" },
  { value: "connected",       label: "Connected",       color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { value: "messaging",       label: "Messaging",       color: "bg-blue-50 text-blue-700 border-blue-200" },
  { value: "not_responsive",  label: "Not Responsive",  color: "bg-rose-50 text-rose-700 border-rose-200" },
  { value: "declined",        label: "Declined",        color: "bg-red-50 text-red-700 border-red-200" },
  { value: "not_reachable",   label: "Not Reachable",   color: "bg-zinc-50 text-zinc-700 border-zinc-200" },
  { value: "blocked",         label: "Blocked",         color: "bg-zinc-50 text-zinc-500 border-zinc-200" },
];

export const ACTIVE_STAGES: PersonStage[] = [
  "invite_queued", "invite_sent", "connected", "messaging",
];

export function stageMeta(s: PersonStage) {
  return STAGES.find(x => x.value === s) ?? STAGES[0];
}
