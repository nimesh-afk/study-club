// How a topic's area of study is written on mentor screens, e.g.
// "Unit 3 · Area of study 1: What are the current and future options…".

export type AreaTopic = { unit: string | null; area_of_study: string };
export type Area = { short: string; full: string };

const keyOf = (t: AreaTopic) => `${t.unit ?? ""}|${t.area_of_study}`;

/**
 * Returns a function giving the label for a topic. `topics` must be the subject's topics in sort order.
 * Areas are numbered within each unit, in order (as in the Chemistry study design). If the same area
 * runs across several units (e.g. Calculus in Methods) or there are no units (strands), our order isn't
 * the official numbering, so the name is used without a number.
 */
export function areaLabeller(topics: AreaTopic[], groupingLabel: string): (t: AreaTopic) => Area {
  const areas = new Map(topics.map((t) => [keyOf(t), t]));
  const names = [...areas.values()].map((t) => t.area_of_study);
  const numbered = topics.every((t) => t.unit) && new Set(names).size === names.length;

  const labels = new Map<string, Area>();
  const seenInUnit = new Map<string, number>();
  for (const [key, t] of areas) {
    const n = (seenInUnit.get(t.unit ?? "") ?? 0) + 1;
    seenInUnit.set(t.unit ?? "", n);
    const unit = t.unit ? `${t.unit} · ` : "";
    const full = `${unit}${groupingLabel}${numbered ? ` ${n}` : ""}: ${t.area_of_study}`;
    labels.set(key, { short: numbered ? `${unit}${groupingLabel} ${n}` : full, full });
  }
  return (t) => labels.get(keyOf(t)) ?? { short: t.area_of_study, full: t.area_of_study };
}

/** Splits topics into runs with the same area, keeping their order. */
export function groupByArea<T extends AreaTopic>(topics: T[], groupingLabel: string): { label: string; topics: T[] }[] {
  const labelOf = areaLabeller(topics, groupingLabel);
  const groups: { label: string; topics: T[] }[] = [];
  for (const t of topics) {
    const label = labelOf(t).full;
    const last = groups[groups.length - 1];
    if (last?.label === label) last.topics.push(t);
    else groups.push({ label, topics: [t] });
  }
  return groups;
}
