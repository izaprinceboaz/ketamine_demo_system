# Design brief: KTRC Clinic System

Design the screens for a staff web app used by a small mental health clinic, the Ketamine Treatment and Research Center (KTRC) at a hospital in Rwanda. Patients are referred, attend by appointment and go through a set treatment pathway. The app replaces paper and spreadsheets for booking, recording attendance and patient follow-up.

## Who uses it
- **Receptionist**: the only person who enters data. Uses the app all day on a desktop PC at the front desk. Needs speed: quick patient search, booking in a few clicks, clear "what needs my attention today".
- **Administrators and the Operations Manager**: view only. They check the calendar, reminders and monthly or annual reports, mostly on a laptop and sometimes on a phone.

Design desktop first (1440px), and also show the Dashboard and Reports at phone width. View-only users see the same screens with no create, edit or record buttons.

## The treatment pathway (drives the whole design)
1. Psychiatric consultation (first visit)
2. GP checks the lab results, then hands the patient to a psychologist (not tracked in the app)
3. One **ketamine preparation** session
4. **Six infusions** (numbered 1–6) and **three integration sessions** (numbered 1–3)
5. **Psychiatric evaluation** about one week after the course ends
6. A **follow-up call 3 months after the evaluation**. Infusions after the sixth are **boosters** and are counted separately.

Optional services at any time: psychologist consultation, somatic experience session.

Progress counts **only completed visits**, never bookings.

## Screens to design

### 1. Sign in
Email and password, clinic name, no sign-up link.

### 2. Dashboard (home)
Reminder lists, most urgent first. Each item shows the patient name with the **MRN** (hospital record number) next to it, because names can be similar.
- **Awaiting attendance confirmation**: appointments whose time has passed with nothing recorded. Shows MRN, service and date. Actions: *Completed*, *Missed*, *Reschedule*.
- **Infusion course in progress**: for example "MRN 104522 • 4 of 6 infusions completed". Flag *No next infusion booked* or *Booked session passed without confirmation*.
- **Arrange psychiatric evaluation**: shown after the 6th infusion. Shows the 3rd integration date if there is one, a target date, and the status (To arrange → Booked → Completed).
- **3-month follow-up due**: Action: *Record follow-up* (date and outcome).
- A small strip for **today's appointments**.

### 3. Calendar
Day and week views of appointments, colour-coded by service, with a filter by clinician. Status styles: Booked, Completed, Missed, Cancelled, Awaiting confirmation. Mark urgent bookings.

### 4. Book appointment (drawer or modal)
Patient search by name, MRN or clinic number. Each result shows name, MRN and clinic number. Then service, clinician (filtered from the team directory), date and time, an "Urgent" toggle and a short scheduling note. For infusions and integrations, show which session it would be ("This will be infusion 5 of 6"; "Booster 2" after six). Show a soft warning if infusion 1 is booked with no completed preparation session.

### 5. Appointment detail and recording attendance
Booking details, then *Confirm attendance* (completed), *Record as missed*, *Cancel* and *Reschedule*. Show a change history at the bottom.

### 6. Patient register
A table with clinic number (1, 2, 3…), full name, MRN, gender, date of birth and status (Active / Discontinued / Discharged). Search and a "New patient" button.

**New / edit patient form:** full name, gender, national ID number, date of birth, MRN, nationality, phone, emergency contact, referral source. Clinic number, ID number and MRN must be clearly separate fields. Show a duplicate warning if the MRN or ID number already exists.

### 7. Patient profile
- Header: name, MRN, clinic number, status
- **Treatment progress tracker**: 6 infusion steps and 3 integration steps, each completed step showing its date; preparation status; evaluation status and date; 3-month follow-up due date and outcome; booster count
- Visit timeline (all services)
- Follow-up history

This is the most important screen to get right.

### 8. Follow-ups
A list of patients due, overdue or pending for the 3-month call. Record the contact date and an outcome: *Doing well / Needs clinical review / Booster requested / Could not reach / Declined*. "Could not reach" keeps the patient on the list.

### 9. Reports (management)
Period selector: month, year or custom range. Show:
- appointments booked
- services completed, by service and by clinician
- confirmed missed visits
- appointments awaiting confirmation
- initial infusions and boosters as **separate** counts

Use summary tiles, a bar chart by service, and a table of clinician × service.

### 10. Team directory
Name, role (psychiatrist, psychologist, GP, nurse, receptionist, cashier, operations manager), an admin-role badge and an active/inactive toggle. The list feeds the clinician selector.

### 11. Audit log (management only)
Who changed what and when, filterable by patient.

## Sample data (all fictional)
Team: 2 psychiatrists (one is the Center Head), 3 psychologists, 1 GP, 2 nurses. About 20 patients at different stages: new referral, preparation done, 4 of 6 infusions, course complete with evaluation to arrange, follow-up due, one with 2 boosters, one discontinued. MRNs are 6-digit numbers. Use Rwandan-style names. Time zone: Kigali. Date format: DD Mon YYYY. 24-hour time.

## Visual direction
- Calm, clinical and trustworthy, not "techy". Mental health setting: soft neutrals with one calm accent colour (deep teal or blue-green). No alarming reds except for genuinely overdue items.
- Dense but readable tables. Large, clear status chips. Plenty of whitespace on the dashboard.
- Left sidebar navigation: Dashboard, Calendar, Patients, Follow-ups, Reports, Team, Audit log. Show the signed-in user and their role in the sidebar.
- Use a placeholder for the clinic logo. Do not use the hospital's real branding.
- Accessible contrast. Never use colour alone for status. Include a light and a dark theme.

## Empty, error and edge states to include
- Dashboard with no reminders
- Patient search with no match (offer "Create patient")
- Duplicate MRN error
- Attempting to confirm attendance before the appointment time (blocked, with an explanation)
- A view-only user looking at an appointment (no action buttons)
