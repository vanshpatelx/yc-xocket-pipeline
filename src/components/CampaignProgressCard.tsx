import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { useSettings } from "@/hooks/useSettings";
import { useCampaignPlan } from "@/hooks/useCampaignPlan";

function short(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function CampaignProgressCard() {
  const { settings, loading: sLoading } = useSettings();
  const { plan, loading: pLoading } = useCampaignPlan(settings);

  if (sLoading || pLoading || !plan) return null;

  const currentWeek = plan.rows.findIndex((r) => r.current) + 1; // 1-based, or 0 if not found
  const currentIdx = currentWeek > 0 ? currentWeek : 1;
  const overallPct = Math.min(100, Math.round((plan.invitesAlreadySent / Math.max(1, plan.totalContacts)) * 100));

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Campaign progress</CardTitle>
          <Link to="/plan" className="text-xs text-brand-600 hover:text-brand-700">Full plan →</Link>
        </div>
      </CardHeader>
      <CardBody>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Stat label="Week" value={`${currentIdx} / ${plan.weeksNeeded}`} hint={`${plan.workingDaysNeeded} working days total`} />
          <Stat label="Invites sent"   value={`${plan.invitesAlreadySent.toLocaleString()} / ${plan.totalContacts.toLocaleString()}`} hint={`${overallPct}% of population`} />
          <Stat label="Expected connections" value={plan.expectedTotalAccepts.toLocaleString()} hint={`@ ${settings.expected_acceptance_rate}% accept rate`} />
          <Stat label="Estimated end" value={short(plan.estimatedEndDate)} hint={`started ${short(settings.campaign_start_date)}`} />
        </div>
        <div className="mt-4 h-2 bg-slate-100 rounded-full overflow-hidden">
          <div className="h-full bg-brand-500" style={{ width: `${overallPct}%` }} />
        </div>
      </CardBody>
    </Card>
  );
}

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-slate-500">{hint}</div>}
    </div>
  );
}
