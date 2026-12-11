# KTRC System — Requirements Review

Review of *KTRC System Requirements* (Operations Manager's Office, 8 December 2026).
Stack: React + TypeScript (Vite) front end, Supabase (Postgres, Auth, Row Level Security).

The document covers the core workflow well. This file lists:

1. **Questions the clinic must answer** before the build is finalised
2. **Gaps** the document does not mention but the system needs, with the default this build uses until the clinic decides
3. How each requirement maps to the database (`supabase/migrations/`)

---

## 1. Questions for the clinic (blocking or high impact)

| # | Question | Why it matters | Default used for now |
|---|----------|----------------|----------------------|
| Q1 | **Which date governs the psychiatric evaluation**: one week after the 6th infusion, or one week after the 3rd integration? (The document itself asks the clinic to confirm.) | Drives the "arrange evaluation" target date. | The **later** of the two dates + 7 days. |
| Q2 | **What happens after the first 3-month follow-up?** Is there a repeat schedule (every 3 months? 6 months?), and when does it stop? | Without a rule the reminder fires once and the patient drops off the list. | One follow-up only, as the document states. |
| Q3 | **Data hosting.** Rwanda's data protection law (Law No. 058/2021) generally requires personal data to be stored in Rwanda unless NCSA authorises storage abroad. Supabase has no Rwanda region. Has KFH IT / the DPO approved cloud hosting, or should the system run on hospital servers (self-hosted Supabase)? | Health data is sensitive personal data. This decides where the production system can run. | Use a hosted Supabase project for the **demo only, with fictitious data**. |
| Q4 | **Who can log in besides reception and management?** The Center Head is not named in the access list, and clinicians (GP, psychologists, nurses) and the cashier have no access listed. | Decides the user roles and permissions. | Three roles: Receptionist (edit), Administrator and Operations Manager (view only). The Center Head gets the Administrator role. |
| Q5 | **Who covers when the receptionist is absent?** "Sole data-entry user" means nothing can be recorded during leave or illness. | Clinic continuity. | Any user with the Receptionist role can enter data, so a backup person can get that role. Every change is logged with the user's name. |
| Q6 | **Psychiatrist count.** Reception books the first consultation with "one of the two psychiatrists", but the team has "two psychiatrists in total", including the Center Head and one administrator. Are both bookable? | Clinician selector for consultations. | The selector shows every active psychiatrist in the team directory. |
| Q7 | **Who is the responsible clinician for an infusion?** A psychiatrist, the GP or a nurse? Can a nurse be selected at all? | Reports group completed services by clinician. | Any active clinician (psychiatrist, psychologist, GP or nurse) can be selected for any service. |
| Q8 | **Repeat treatment courses.** If a patient restarts treatment months later, does a new course of 6 infusions and 3 integrations begin, or are all later infusions boosters? | Session numbering and the booster count. | Infusions 1–6 in the patient's history are the initial course. Every later infusion is a booster. |
| Q9 | **Urgent calls.** The purpose statement mentions urgent calls but no workflow follows. Should they be recorded, and how (a same-day visit, or a call log)? | Activity reports. | A booking can be marked **urgent**, and reception can record a visit that was not booked in advance (a walk-in). |
| Q10 | **Follow-up outcomes.** Which outcomes should reception choose from? | A fixed list makes reports consistent. | Doing well / Needs clinical review / Booster requested / Could not reach / Declined follow-up. "Could not reach" keeps the follow-up pending. |
| Q11 | **Gender options** and **ID for non-Rwandans** (passport or refugee ID?). Is an ID number required for every patient, including minors? | Patient register validation. | Gender: Female / Male / Other. ID number is optional but must be unique when entered. MRN is required and unique. |

## 2. Gaps: things the system needs that the document does not mention

### Patient record
- **Phone number and an emergency or next-of-kin contact.** Reception cannot do the 3-month follow-up without a phone number. *(Added as proposed fields.)*
- **Referral source** (referring doctor or facility). This is useful for management reports in a referral-based clinic. *(Added as an optional field.)*
- **Care status: Active / Discontinued / Discharged.** A patient who stops treatment would otherwise stay on the "fewer than 6 infusions" reminder for ever. Only *Active* patients produce reminders. *(Added.)*
- **Duplicate check.** Search by name, MRN or ID before creating a patient. The database rejects a duplicate MRN or ID number.
- Clinic numbers are assigned automatically and cannot be edited. A failed save can leave a gap in the sequence. That is normal and harmless.

### Appointments
- **Statuses**: Booked → Completed / Missed (confirmed) / Cancelled. The document covers completed and missed but not **cancelled**, which is needed when a patient or the clinic cancels in advance. *(Added.)*
- **Rescheduling** keeps a link to the original booking, so the history is preserved and counts are not inflated. Progress counts only *completed* visits, as the document requires.
- **Grace period** before the "time has passed without an entry" alert. *Default: the alert appears as soon as the appointment time has passed. Confirm whether the clinic prefers the end of the day.*
- **Duration and double booking.** Should the system block two bookings for the same clinician at the same time? Is there a limit on infusion chairs or rooms per time slot? *Not enforced for now.*
- **Clinic hours, working days and public holidays** for the booking calendar. *Time zone: Africa/Kigali.*
- **Preparation session before infusion 1.** Should the system warn if infusion 1 is booked with no completed preparation session? *Proposed: a warning only, not a block.*
- **Corrections.** If a visit was recorded as completed by mistake, reception can correct it. The change is written to the audit log and the session numbers recalculate automatically.

### Pathway steps not covered by reminders
- **Steps 2–3 (lab results and handovers).** The document assigns these to the GP and the psychologist but defines no tracking. Should reception see a "waiting for lab results" or "handed over to psychologist" status? *Not built. Confirm whether it is needed.*
- **Assigned psychologist.** The psychologist "follows the patient through" the course, so it may help to record one lead psychologist per patient. *Not built. Confirm.*

### Team directory
- **Active / inactive** staff, so a former employee stays on historical records but disappears from the clinician selector. *(Added.)*
- A clinician can also hold an administrative role, so the clinical role (psychiatrist, psychologist…) is stored separately from the system access role. *(Added.)*
- **Who maintains the directory?** *Default: reception, as the only data-entry user.*

### Security, privacy and operations
- **Audit trail** of who created or changed each patient, appointment and follow-up, and when. *(Added. Visible to management.)*
- **Accounts**: individual logins only, no shared accounts. Turn on MFA, sign users out after a period of inactivity, and create accounts by invitation (no public sign-up).
- **Out of scope unless the clinic says otherwise**: clinical notes, lab results, billing and payments (the cashier has no stated role in the system), SMS or email reminders to patients, and integration with the hospital EMR (the MRN is typed in by hand).
- **Backups and data retention**: how long records are kept, and who may export them.
- **Report export**: do management need Excel or PDF exports, or is viewing on screen enough?
- **Language**: English only, or Kinyarwanda and French as well?

## 3. How the requirements map to the build

| Requirement | Where it is implemented |
|-------------|-------------------------|
| Seven services in the booking menu | `service_type` enum |
| Sequential clinic number, plus ID and MRN in separate fields | `patients.clinic_number` (identity column), `national_id`, `mrn` (unique) |
| Team directory feeds the clinician selector | `staff` table (`active = true`) |
| Receptionist is the only user who can edit; management can view | Row Level Security policies + `user_profiles.app_role` |
| Booking → completed visit | `appointments.status`. A visit cannot be marked completed or missed before its time. |
| Infusions/integrations numbered by session; boosters after 6 | `v_appointments.session_number`, `is_booster`. Numbers come **only from completed visits**, so booking or rescheduling cannot change them. |
| Alert: time passed without an entry | `v_appointments.awaiting_confirmation` |
| Reminder: fewer than 6 infusions, no next booking or an unconfirmed past booking | `v_patient_progress` (`initial_infusions_completed`, `next_infusion_at`, `unconfirmed_past_infusions`) |
| Reminder: 6th infusion recorded → arrange the evaluation | `v_patient_progress.evaluation_status` = `to_arrange` → `booked` → `completed`; `third_integration_at`, `evaluation_target_date` |
| Reminder: 3 months after the completed evaluation | `v_patient_progress.follow_up_due_on`, `follow_up_status`; outcomes recorded in `follow_ups` |
| Reports by month, year or custom range, by service and clinician, missed visits, awaiting confirmation, boosters counted separately | Query `v_appointments` filtered on `local_date` |
