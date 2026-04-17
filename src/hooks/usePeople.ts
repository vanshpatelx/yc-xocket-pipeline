import { useCallback, useEffect, useState } from "react";
import { supabase, fetchAll } from "@/lib/supabase";
import type { Person, PersonStage } from "@/lib/types";

const SELECT = `id, company_id, full_name, role, linkedin_url, headline, location, priority, stage,
  connection_sent_at, connected_at, intro_msg_sent_at, followup_1_sent_at, followup_2_sent_at,
  followup_count, last_message_at, replied_at,
  last_touch_at, notes, created_at, updated_at,
  companies ( id, name, batch, yc_slug, yc_url, website, one_liner, long_description, industry_tags )`;

export function usePeople(filter?: { stage?: PersonStage | PersonStage[]; limit?: number }) {
  const [data, setData] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const build = () => {
        let q = supabase.from("people").select(SELECT)
          .order("priority", { ascending: true })
          .order("created_at", { ascending: false });
        if (filter?.stage) {
          if (Array.isArray(filter.stage)) q = q.in("stage", filter.stage);
          else q = q.eq("stage", filter.stage);
        }
        return q;
      };
      const rows = filter?.limit
        ? (await build().range(0, filter.limit - 1)).data ?? []
        : await fetchAll(build);
      setData(rows as unknown as Person[]);
    } catch (e: any) {
      setError(e.message ?? "Failed");
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(filter)]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}

export async function updatePerson(id: string, patch: Partial<Person>) {
  const { error } = await supabase.from("people").update(patch).eq("id", id);
  if (error) throw error;
}

export async function stageCount(stage: PersonStage): Promise<number> {
  const { count, error } = await supabase
    .from("people").select("*", { count: "exact", head: true }).eq("stage", stage);
  if (error) throw error;
  return count ?? 0;
}

const ALL_STAGES: PersonStage[] = [
  "invite_queued", "invite_sent", "connected", "messaging",
  "declined", "not_reachable", "not_responsive", "blocked",
];

export async function stageCounts(): Promise<Record<string, number>> {
  const results = await Promise.all(
    ALL_STAGES.map(async (s) => {
      const { count } = await supabase
        .from("people").select("*", { count: "exact", head: true }).eq("stage", s);
      return [s, count ?? 0] as const;
    })
  );
  const { count: total } = await supabase
    .from("people").select("*", { count: "exact", head: true });
  const out: Record<string, number> = { __total: total ?? 0 };
  results.forEach(([s, c]) => { out[s] = c; });
  return out;
}
