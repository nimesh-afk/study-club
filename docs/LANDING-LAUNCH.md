# Landing page: what is live, and what still needs Nimesh's yes

Checked on 24 December 2026. **The public pages were opened that morning in #114, at Nimesh's request.** The database change was already applied and recorded in the live database by then. So parts 1 and 2 below check and record something that has already happened; nothing here switches anything on.

## 1. The database change `20261219120000_marketing`

**State:** applied to the live database and recorded. Nothing is left to approve. This is a second, separate rehearsal on a throwaway Postgres 16, with all 31 migrations and made-up people.

| Who | Waitlist | Visit totals | Add one to a total |
|---|---|---|---|
| Signed out | refused | refused | refused |
| Student, parent, mentor | read gives 0 rows; add, change and delete refused | the same | refused |
| Admin | reads all; add, change and delete refused | the same | refused |
| Server code | reads, adds, changes, deletes | the same | works |

**Rollback, tested:** it removes exactly what the change added and nothing else, and the change can be applied again afterwards.

**It deletes every waitlist sign-up and every visit count, for good.** To close the pages, set `PUBLIC_PAGES_OPEN` to `false` and leave the tables alone. Only run this with Nimesh's yes, after the pages are closed and after checking whether anyone has joined:

```sql
begin;
drop function public.count_marketing_event(text, text, text, text);
drop table public.marketing_counts;
drop table public.mentor_waitlist;
delete from supabase_migrations.schema_migrations where version = '20261219120000';
commit;
```

## 2. Everything that is public

Live address: `https://thestudyclub.au` (the old `https://study-club-dun.vercel.app` still works). Seen at 375 px from a production build, with no database behind it: nothing is wider than the screen, no page errors, no cookies.

| Page | What it is | At 375 px |
|---|---|---|
| `/` | Parents' landing page, two headlines being compared. **Form: Mentor waitlist** (email, year level, subjects, two optional choices, tick box) | One column. Headline, button, then the example note. Form fields are full width. Leaving out the subjects shows "Choose at least one subject" and keeps the answers |
| `/try` | Students' page: 15 questions, nothing asked or saved. Hidden from search engines, and no other page or the sitemap links to it | Yellow top, one question at a time, right and wrong both marked in words and colour |
| `/guides` | List of guides (one so far) | Mostly empty, tidy |
| `/guides/better-questions-than-hows-study-going` | The first guide | One column, easy to read |
| `/waitlist/leave` | **Form: leave the waitlist** (email) | One box, one button |
| `/privacy` | Was public already; now has the section in part 3 | Long, one column |
| `/sitemap.xml`, `/robots.txt`, link pictures | For search engines and shared links | Not pages |

`/login` and `/join/<code>` were public before. `/mentor/marketing` (results) is for admins only.

**Against docs/MARKETING.md:** no promise about marks, no ATAR, no results, no testimonials, no prices; the example student is labelled as made up. The nearest thing to marketing to students is `/try` with its "Send it to a friend" button: rule 5 allows it, passed on by word of mouth only.

## 3. Privacy wording: Nimesh's yes, 24 December 2026

He reviewed the live policy pages and said yes. The three fixes below are live too. This went live in #114. **If any of it is wrong, say so and it's corrected first.**

Under "Who we are":

> Our front page and guides are public, and parents can join a waitlist there.

New section:

> **If you visit our public pages or join the waitlist**
>
> - **The Mentor waitlist is for parents and carers.** We keep your email, your child's year level, the subjects you choose, your answers to the optional questions, which of our pages and links brought you here, and when you agreed to be emailed. We don't ask for your child's name.
> - We use it to plan the Mentor tier and to email you about it, and for nothing else. Only the club admin can see it. It's deleted when you leave the waitlist, or after 12 months.
> - We count how many people visit our public pages, and which kind of site they came from, as daily totals. There are no cookies and no outside tracking. To count a visit once, your browser tab remembers it until you close the tab. To show you the same wording each time, the app uses your internet address and browser type for a moment, and doesn't save them.

It matches the code, and fits beside "Paying for Premium" (#108): that section covers the payer's details at Stripe, this one covers visitors and the waitlist, and neither contradicts the other. That section only shows once Stripe is set up.

**Three things on the page no longer fitted well.** Nimesh asked for these fixes on 24 December (the clean-up now runs every day by itself, `/api/clean-up`):

| Now | Problem | Suggested |
|---|---|---|
| "Study Club is a small, private study app for one family study club." | Friends can ask to join, other parents are on a waitlist, and Premium will be sold | "Study Club is a small, invite-only study app for VCE students, run by Geval Pty Ltd, trading as Study Club." |
| "we never sell or share your information" | We do send some to Anthropic and, once payments open, Stripe, as the same page says | "we never sell your information, or share it for advertising. The companies that help us run the app are named below." |
| "or after 12 months" | True only if an admin opens the Marketing page then: that is what runs the clean-up. Nothing is due before December 2027 | Keep the words; make the clean-up run by itself before then |

## 4. The 15 answers on `/try`

Claude worked all 15 again. **None look wrong**, and each explanation supports its answer. No person has checked them yet.

| Subject | Answers |
|---|---|
| Biology | Same amino acid · the longest pieces · artificial active |
| Chemistry | It stays the same · +7 · at the anode |
| General Maths | 1.005 · as one goes up, the other tends to go down · 2 × 4 |
| Methods | (x + 1) e^x · 68% · two |
| Psychology | Negative punishment · hippocampus · correlated, but that doesn't show cause |

## 5. Pointing thestudyclub.au at the site: needs Nimesh's yes

**Done 24 December 2026:** Vercel, GoDaddy, Supabase and the pull request (#121). Kept for reference.

Looked up on 24 December, before the change: the domain uses GoDaddy's name servers and shows GoDaddy's parking page. It isn't in the Vercel project. Keep the name servers at GoDaddy.

1. **Vercel** (Claude can do this after the yes): project `study-club` → Settings → Domains → add `thestudyclub.au`, then `www.thestudyclub.au` set to redirect to it.
2. **GoDaddy** (Nimesh): My Products → `thestudyclub.au` → DNS.
   - If "Forwarding" is on, delete it. Delete the parked `A` records for `@` (`3.33.130.190` and `15.197.148.33`).
   - Add two `A` records, name `@`: `216.150.1.1` and `216.150.16.1`.
   - Set the `CNAME` record named `www` to `07f9f6422598421a.vercel-dns-017.com`.
   - Leave `NS`, `MX` and `TXT` records alone. **If Vercel shows different values in step 1, use Vercel's.**
3. Wait until Vercel shows "Valid Configuration" for both (usually under an hour, up to 48). It adds the security certificate itself.
4. **Supabase** (a log-in setting, so part of this yes): Authentication → URL Configuration → add `https://thestudyclub.au/auth/callback` to the redirect list, then change the Site URL. Keep the old entries.
5. **Pull request:** change `SITE_URL` in `src/lib/marketing/config.ts`, so shared links and the sitemap use the new address.
6. If Stripe's test webhook has been set up, point it at the new address.
7. Check: both addresses open the front page, a log-in code works, and the old address still works.

People have to log in once more at the new address. To undo it: put `SITE_URL` and the Supabase Site URL back; the old address never stops working. Log-in emails keep coming from `mail.piyatissa.com`. Don't touch that domain.

## 6. The yeses, in order

1. **Database change:** none needed. Applied and recorded on 24 December.
2. **Privacy wording:** done, his yes on 24 December.
3. **Merging this pull request:** documents only.
4. **Marketing run:** set up the nightly task in `docs/MARKETING-RUN.md`.
5. **Domain:** the steps in part 5.
