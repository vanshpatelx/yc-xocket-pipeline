import { CalendarDays, Target, TrendingUp, Users, Download } from "lucide-react";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { StatTile } from "@/components/StatTile";
import { useSettings } from "@/hooks/useSettings";
import { useCampaignPlan } from "@/hooks/useCampaignPlan";
import { Button } from "@/components/ui/button";

export function Plan() {
  const { settings, loading: sLoading } = useSettings();
  const { plan, loading: pLoading } = useCampaignPlan(settings);

  if (sLoading || pLoading || !plan) {
    return <div className="text-slate-400">Loading campaign plan…</div>;
  }

  function exportCsv() {
    const header = [
      "Week", "Start", "End",
      "New invites", "Cumulative invites",
      "Expected accepts", "Intro DMs", "Follow-ups",
      "Cumulative connections",
    ];
    const rows = plan!.rows.map(r => [
      r.weekIndex, r.startDate, r.endDate,
      r.newInvites, r.cumulativeInvites,
      r.expectedAccepts, r.introDmsToSend, r.followups,
      r.cumulativeConnections,
    ]);
    const csv = [header, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `campaign-plan-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Campaign Plan</h1>
          <p className="text-sm text-slate-500 mt-1">
            Week-by-week schedule computed from your weekly capacity and funnel rates.
            This is the working plan — share it with the team, follow it daily.
          </p>
        </div>
        <Button onClick={exportCsv} className="shrink-0">
          <Download className="h-4 w-4" /> Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatTile icon={Users}        label="Contacts in plan"      value={plan.totalContacts} accent="slate"
          hint={`${plan.invitesAlreadySent.toLocaleString()} invites sent, ${plan.invitesRemaining.toLocaleString()} to go`} />
        <StatTile icon={CalendarDays} label="Weeks needed"          value={plan.weeksNeeded} accent="brand"
          hint={`${plan.workingDaysNeeded} working days total`} />
        <StatTile icon={Target}       label="Expected connections"  value={plan.expectedTotalAccepts} accent="emerald"
          hint={`at ${settings.expected_acceptance_rate}% accept rate`} />
        <StatTile icon={TrendingUp}   label="Expected replies"      value={plan.expectedTotalReplies} accent="amber"
          hint={`at ${settings.expected_reply_rate}% reply rate`} />
      </div>

      <Card>
        <CardHeader><CardTitle>Weekly schedule</CardTitle></CardHeader>
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs">
                <tr>
                  <Th>Week</Th>
                  <Th>Dates</Th>
                  <Th align="right">New invites</Th>
                  <Th align="right">Cumulative</Th>
                  <Th align="right">Accepts</Th>
                  <Th align="right">Intro DMs</Th>
                  <Th align="right">Follow-ups</Th>
                  <Th align="right">Cum. connects</Th>
                </tr>
              </thead>
              <tbody>
                {plan.rows.map((r) => {
                  const tone =
                    r.current ? "bg-brand-50/60 font-medium" :
                    r.done    ? "bg-slate-50/60 text-slate-500" :
                                "";
                  return (
                    <tr key={r.weekIndex} className={`border-t border-slate-100 ${tone}`}>
                      <Td>
                        W{r.weekIndex}
                        {r.current && <span className="ml-2 text-[10px] uppercase tracking-wide text-brand-600">• this week</span>}
                        {r.done && !r.current && <span className="ml-2 text-[10px] uppercase tracking-wide text-slate-400">done</span>}
                      </Td>
                      <Td>
                        <span className="text-slate-500">{short(r.startDate)} – {short(r.endDate)}</span>
                      </Td>
                      <Td align="right">{r.newInvites || "—"}</Td>
                      <Td align="right">{r.cumulativeInvites}</Td>
                      <Td align="right">{r.expectedAccepts || "—"}</Td>
                      <Td align="right">{r.introDmsToSend || "—"}</Td>
                      <Td align="right">{r.followups || "—"}</Td>
                      <Td align="right" className="font-medium text-slate-900">{r.cumulativeConnections}</Td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50 text-slate-700 text-xs border-t border-slate-200">
                <tr>
                  <Td colSpan={2} className="font-medium">Campaign ends</Td>
                  <Td align="right" colSpan={6} className="font-medium">
                    {short(plan.estimatedEndDate)}  · ~{plan.weeksNeeded} weeks
                  </Td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardBody>
      </Card>

      <div className="text-xs text-slate-500 leading-relaxed">
        <p><strong>How this is computed:</strong> invites go out in weekly batches of {settings.weekly_invites_target}. Accepts are assumed to land the week after the invite ({settings.expected_acceptance_rate}% acceptance). Intro DMs go out the same week as the accept. Follow-ups happen every {settings.followup_interval_days} days for non-repliers, up to {settings.max_followups} rounds. Anyone still silent after the last round is marked <em>Not Responsive</em>.</p>
        <p className="mt-2">Tune the weekly capacity and funnel rates on the <a href="/settings" className="text-brand-600 hover:text-brand-700">Settings</a> page — the plan updates live.</p>
      </div>
    </div>
  );
}

function Th({ children, align }: { children: React.ReactNode; align?: "left" | "right" }) {
  return (
    <th className={`px-4 py-2 font-medium ${align === "right" ? "text-right" : "text-left"}`}>
      {children}
    </th>
  );
}
function Td({
  children, align, colSpan, className = "",
}: { children: React.ReactNode; align?: "left" | "right"; colSpan?: number; className?: string }) {
  return (
    <td colSpan={colSpan}
      className={`px-4 py-2 ${align === "right" ? "text-right tabular-nums" : ""} ${className}`}>
      {children}
    </td>
  );
}
function short(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
