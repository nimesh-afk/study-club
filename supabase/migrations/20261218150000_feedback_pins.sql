-- Feedback pins: a suggestion can point at a spot on a page, and the admin's
-- board has one more column ("doing").
-- Changes app_feedback only. New columns are empty for older suggestions.
-- Who can read and write rows is unchanged; senders may also fill in the new
-- columns when they add a suggestion (never afterwards).

alter table public.app_feedback
  -- The page's path, without anything after "?".
  add column page   text check (page ~ '^/' and char_length(page) <= 200),
  -- {"label": "Daily review", "x": 0.5, "y": 0.3, "width": 375, "height": 812}
  -- The name of what was tapped, where on the screen (0 to 1), and the screen size.
  add column spot   jsonb check (jsonb_typeof(spot) = 'object' and char_length(spot::text) <= 600),
  -- e.g. "iPhone, Safari"
  add column device text check (char_length(device) between 1 and 60);

alter table public.app_feedback drop constraint app_feedback_status_check;
alter table public.app_feedback add constraint app_feedback_status_check
  check (status in ('new', 'planned', 'doing', 'done', 'not_now'));

grant insert (page, spot, device) on public.app_feedback to authenticated;
