# KTRC Clinic System (demo)

Staff web app for the Ketamine Treatment and Research Center (KFH Rwanda). Reception books appointments, records attendance and follow-ups. Management sees the calendar, reminders and reports.

**Stack:** React + TypeScript (Vite) · Supabase (Postgres, Auth, Row Level Security)

## Docs
- [docs/requirements-review.md](docs/requirements-review.md): questions for the clinic, gaps in the requirements, and where each requirement is implemented

## Database
`supabase/migrations/20261210000000_core_schema.sql` creates:

| Object | Purpose |
|--------|---------|
| `staff` | Team directory (feeds the clinician selector) |
| `user_profiles` | Links a login to its role: `receptionist` (edit) or `administrator` / `operations_manager` (view only) |
| `patients` | Patient register with an automatic clinic number, unique MRN and ID number |
| `appointments` | Bookings → completed / missed / cancelled |
| `follow_ups` | 3-month follow-up contacts after the psychiatric evaluation |
| `audit_log` | Who changed what (management can read it) |
| `v_appointments` | Appointments with patient and clinician names, session numbers, booster flag and the awaiting-confirmation flag. Used for the calendar and reports. |
| `v_patient_progress` | One row per patient: infusions x/6, boosters, integrations x/3, evaluation status and follow-up due date. Used for the dashboard reminders. |

Session numbers are calculated from **completed** visits only, so booking or rescheduling can never change a patient's progress.

### Setup
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```
Then, in the Supabase dashboard:
1. Turn off public sign-ups (Authentication → Providers → Email → disable "Allow new users to sign up").
2. Invite each staff user.
3. Add a row for each user in `user_profiles` with their role.

> Use fictitious data only until KFH has approved where production data will be hosted (see Q3 in the requirements review).
