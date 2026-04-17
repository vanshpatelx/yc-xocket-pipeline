import { useEffect, useState } from "react";
import { Save, CheckCircle2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSettings, type AppSettings } from "@/hooks/useSettings";
import { deriveTargets } from "@/lib/targets";

export function Settings() {
  const { settings, loading, saving, save } = useSettings();
  const [form, setForm] = useState<AppSettings>(settings);
  const [saved, setSaved] = useState(false);

  useEffect(() => { setForm(settings); }, [settings]);

  async function onSave() {
    await save(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  if (loading) return <div className="text-slate-400">Loading…</div>;

  const set = <K extends keyof AppSettings>(k: K, v: AppSettings[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">
          Tune the campaign once; everything else — daily tasks, the plan table, the dashboard — updates live.
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle>Campaign</CardTitle></CardHeader>
        <CardBody className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Campaign start date" hint="When outreach kicked off. Used to anchor Week 1 of the plan.">
            <Input type="date" value={form.campaign_start_date}
              onChange={(e) => set("campaign_start_date", e.target.value)} />
          </Field>
          <Field label="Working days per week" hint="How many days the BDE actually works. Used to split weekly targets into daily quotas.">
            <Input type="number" min={1} max={7} value={form.working_days_per_week}
              onChange={(e) => set("working_days_per_week", Number(e.target.value))} />
          </Field>
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Weekly capacity & funnel</CardTitle></CardHeader>
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field label="Connection requests / week" hint="The only number you really set. LinkedIn caps ≈100–150/week safely.">
              <Input type="number" min={0} value={form.weekly_invites_target}
                onChange={(e) => set("weekly_invites_target", Number(e.target.value))} />
            </Field>
            <Field label="Expected acceptance rate (%)" hint="Share of invites that get accepted. Typical 30–40%.">
              <Input type="number" min={1} max={100} value={form.expected_acceptance_rate}
                onChange={(e) => set("expected_acceptance_rate", Number(e.target.value))} />
            </Field>
            <Field label="Expected reply rate (%)" hint="Share of intro DMs that get a reply. Typical 15–25%.">
              <Input type="number" min={1} max={100} value={form.expected_reply_rate}
                onChange={(e) => set("expected_reply_rate", Number(e.target.value))} />
            </Field>
          </div>
          <DerivedPreview form={form} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader><CardTitle>Follow-up cadence</CardTitle></CardHeader>
        <CardBody className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Field label="Check acceptance after (days)" hint="Days after invite before you check if they accepted.">
            <Input type="number" min={1} value={form.wait_days_check_acceptance}
              onChange={(e) => set("wait_days_check_acceptance", Number(e.target.value))} />
          </Field>
          <Field label="Follow-up interval (days)" hint="Days of silence before the next follow-up is due. Same interval for all rounds.">
            <Input type="number" min={1} value={form.followup_interval_days}
              onChange={(e) => set("followup_interval_days", Number(e.target.value))} />
          </Field>
          <Field label="Max follow-ups" hint="After this many follow-ups with no reply, auto-mark as Not Responsive.">
            <Input type="number" min={1} max={20} value={form.max_followups}
              onChange={(e) => set("max_followups", Number(e.target.value))} />
          </Field>
        </CardBody>
      </Card>

      <div className="flex items-center gap-3 sticky bottom-4 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg px-4 py-3 shadow-sm">
        <Button onClick={onSave} disabled={saving}>
          <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save settings"}
        </Button>
        {saved && (
          <span className="text-sm text-emerald-600 inline-flex items-center gap-1">
            <CheckCircle2 className="h-4 w-4" /> Saved
          </span>
        )}
      </div>
    </div>
  );
}

function DerivedPreview({ form }: { form: AppSettings }) {
  const t = deriveTargets(form);
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
      <div className="text-xs font-medium text-slate-700 mb-2">Your plan (derived automatically):</div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-slate-700">
        <Stat label="Per day" rows={[
          [`${t.dailyInvites}`, "invites"],
          [`${t.dailyIntroDms}`, "intro DMs"],
          [`${t.dailyFollowups}`, "follow-ups"],
        ]}/>
        <Stat label="Per week" rows={[
          [`${t.weeklyInvites}`, "invites"],
          [`${t.weeklyIntroDms}`, "intro DMs"],
          [`${t.weeklyFollowups}`, "follow-ups"],
        ]}/>
        <Stat label="Expected results / week" rows={[
          [`${Math.round(t.weeklyInvites * form.expected_acceptance_rate / 100)}`, "new connections"],
          [`${Math.round(t.weeklyIntroDms * form.expected_reply_rate / 100)}`, "replies"],
        ]}/>
        <div className="text-xs text-slate-500">
          Up to {form.max_followups} follow-ups at {form.followup_interval_days}-day intervals before giving up.
        </div>
      </div>
    </div>
  );
}

function Stat({ label, rows }: { label: string; rows: [string, string][] }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">{label}</div>
      {rows.map(([n, l]) => (
        <div key={l} className="flex items-baseline gap-1">
          <span className="font-semibold tabular-nums">{n}</span>
          <span className="text-xs text-slate-500">{l}</span>
        </div>
      ))}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-slate-700">{label}</label>
      <div className="mt-1">{children}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}
