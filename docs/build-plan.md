# Build plan and timeline

Assumes one developer working most days, starting **Mon 14 Dec 2026**, with a break over the holidays. Each phase ends with something you can show.

## Tech choices
| Need | Tool |
|------|------|
| App | Vite + React + TypeScript |
| Routing | React Router |
| Server data and caching | TanStack Query + `@supabase/supabase-js` |
| Database types | `supabase gen types typescript` → `src/lib/database.types.ts` |
| UI | Tailwind CSS + shadcn/ui (tables, dialogs, forms, date picker) |
| Forms and validation | react-hook-form + zod |
| Dates | date-fns + date-fns-tz (Africa/Kigali) |
| Calendar | FullCalendar (day and week views) |
| Charts | Recharts |
| Tests | Vitest (logic) + SQL test script (database rules) |
| Hosting (demo) | Render (static site), plus a Supabase project with made-up data |

## Folder layout
```
src/
  lib/          supabase client, database types, date helpers, auth/role context
  components/   layout (sidebar), shared UI, status chips
  features/
    auth/       sign-in, route guards
    patients/   register, form, profile + progress tracker
    team/       team directory
    appointments/ booking drawer, attendance, calendar
    dashboard/  reminder lists
    follow-ups/
    reports/
    audit/
supabase/
  migrations/   schema (done)
  seed.sql      made-up demo data
```

## Timeline

### Phase 0: this week (11–13 Dec)
- [ ] Send the questions in `requirements-review.md` §1 to the Operations Manager
- [ ] Generate the screen designs in Claude Design from `design-brief.md`
- [ ] Create the Supabase project. Push the migration and turn off public sign-up.

### Phase 1: foundation (14–18 Dec)
- [x] Scaffold the Vite app. Add Tailwind, shadcn/ui and the Supabase client. Generate the database types.
- [x] Sign-in page, session handling and a role context (receptionist vs view-only)
- [x] App layout: sidebar, routes and a protected-route guard
- [x] `seed.sql` with made-up staff and about 20 patients at different stages
- [x] Deploy to Render (static site) so every later step goes live. Needs the `/* → /index.html` rewrite rule.
- **Milestone:** sign in → see the empty app with the right menu for your role

### Phase 2: people (21–24 Dec)
- [x] Team directory: list, add, edit, active toggle
- [x] Patient register: search table, new/edit form, duplicate MRN/ID error (warned when leaving the field, enforced on save)
- **Milestone:** reception can register patients and staff ✅ *(done early, 15 Dec. Pages sit behind temporary tabs in `App.tsx` until the Phase 1 layout task)*

*Holiday break: 25 Dec – 3 Jan*

### Phase 3: appointments (4–8 Jan)
- [x] Booking drawer: patient search showing the MRN, service, clinician, date/time, urgent flag, "infusion 5 of 6" hint
- [x] Appointment detail: completed / missed / cancel / reschedule
- [x] Calendar: day and week views, colours by service, clinician filter (built in-house instead of FullCalendar)
- **Milestone (first demo to the clinic):** book on Monday → confirm on Wednesday → the calendar updates

### Phase 4: the pathway (11–15 Jan)
- [x] Dashboard reminders: awaiting confirmation, infusion progress, arrange evaluation, follow-up due
- [x] Patient profile with the 6 + 3 progress tracker, visit timeline and follow-up history
- [x] Follow-ups page and the "record outcome" form
- **Milestone:** a patient can be taken through the whole pathway in the app

### Phase 5: management (18–22 Jan)
- [x] Reports: month/year/custom range, counts by service and clinician, missed visits, awaiting confirmation, boosters counted separately (+ CSV export)
- [x] Audit log page (filter by record type and patient)
- [ ] Check view-only mode on every screen. Phone layout for the dashboard and reports. *(Built in; needs a hands-on check in the browser.)*

### Phase 6: test and hand over (25–29 Jan)
- [ ] Run a full walk-through with the receptionist using made-up data
- [ ] Fix feedback, then empty/error states, loading states and accessibility
- [ ] Short user guide (1–2 pages) and the account setup steps
- **Milestone:** full demo to the Operations Manager and administrators

### After the demo
- Apply the clinic's answers to the open questions (evaluation date rule, repeat follow-ups, extra roles…)
- Get KFH IT approval for production hosting (Supabase cloud or self-hosted at the hospital), then move from the demo to live data

## Working rhythm
- One feature per branch, a small commit when each checkbox is done, merge into `main` once it works
- Update this checklist as you go
- Show the clinic something every 1–2 weeks rather than all at the end
