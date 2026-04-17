import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { useSettings } from "@/hooks/useSettings";
import { useWeeklyProgress } from "@/hooks/useWeeklyProgress";

export function DailyPlanCard() {
  const { settings, loading } = useSettings();
  const plan = useWeeklyProgress(settings);

  if (loading || plan.loading) {
    return (
      <Card>
        <CardHeader><CardTitle>Today's plan</CardTitle></CardHeader>
        <CardBody><div className="text-sm text-slate-400">Loading…</div></CardBody>
      </Card>
    );
  }

  const rows = [
    {
      to: "/queue/invite_queued",
      label: "Send connection requests",
      today: plan.invitesToday,
      done: plan.invitesSentThisWeek,
      target: plan.weeklyInvites,
      accent: "bg-amber-50 text-amber-800 border-amber-200",
    },
    {
      to: "/queue/connected",
      label: "Send intro DMs",
      today: plan.introDmsToday,
      done: plan.introDmsSentThisWeek,
      target: plan.weeklyIntroDms,
      accent: "bg-brand-50 text-brand-700 border-brand-200",
    },
    {
      to: "/queue/followup",
      label: "Send follow-ups",
      today: plan.followupsToday,
      done: plan.followupsSentThisWeek,
      target: plan.weeklyFollowups,
      accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Today's plan</CardTitle>
      </CardHeader>
      <CardBody>
        <p className="text-xs text-slate-500 mb-3">
          {plan.workingDaysLeftThisWeek} working day{plan.workingDaysLeftThisWeek === 1 ? "" : "s"} left this week.
          Hit these numbers and you're on pace.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {rows.map((r) => {
            const pct = r.target > 0 ? Math.min(100, Math.round((r.done / r.target) * 100)) : 0;
            return (
              <Link key={r.to} to={r.to}
                className="rounded-lg border border-slate-200 p-3 hover:border-brand-300 hover:bg-slate-50 transition">
                <div className="text-xs text-slate-500">{r.label}</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="text-2xl font-semibold text-slate-900">{r.today}</span>
                  <span className="text-xs text-slate-400">today</span>
                </div>
                <div className="mt-2 text-[11px] text-slate-500">
                  {r.done}/{r.target} this week
                </div>
                <div className="mt-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500" style={{ width: `${pct}%` }} />
                </div>
              </Link>
            );
          })}
        </div>
      </CardBody>
    </Card>
  );
}
