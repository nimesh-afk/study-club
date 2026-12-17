export type SubjectOption = { id: string; name: string };

// Tick boxes for the subjects a student is enrolled in (field name: subject_ids).
export function SubjectCheckboxes({ subjects, enrolled = [] }: { subjects: SubjectOption[]; enrolled?: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      {subjects.map((s) => (
        <label key={s.id} className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="subject_ids" value={s.id} defaultChecked={enrolled.includes(s.id)} />
          {s.name}
        </label>
      ))}
    </div>
  );
}
