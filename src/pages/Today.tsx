import { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronRight, Send, MessageCircle, RotateCcw, Flame } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";
import { ContactCard } from "@/components/ContactCard";
import { SearchBar } from "@/components/SearchBar";
import { useSettings } from "@/hooks/useSettings";
import { useTodayTasks } from "@/hooks/useTodayTasks";
import { useDailyProgress } from "@/hooks/useDailyProgress";
import type { Person } from "@/lib/types";

export function Today() {
  const { settings } = useSettings();
  const t = useTodayTasks(settings);
  const daily = useDailyProgress();
  const reloadAll = () => { t.reload(); daily.reload(); };

  if (t.loading) return <div className="text-slate-400">Loading today's tasks…</div>;

  const totalTasks =
    t.checkAcceptance.length + t.introDms.length +
    t.followups.length + t.newInvites.length;
  const allDone = totalTasks === 0;

  const estMinutes = Math.round(
    t.checkAcceptance.length * 0.5 +
    t.introDms.length * 3 +
    t.followups.length * 2 +
    t.newInvites.length * 1
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Today</h1>
          <p className="text-sm text-slate-500 mt-1">
            Work top-to-bottom. Click "Replied ↩" if they responded and you replied back.
          </p>
        </div>
        <SearchBar />
      </div>

      {!allDone && (
        <div className="rounded-xl bg-gradient-to-br from-brand-600 to-brand-700 text-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-6 flex-wrap">
            <div>
              <div className="text-xs uppercase tracking-wider text-brand-100">Your workload today</div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-5xl font-bold tabular-nums">{totalTasks}</span>
                <span className="text-lg text-brand-100">tasks</span>
              </div>
              <div className="mt-2 text-sm text-brand-100">
                ~{estMinutes} min of focused work · finish these and you're done for the day
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <Chip n={t.checkAcceptance.length} label="Check accepts" />
              <Chip n={t.introDms.length}        label="Intro DMs" />
              <Chip n={t.followups.length}        label="Follow-ups" />
              <Chip n={t.newInvites.length}       label="New invites" />
            </div>
          </div>
        </div>
      )}

      {allDone && (
        <Card>
          <CardBody className="py-10 text-center">
            <CheckCircle2 className="h-10 w-10 mx-auto text-emerald-500" />
            <div className="mt-3 text-lg font-semibold text-slate-900">All done for today.</div>
            <div className="text-sm text-slate-500">Nothing is due right now. Come back tomorrow.</div>
          </CardBody>
        </Card>
      )}

      <Section
        icon={Send}
        title="Check acceptance"
        subtitle={`Invite sent ${settings.wait_days_check_acceptance}+ days ago — check LinkedIn.`}
        tip="Click 'Accepted' or 'Declined' on each card."
        people={t.checkAcceptance}
        reload={reloadAll}
        tone="amber"
      />

      <Section
        icon={MessageCircle}
        title="Send intro DM"
        subtitle="They accepted — send a real message today."
        tip="Open LinkedIn DMs, send the intro, click 'Intro DM sent ✓'."
        people={t.introDms}
        reload={reloadAll}
        tone="brand"
      />

      <Section
        icon={RotateCcw}
        title={`Follow-ups (${t.followups.length})`}
        subtitle={`Silent ${settings.followup_interval_days}+ days — send the next follow-up or mark "Replied ↩" if they responded.`}
        tip="'Follow-up #N sent ✓' = you sent a follow-up. 'Replied ↩' = they replied and you replied back (resets the timer)."
        people={t.followups}
        reload={reloadAll}
        tone="slate"
      />

      <Section
        icon={Flame}
        title={`New invites (${t.newInvites.length})`}
        subtitle={
          t.newInvites.length === 0
            ? "Daily invite target already hit."
            : `Weekly target: ${settings.weekly_invites_target} across ${Math.max(1, settings.working_days_per_week)} days.`
        }
        tip="Open LinkedIn, send the invite without a note, click 'Invite sent ✓'."
        people={t.newInvites}
        reload={reloadAll}
        tone="brand"
      />
    </div>
  );
}

function Chip({ n, label }: { n: number; label: string }) {
  return (
    <div className={`rounded-lg px-3 py-2 min-w-[88px] text-center ${n > 0 ? "bg-white/15" : "bg-white/5 text-brand-200"}`}>
      <div className="text-xl font-semibold tabular-nums leading-none">{n}</div>
      <div className="text-[11px] mt-1 text-brand-100">{label}</div>
    </div>
  );
}

function Section({
  icon: Icon, title, subtitle, tip, people, reload, tone,
}: {
  icon: any;
  title: string;
  subtitle: string;
  tip?: string;
  people: Person[];
  reload: () => void;
  tone: "brand" | "amber" | "slate";
}) {
  const [open, setOpen] = useState(true);
  if (people.length === 0) return null;

  const toneStyle =
    tone === "brand" ? "bg-brand-50 text-brand-700 border-brand-200" :
    tone === "amber" ? "bg-amber-50 text-amber-800 border-amber-200" :
                       "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <Card>
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-3 px-5 py-4 text-left"
      >
        <div className={`h-9 w-9 rounded-md border ${toneStyle} flex items-center justify-center`}>
          <Icon className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">{title}</h2>
            <span className="text-xs bg-slate-100 text-slate-700 rounded-full px-2 py-0.5">
              {people.length}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
        </div>
        {open ? <ChevronDown className="h-4 w-4 text-slate-400" /> : <ChevronRight className="h-4 w-4 text-slate-400" />}
      </button>
      {open && (
        <div className="px-5 pb-5 space-y-3">
          {tip && (
            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
              <strong className="text-slate-800">How:</strong> {tip}
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {people.map((p) => (
              <ContactCard key={p.id} p={p} onActionDone={reload} />
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
