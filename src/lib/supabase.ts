import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, key, {
  auth: { persistSession: false },
});

/**
 * Paginate through a PostgREST query to bypass the server-side row cap
 * (Supabase default is 1000). Pass a builder factory so each page is a
 * fresh query (range is applied per call).
 */
export async function fetchAll<T = any>(
  build: () => any,
  pageSize = 1000
): Promise<T[]> {
  const out: T[] = [];
  let from = 0;
  // Safety cap to avoid accidental infinite loops
  for (let i = 0; i < 1000; i++) {
    const to = from + pageSize - 1;
    const { data, error } = await build().range(from, to);
    if (error) throw error;
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < pageSize) break;
    from += pageSize;
  }
  return out;
}
