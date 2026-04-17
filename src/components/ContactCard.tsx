import { useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Check, X, Send, MessageCircle, Ban, CornerDownRight } from "lucide-react";
import { Badge } from "./ui/badge";
import { StageBadge } from "./StageBadge";
import type { Person } from "@/lib/types";
import { daysSince, fmtDate } from "@/lib/utils";
import { advanceStage, sendIntroDM, sendFollowup, blockPerson, markRepliedBack } from "@/lib/actions";
import { useSettings } from "@/hooks/useSettings";

interface Props {
  p: Person;
  compact?: boolean;
  onActionDone?: () => void;
}

export function ContactCard({ p, compact = false, onActionDone }: Props) {
  const since = daysSince(p.last_touch_at);
  const msgAge = p.last_message_at ? daysSince(p.last_message_at) : null;
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(false);

  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      setHidden(true);
      onActionDone?.();
    } catch (e) {
      console.error(e);
      setBusy(false);
    }
  }

  if (hidden) return null;

  return (
    <div className="group bg-white rounded-lg border border-slate-200 p-4 hover:border-brand-300 hover:shadow-sm transition">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link to={`/contact/${p.id}`} className="font-semibold text-slate-900 hover:text-brand-700 truncate">
              {p.full_name}
            </Link>
            {p.priority === 1 && <Badge className="bg-rose-50 text-rose-700 border-rose-200">P1</Badge>}
          </div>
          <div className="mt-0.5 text-sm text-slate-600 truncate">
            {p.role || "—"} @ <span className="font-medium text-slate-800">{p.companies?.name ?? "—"}</span>
            {p.companies?.batch && <span className="ml-2 text-xs text-slate-500">· {p.companies.batch}</span>}
          </div>
          {!compact && p.headline && (
            <div className="mt-1 text-xs text-slate-500 line-clamp-1">{p.headline}</div>
          )}
          {/* Follow-up context for messaging stage */}
          {p.stage === "messaging" && (
            <div className="mt-1 text-xs text-amber-600 font-medium">
              FU#{p.followup_count + 1} due
              {msgAge != null && <span className="text-slate-400 font-normal"> · silent {msgAge}d</span>}
            </div>
          )}
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <StageBadge stage={p.stage} />
          {p.linkedin_url && (
            <a href={p.linkedin_url} target="_blank" rel="noreferrer"
              className="text-xs text-brand-600 hover:text-brand-700 inline-flex items-center gap-1">
              LinkedIn <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>

      {!compact && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-4 text-xs text-slate-500">
          <span>Last touch: {fmtDate(p.last_touch_at)}</span>
          {since != null && <span>({since}d ago)</span>}
          {p.companies?.one_liner && <span className="truncate">· {p.companies.one_liner}</span>}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <QuickActions p={p} busy={busy} run={run} />
        {/* Block button — always visible except for terminal states */}
        {!["blocked", "not_responsive", "declined", "not_reachable"].includes(p.stage) && (
          <button
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Block ${p.full_name}? They will never appear in any queue again.`)) {
                run(() => blockPerson(p.id));
              }
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition"
            title="Block — never contact again"
          >
            <Ban className="h-3 w-3" />
          </button>
        )}
        <Link to={`/contact/${p.id}`} className="ml-auto text-xs text-slate-500 hover:text-slate-700">
          Open profile →
        </Link>
      </div>
    </div>
  );
}

function QuickActions({
  p, busy, run,
}: {
  p: Person;
  busy: boolean;
  run: (fn: () => Promise<void>) => Promise<void>;
}) {
  const { settings } = useSettings();
  const btn =
    "inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition disabled:opacity-50";

  switch (p.stage) {
    case "invite_queued":
      return (
        <button disabled={busy} onClick={() => run(() => advanceStage(p.id, "invite_sent"))}
          className={`${btn} bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100`}>
          <Send className="h-3.5 w-3.5" /> Invite sent ✓
        </button>
      );
    case "invite_sent":
      return (
        <>
          <button disabled={busy} onClick={() => run(() => advanceStage(p.id, "connected"))}
            className={`${btn} bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100`}>
            <Check className="h-3.5 w-3.5" /> Accepted
          </button>
          <button disabled={busy} onClick={() => run(() => advanceStage(p.id, "declined"))}
            className={`${btn} bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100`}>
            <X className="h-3.5 w-3.5" /> Declined
          </button>
        </>
      );
    case "connected":
      return (
        <button disabled={busy} onClick={() => run(() => sendIntroDM(p.id))}
          className={`${btn} bg-brand-50 border-brand-200 text-brand-700 hover:bg-brand-100`}>
          <MessageCircle className="h-3.5 w-3.5" /> Intro DM sent ✓
        </button>
      );
    case "messaging":
      return (
        <>
          <button disabled={busy}
            onClick={() => run(() => sendFollowup(p.id, p.followup_count, settings.max_followups))}
            className={`${btn} bg-white border-slate-200 text-slate-700 hover:bg-slate-50`}>
            Follow-up #{p.followup_count + 1} sent ✓
          </button>
          <button disabled={busy}
            onClick={() => run(() => markRepliedBack(p.id))}
            className={`${btn} bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100`}
            title="They replied and you replied back — resets the 5-day timer"
          >
            <CornerDownRight className="h-3.5 w-3.5" /> Replied ↩
          </button>
        </>
      );
    default:
      return null;
  }
}
