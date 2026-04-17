import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, ExternalLink, Save, Ban } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { updatePerson } from "@/hooks/usePeople";
import { blockPerson } from "@/lib/actions";
import type { Person, PersonStage } from "@/lib/types";
import { STAGES, stageMeta } from "@/lib/stages";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardBody } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChatThread } from "@/components/ChatThread";
import { fmtDate, daysSince } from "@/lib/utils";

export function ContactDetail() {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const [p, setP] = useState<Person | null>(null);
  const [form, setForm] = useState<Partial<Person>>({});
  const [saving, setSaving] = useState(false);

  async function loadPerson() {
    const { data } = await supabase.from("people")
      .select(`*, companies(*)`).eq("id", id).single();
    setP(data as unknown as Person);
    setForm({
      stage: data?.stage,
      priority: data?.priority,
      notes: data?.notes ?? "",
      role: data?.role ?? "",
    });
  }

  useEffect(() => { loadPerson(); }, [id]);

  if (!p) return <div className="text-slate-400">Loading…</div>;

  async function save() {
    setSaving(true);
    try {
      await updatePerson(id, { ...form, last_touch_at: new Date().toISOString() });
      await loadPerson();
    } finally { setSaving(false); }
  }

  async function handleBlock() {
    if (window.confirm(`Block ${p!.full_name}? They will never appear in any queue again.`)) {
      await blockPerson(id);
      await loadPerson();
    }
  }

  const meta = stageMeta(p.stage);

  return (
    <div className="space-y-6 max-w-5xl">
      <button onClick={() => nav(-1)} className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{p.full_name}</h1>
          <div className="mt-1 text-sm text-slate-600">
            {p.role || "—"} @ <span className="font-medium text-slate-800">{p.companies?.name}</span>
            {p.companies?.batch && <span className="ml-2 text-xs text-slate-500">· YC {p.companies.batch}</span>}
          </div>
          {p.headline && <div className="mt-1 text-sm text-slate-500">{p.headline}</div>}
          <div className="mt-3 flex items-center gap-2">
            <Badge className={meta.color}>{meta.label}</Badge>
            {p.stage === "messaging" && p.followup_count > 0 && (
              <Badge className="bg-amber-50 text-amber-700 border-amber-200">FU#{p.followup_count}</Badge>
            )}
            {p.priority === 1 && <Badge className="bg-rose-50 text-rose-700 border-rose-200">P1 High</Badge>}
            {p.linkedin_url && (
              <a href={p.linkedin_url} target="_blank" rel="noreferrer"
                className="text-xs text-brand-600 hover:text-brand-700 inline-flex items-center gap-1">
                LinkedIn profile <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {p.stage !== "blocked" && (
            <Button onClick={handleBlock} className="bg-white border-slate-200 text-slate-600 hover:text-rose-600 hover:border-rose-200">
              <Ban className="h-4 w-4" /> Block
            </Button>
          )}
          <Button onClick={save} disabled={saving}>
            <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left column: Chat thread */}
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Messages</CardTitle></CardHeader>
          <ChatThread personId={id} onMessageAdded={loadPerson} />
        </Card>

        {/* Right column: Details */}
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Update</CardTitle></CardHeader>
            <CardBody className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-600">Stage</label>
                <select
                  className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  value={form.stage ?? p.stage}
                  onChange={(e) => setForm({ ...form, stage: e.target.value as PersonStage })}
                >
                  {STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Priority</label>
                <select
                  className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  value={form.priority ?? p.priority}
                  onChange={(e) => setForm({ ...form, priority: Number(e.target.value) })}
                >
                  <option value={1}>P1 — High</option>
                  <option value={2}>P2 — Medium</option>
                  <option value={3}>P3 — Low</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Role</label>
                <Input
                  value={form.role ?? ""}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  placeholder="Founder, CEO, CTO…"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Notes</label>
                <Textarea
                  value={form.notes ?? ""}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Private notes about this contact…"
                />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader><CardTitle>Timeline</CardTitle></CardHeader>
            <CardBody>
              <dl className="text-sm space-y-2">
                {[
                  ["Invite sent",   p.connection_sent_at],
                  ["Connected",     p.connected_at],
                  ["Intro DM sent", p.intro_msg_sent_at],
                  ["Last message",  p.last_message_at],
                  ["Last reply",    p.replied_at],
                  ["Last touch",    p.last_touch_at],
                ].map(([k, v]) => (
                  <div key={k as string} className="flex justify-between gap-4 py-1 border-b border-slate-100 last:border-0">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="text-slate-900">{fmtDate(v as string | null)}</dd>
                  </div>
                ))}
                {p.followup_count > 0 && (
                  <div className="flex justify-between gap-4 py-1">
                    <dt className="text-slate-500">Follow-ups sent</dt>
                    <dd className="text-slate-900">{p.followup_count}</dd>
                  </div>
                )}
              </dl>
              {p.last_touch_at && (
                <div className="mt-3 text-xs text-slate-400">
                  {daysSince(p.last_touch_at)} days since last touch
                </div>
              )}
            </CardBody>
          </Card>

          {p.companies && (
            <Card>
              <CardHeader><CardTitle>{p.companies.name}</CardTitle></CardHeader>
              <CardBody className="space-y-2 text-sm">
                {p.companies.one_liner && <p className="text-slate-700">{p.companies.one_liner}</p>}
                <div className="flex gap-4 text-xs text-slate-500 pt-2">
                  {p.companies.yc_url && <a href={p.companies.yc_url} target="_blank" rel="noreferrer" className="hover:text-brand-700">YC page ↗</a>}
                  {p.companies.website && <a href={p.companies.website} target="_blank" rel="noreferrer" className="hover:text-brand-700">Website ↗</a>}
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
