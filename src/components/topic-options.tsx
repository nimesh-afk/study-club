import { groupByArea } from "@/lib/areas";

export type TopicOption = {
  id: string;
  code: string;
  title: string | null;
  statement: string;
  unit: string | null;
  area_of_study: string;
};

/** The topics for a <select>, under a heading for each area of study (or strand). */
export function TopicOptions({ topics, groupingLabel }: { topics: TopicOption[]; groupingLabel: string }) {
  return groupByArea(topics, groupingLabel).map((g) => (
    <optgroup key={g.topics[0].id} label={g.label}>
      {g.topics.map((t) => (
        <option key={t.id} value={t.id}>
          {t.code} {t.title ?? t.statement}
        </option>
      ))}
    </optgroup>
  ));
}
