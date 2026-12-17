// Supabase returns at most 1,000 rows at a time and gives no error when there
// are more. Use this for any list that can grow past that. `load` gets one
// batch: it must sort by a unique column (e.g. .order("id")) and end with
// .range(from, to), or rows could be missed or repeated.
export const BATCH = 1000;

export async function allRows<T>(
  load: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += BATCH) {
    const { data, error } = await load(from, from + BATCH - 1);
    if (error) throw new Error("Could not load all the rows.");
    const batch = (data ?? []) as T[];
    rows.push(...batch);
    if (batch.length < BATCH) return rows;
  }
}
