import { useEffect, useState } from "react";
import {
  Users, Send, CheckCircle2, MessageCircle, RotateCcw, TrendingUp, Ban, MessageSquare,
} from "lucide-react";
import { StatTile } from "@/components/StatTile";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { stageCounts } from "@/hooks/usePeople";
import { supabase, fetchAll } from "@/lib/supabase";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { STAGES } from "@/lib/stages";
import { Link } from "react-router-dom";
import { SearchBar } from "@/components/SearchBar";
import { CampaignProgressCard } from "@/components/CampaignProgressCard";
import { TodayWorkloadBanner } from "@/components/TodayWorkloadBanner";

const COLORS = ["#3b82f6", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#64748b", "#06b6d4"];

export function Dashboard() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [batches, setBatches] = useState<{ name: string; value: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const c = await stageCounts();
      setCounts(c);
      const rows = await fetchAll<{ batch: string }>(() => supabase.from("companies").select("batch"));
      const byBatch: Record<string, number> = {};
      rows.forEach((r) => { byBatch[r.batch] = (byBatch[r.batch] ?? 0) + 1; });
      setBatches(
        Object.entries(byBatch)
          .map(([name, value]) => ({ name, value }))
          .sort((a, b) => b.value - a.value)
      );
      setLoading(false);
    })();
  }, []);

  const total = counts.__total ?? Object.entries(counts)
    .filter(([k]) => k !== "__total").reduce((a, [, v]) => a + v, 0);
  const stageData = STAGES.filter(s => counts[s.value])
    .map(s => ({ name: s.label, count: counts[s.value] || 0 }));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Overview of your YC outreach pipeline. Everything is live.
          </p>
        </div>
        <SearchBar />
      </div>

      <TodayWorkloadBanner />
      <CampaignProgressCard />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatTile icon={Users}          label="Total contacts" value={loading ? "—" : total} accent="slate" />
        <StatTile icon={Send}           label="Requests to send" value={counts.invite_queued ?? 0} accent="amber"
          hint="Invite Queued" />
        <StatTile icon={CheckCircle2}   label="Awaiting accept" value={counts.invite_sent ?? 0} accent="brand"
          hint="Invite Sent" />
        <StatTile icon={MessageCircle}  label="Intro DMs to send" value={counts.connected ?? 0} accent="emerald"
          hint="Connected" />
        <StatTile icon={MessageSquare}  label="In messaging" value={counts.messaging ?? 0} accent="brand"
          hint="Active conversations + follow-up track" />
        <StatTile icon={RotateCcw}      label="Not responsive" value={counts.not_responsive ?? 0} accent="rose"
          hint="Hit max follow-ups" />
        <StatTile icon={Ban}            label="Blocked" value={counts.blocked ?? 0} accent="slate"
          hint="Permanently blocked" />
        <StatTile icon={TrendingUp}     label="Declined" value={counts.declined ?? 0} accent="slate" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Pipeline by stage</CardTitle></CardHeader>
          <CardBody>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stageData} margin={{ left: -10, right: 10, top: 10 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} interval={0} angle={-20} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748b" }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Companies by YC batch</CardTitle></CardHeader>
          <CardBody>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={batches.slice(0, 8)} dataKey="value" nameKey="name" outerRadius={90} innerRadius={50} paddingAngle={2}>
                    {batches.slice(0, 8).map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Jump to a task</CardTitle></CardHeader>
        <CardBody>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { to: "/queue/invite_queued", label: "Send requests",    n: counts.invite_queued ?? 0 },
              { to: "/queue/invite_sent",   label: "Check acceptance", n: counts.invite_sent ?? 0 },
              { to: "/queue/connected",     label: "Send intro DMs",   n: counts.connected ?? 0 },
              { to: "/queue/followup",      label: "Follow-ups",       n: counts.messaging ?? 0 },
            ].map(x => (
              <Link key={x.to} to={x.to}
                className="group flex items-center justify-between p-4 rounded-lg border border-slate-200 hover:border-brand-300 hover:bg-brand-50/50 transition">
                <div>
                  <div className="text-sm font-medium text-slate-900">{x.label}</div>
                  <div className="text-xs text-slate-500">Open queue</div>
                </div>
                <div className="text-xl font-semibold text-brand-600 group-hover:text-brand-700">{x.n}</div>
              </Link>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
