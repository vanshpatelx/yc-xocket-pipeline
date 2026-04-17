import { useMemo, useState } from "react";
import { usePeople } from "@/hooks/usePeople";
import { ContactCard } from "@/components/ContactCard";
import { Input } from "@/components/ui/input";
import { STAGES } from "@/lib/stages";
import type { PersonStage } from "@/lib/types";

export function AllContacts() {
  const { data, loading } = usePeople();
  const [q, setQ] = useState("");
  const [stage, setStage] = useState<PersonStage | "">("");

  const filtered = useMemo(() => {
    return data.filter(p => {
      if (stage && p.stage !== stage) return false;
      if (!q) return true;
      const s = q.toLowerCase();
      return (
        p.full_name.toLowerCase().includes(s) ||
        p.companies?.name?.toLowerCase().includes(s) ||
        p.role?.toLowerCase().includes(s) ||
        p.companies?.batch?.toLowerCase().includes(s)
      );
    });
  }, [data, q, stage]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">All Contacts</h1>
        <p className="text-sm text-slate-500 mt-1">
          Full searchable list of everyone in the pipeline.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Search by name, company, role, batch…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="sm:max-w-sm"
        />
        <select
          className="h-9 rounded-md border border-slate-200 bg-white px-3 text-sm"
          value={stage}
          onChange={(e) => setStage(e.target.value as PersonStage | "")}
        >
          <option value="">All stages</option>
          {STAGES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <div className="text-xs text-slate-400 self-center ml-auto">
          {loading ? "Loading…" : `${filtered.length} of ${data.length}`}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {filtered.map(p => <ContactCard key={p.id} p={p} compact />)}
      </div>
    </div>
  );
}
