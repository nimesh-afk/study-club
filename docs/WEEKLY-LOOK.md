# Weekly look at real use (roadmap job 8)

Once a week (the nightly build on Monday night, for the week just ended), Claude runs these **read-only** queries on the live database and puts a short summary in "Last night" in `docs/ROADMAP.md`, with the top three fixes. The morning report carries it to Nimesh.

Rules for the summary:
- **Counts only.** No names, emails, answers, notes or anything a student wrote. A count under 3 is written "fewer than 3" when it is about a single topic or question, so nobody can be picked out.
- Test Student, Test Parent and Test Mentor are left out (display names starting `Test `).
- Weeks run Monday to Sunday, Melbourne time, as in the app (`src/lib/progress/week.ts`). A study day is a day with a daily review answer or a quiz try, the same as the student's home page.
- Faults come from Vercel's runtime errors for the same 7 days (the `get_runtime_errors` tool, project `study-club`), as counts and routes only.
- The first four summaries finish job 8. After that, keep it going only if Nimesh wants it.

## The queries

All of them were run on the live database on 23 December 2026 (with the test accounts swapped in, to see real numbers): they work.

Every query starts with the same week. Paste the block at the top, then one query after it. To look at another week, change the `- 7` (e.g. `- 14` for the week before).

```sql
with wk as (
  select (date_trunc('week', (now() at time zone 'Australia/Melbourne')::date) - interval '7 days')::date as monday
), bounds as (
  select (monday::timestamp at time zone 'Australia/Melbourne') as starts,
         ((monday + 7)::timestamp at time zone 'Australia/Melbourne') as ends,
         monday
  from wk
), students as (
  select id from profiles where role = 'student' and display_name not like 'Test %'
), activity as (
  select student_id, reviewed_at as at from review_logs
  union all
  select student_id, created_at from checkpoint_attempts
)
```

### 1. The number that matters: students who practised on 3 or more days

```sql
, days as (
  select a.student_id, count(distinct (a.at at time zone 'Australia/Melbourne')::date) as n
  from activity a, bounds b
  where a.at >= b.starts and a.at < b.ends and a.student_id in (select id from students)
  group by 1
)
select (select monday from bounds) as week_of,
       (select count(*) from students) as students,
       count(*) filter (where n >= 1) as studied_at_all,
       count(*) filter (where n >= 3) as three_days_or_more,
       count(*) filter (where n >= 5) as five_days_or_more
from days;
```

Goal (Nimesh, 19 December 2026): 20 students on 3 or more days by the end of Term 1.

### 2. What they did

```sql
select
  (select count(*) from review_logs r, bounds b where r.reviewed_at >= b.starts and r.reviewed_at < b.ends and r.student_id in (select id from students)) as review_answers,
  (select count(*) from checkpoint_attempts c, bounds b where c.created_at >= b.starts and c.created_at < b.ends and c.student_id in (select id from students)) as quiz_tries,
  (select count(*) from checkpoint_attempts c, bounds b where c.created_at >= b.starts and c.created_at < b.ends and c.passed and c.student_id in (select id from students)) as quizzes_passed,
  (select count(*) from explanations e, bounds b where e.created_at >= b.starts and e.created_at < b.ends and e.student_id in (select id from students)) as teach_this_topic_tries,
  (select count(*) from ai_usage u, bounds b where u.created_at >= b.starts and u.created_at < b.ends and u.purpose = 'check_review' and u.user_id in (select id from students)) as check_with_ai_calls;
```

`check_review` is the "Check with AI" button in the daily review (`src/lib/review-check/`). If it stays 0 while students use the button, check the purpose names: `select purpose, count(*) from ai_usage group by 1;`.

### 3. Where students stop

```sql
-- Enrolled students who have never answered anything (signed up, then stopped).
select count(*) as never_started
from students s
where not exists (select 1 from activity a where a.student_id = s.id);
```

```sql
-- Students whose last activity was 7 to 21 days ago (were studying, have stopped).
select count(*) as gone_quiet
from (select student_id, max(at) as last from activity where student_id in (select id from students) group by 1) x
where x.last < now() - interval '7 days' and x.last >= now() - interval '21 days';
```

```sql
-- Topics where quizzes are tried but rarely passed this week (the hard gates).
select sub.code, o.code as topic, count(*) as tries, count(*) filter (where c.passed) as passed,
       count(distinct c.student_id) as students
from checkpoint_attempts c
join objectives o on o.id = c.objective_id
join subjects sub on sub.id = o.subject_id
, bounds b
where c.created_at >= b.starts and c.created_at < b.ends and c.status = 'marked'
  and c.student_id in (select id from students)
group by 1, 2
having count(distinct c.student_id) >= 3
order by (count(*) filter (where c.passed))::float / count(*), count(*) desc
limit 5;
```

The query lists only topics that 3 or more students tried, so nobody can be picked out. If it returns nothing, say so.

### 4. What people told us

```sql
select
  (select count(*) from app_feedback f, bounds b where f.created_at >= b.starts and f.created_at < b.ends) as feedback_notes,
  (select count(*) from question_flags q, bounds b where q.created_at >= b.starts and q.created_at < b.ends) as question_flags,
  (select count(*) from safety_flags s, bounds b where s.created_at >= b.starts and s.created_at < b.ends) as safety_flags,
  (select count(*) from safety_flags where reviewed_at is null) as safety_flags_not_reviewed;
```

Read feedback notes and question flags to find fixes, but don't quote them in the report.

## The summary (template)

> **Week of <Monday>:** <n> students; <n> studied, <n> on 3+ days (goal 20 by end of Term 1). <n> review answers, <n> quiz tries (<n> passed), <n> "Teach this topic". Never started: <n>. Gone quiet: <n>. Hardest quiz this week: <subject topic> (<passed> of <tries>). Faults: <n> (<routes>). Feedback: <n> notes, <n> question flags, <n> safety flags.
> **Top three fixes:** 1. … 2. … 3. …
