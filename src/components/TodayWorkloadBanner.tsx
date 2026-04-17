import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";
import { useTodayTasks } from "@/hooks/useTodayTasks";

export function TodayWorkloadBanner() {
  const { settings } = useSettings();
  const t = useTodayTasks(settings);

  if (t.loading) return null;

  const total =
    t.checkAcceptance.length + t.introDms.length +
    t.followups.length + t.newInvites.length;

  if (total === 0) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 flex items-center gap-4">
        <CheckCircle2 className="h-8 w-8 text-emerald-600 shrink-0" />
        <div className="flex-1">
          <div className="text-base font-semibold text-emerald-900">All caught up for today.</div>
          <div className="text-sm text-emerald-700">No tasks are due right now. Come back tomorrow.</div>
        </div>
      </div>
    );
  }

  const estMinutes = Math.round(
    t.checkAcceptance.length * 0.5 +
    t.introDms.length * 3 +
    t.followups.length * 2 +
    t.newInvites.length * 1
  );

  const chips = [
    { n: t.checkAcceptance.length, label: "Check accepts" },
    { n: t.introDms.length,        label: "Intro DMs" },
    { n: t.followups.length,       label: "Follow-ups" },
    { n: t.newInvites.length,      label: "New invites" },
  ];

  return (
    <Link
      to="/today"
      className="block rounded-xl bg-gradient-to-br from-brand-600 to-brand-700 text-white p-6 shadow-sm hover:shadow-md transition"
    >
      <div className="flex items-start justify-between gap-6 flex-wrap">
        <div>
          <div className="text-xs uppercase tracking-wider text-brand-100">Your workload today</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-5xl font-bold tabular-nums">{total}</span>
            <span className="text-lg text-brand-100">things to do</span>
          </div>
          <div className="mt-2 text-sm text-brand-100">
            ~{estMinutes} minutes of focused work — tap here to start
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm">
          {chips.map((c) => (
            <div key={c.label}
              className={`rounded-lg px-3 py-2 min-w-[88px] text-center ${c.n > 0 ? "bg-white/15" : "bg-white/5 text-brand-200"}`}>
              <div className="text-xl font-semibold tabular-nums leading-none">{c.n}</div>
              <div className="text-[11px] mt-1 text-brand-100">{c.label}</div>
            </div>
          ))}
        </div>
        <div className="self-center hidden lg:flex items-center gap-1 text-sm text-brand-100">
          Start <ArrowRight className="h-4 w-4" />
        </div>
      </div>
    </Link>
  );
}
