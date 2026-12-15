-- KTRC demo data: ALL NAMES, IDs AND PHONE NUMBERS ARE MADE UP.
--
-- How to use: Supabase dashboard → SQL Editor → paste this whole file → Run.
-- Run it once. It stops with an error if the demo data is already there.
--
-- Dates are relative to the day you run it ("12 days ago", "in 3 days"),
-- so the dashboard always has something to show. Re-seed to refresh them
-- (see "Remove the demo data" at the bottom).
--
-- What you get:
--   12 team members (1 inactive)
--   20 patients (clinic MRNs 400101–400120), one at every stage of the pathway:
--     new referral · waiting for labs · preparation done · 4 of 6 infusions ·
--     no next infusion booked · past booking not confirmed · evaluation to arrange ·
--     evaluation booked · follow-up due · follow-up not reached · boosters ·
--     follow-up not due yet · discontinued · missed + rescheduled · cancelled ·
--     urgent today · optional psychologist/somatic sessions · last infusion today ·
--     non-Rwandan patient · discharged

-- ---------------------------------------------------------------------------
-- Helpers (pg_temp = they disappear when the SQL Editor session ends)
-- ---------------------------------------------------------------------------

-- A Kigali-time timestamp `d` days from today at `hhmm`
create or replace function pg_temp.at_day(d int, hhmm text default '09:00')
returns timestamptz language sql as $$
  select ((now() at time zone 'Africa/Kigali')::date + d + hhmm::time) at time zone 'Africa/Kigali'
$$;

-- One appointment. Status defaults to: past → completed, future → booked.
create or replace function pg_temp.visit(
  p_mrn text,
  p_service public.service_type,
  p_clinician text,
  p_day int,
  p_status public.appointment_status default null,
  p_time text default '09:00',
  p_urgent boolean default false
) returns uuid language plpgsql as $$
declare
  v_when timestamptz := pg_temp.at_day(p_day, p_time);
  v_patient uuid := (select id from public.patients where mrn = p_mrn);
  v_clinician uuid := (select id from public.staff where full_name = p_clinician);
  v_id uuid;
begin
  if v_patient is null then raise exception 'Unknown patient MRN %', p_mrn; end if;
  if v_clinician is null then raise exception 'Unknown clinician %', p_clinician; end if;

  insert into public.appointments (patient_id, service, clinician_id, scheduled_at, status, is_urgent)
  values (
    v_patient, p_service, v_clinician, v_when,
    coalesce(p_status, case when v_when < now() then 'completed' else 'booked' end::public.appointment_status),
    p_urgent
  )
  returning id into v_id;
  return v_id;
end $$;

-- `p_count` appointments of the same service, every `p_every` days from `p_first_day`
create or replace function pg_temp.series(
  p_mrn text, p_service public.service_type, p_clinician text,
  p_first_day int, p_count int, p_every int
) returns void language plpgsql as $$
begin
  for i in 0 .. p_count - 1 loop
    perform pg_temp.visit(p_mrn, p_service, p_clinician, p_first_day + i * p_every);
  end loop;
end $$;

-- A follow-up call recorded `d` days from today
create or replace function pg_temp.follow_up(
  p_evaluation uuid, p_day int, p_outcome public.follow_up_outcome, p_note text
) returns void language sql as $$
  insert into public.follow_ups (patient_id, evaluation_id, contacted_on, outcome, note)
  select patient_id, id, (now() at time zone 'Africa/Kigali')::date + p_day, p_outcome, p_note
  from public.appointments where id = p_evaluation
$$;

-- ---------------------------------------------------------------------------
-- Data
-- ---------------------------------------------------------------------------
do $$
declare
  -- Clinicians (short names for readability below)
  head  text := 'Dr Jean-Claude Habimana';  -- psychiatrist, Center Head
  psy2  text := 'Dr Aline Uwase';           -- psychiatrist, administrator
  pg1   text := 'Grace Mukamana';           -- psychologist, administrator
  pg2   text := 'Eric Niyonzima';           -- psychologist, administrator
  pg3   text := 'Diane Ingabire';           -- psychologist
  gp    text := 'Dr Patrick Mugisha';       -- general practitioner
  n1    text := 'Claudine Uwimana';         -- nurse
  n2    text := 'Samuel Nkurunziza';        -- nurse
  ev    uuid;                               -- an evaluation appointment id
  missed uuid;                              -- a missed appointment id
  rebooked uuid;                            -- the appointment that replaced it
begin
  if exists (select 1 from public.patients where mrn = '400101') then
    raise exception 'Demo data is already loaded. Remove it first (see the bottom of seed.sql).';
  end if;

  -- Team directory -----------------------------------------------------------
  insert into public.staff (full_name, role, is_center_head, holds_admin_role, active) values
    (head,                  'psychiatrist',         true,  true,  true),
    (psy2,                  'psychiatrist',         false, true,  true),
    (pg1,                   'psychologist',         false, true,  true),
    (pg2,                   'psychologist',         false, true,  true),
    (pg3,                   'psychologist',         false, false, true),
    (gp,                    'general_practitioner', false, false, true),
    (n1,                    'nurse',                false, false, true),
    (n2,                    'nurse',                false, false, true),
    ('Fabrice Ndayisaba',   'nurse',                false, false, false), -- left the clinic
    ('Josiane Umutoni',     'receptionist',         false, false, true),
    ('Olivier Hakizimana',  'cashier',              false, false, true),
    ('Yvonne Mukeshimana',  'operations_manager',   false, true,  true);

  -- Patient register (registered roughly in the order they were referred) -----
  insert into public.patients
    (full_name, gender, national_id, date_of_birth, mrn, nationality, phone, emergency_contact, referral_source, care_status)
  values
    ('Solange Ingabire',          'female', '1197870011223344', '1978-03-14', '400120', 'Rwandan',   '+250 788 100 120', 'Paul Ingabire, +250 788 200 120',  'Private psychiatrist',           'discharged'),
    ('Brigitte Umuhoza',          'female', '1198270022334455', '1982-07-02', '400111', 'Rwandan',   '+250 788 100 111', 'Jean Umuhoza, +250 788 200 111',   'District hospital referral',     'active'),
    ('Theogene Ndayishimiye',     'male',   '1197580033445566', '1975-11-21', '400110', 'Rwandan',   '+250 788 100 110', null,                               'Internal hospital referral',     'active'),
    ('Alice Mukandayisenga',      'female', '1199070044556677', '1990-01-30', '400109', 'Rwandan',   '+250 788 100 109', 'Marie Mukandayisenga, +250 788 200 109', 'Private psychiatrist',     'active'),
    ('Fabrice Gasana',            'male',   '1198880055667788', '1988-05-09', '400112', 'Rwandan',   '+250 788 100 112', null,                               'District hospital referral',     'active'),
    ('Esther Iradukunda',         'female', '1199570066778899', '1995-09-17', '400113', 'Rwandan',   '+250 788 100 113', null,                               'Internal hospital referral',     'discontinued'),
    ('Patrick Bizimana',          'male',   '1198080077889900', '1980-12-05', '400108', 'Rwandan',   '+250 788 100 108', 'Claire Bizimana, +250 788 200 108', 'Private psychiatrist',          'active'),
    ('Josiane Uwamahoro',         'female', '1199270088990011', '1992-04-11', '400107', 'Rwandan',   '+250 788 100 107', null,                               'District hospital referral',     'active'),
    ('Clarisse Ishimwe',          'female', '1199670099001122', '1996-08-23', '400105', 'Rwandan',   '+250 788 100 105', null,                               'Self-referred',                  'active'),
    ('Jean Bosco Nshimiyimana',   'male',   '1198580010112233', '1985-02-28', '400104', 'Rwandan',   '+250 788 100 104', 'Anne Nshimiyimana, +250 788 200 104', 'Internal hospital referral', 'active'),
    ('Olivier Habimana',          'male',   '1199180012131415', '1991-06-06', '400118', 'Rwandan',   '+250 788 100 118', null,                               'Private psychiatrist',           'active'),
    ('Emmanuel Habiyaremye',      'male',   '1198780013141516', '1987-10-19', '400106', 'Rwandan',   '+250 788 100 106', null,                               'District hospital referral',     'active'),
    ('Eric Niyonsenga',           'male',   '1199380014151617', '1993-03-03', '400114', 'Rwandan',   '+250 788 100 114', null,                               'Self-referred',                  'active'),
    ('Sandrine Mutoni',           'female', '1199870015161718', '1998-12-12', '400103', 'Rwandan',   '+250 788 100 103', 'Rose Mutoni, +250 788 200 103',    'Internal hospital referral',     'active'),
    ('Divine Uwineza',            'female', '1200070016171819', '2000-07-25', '400117', 'Rwandan',   '+250 788 100 117', null,                               'Private psychiatrist',           'active'),
    ('Vestine Mukamurenzi',       'female', '1197370017181920', '1973-01-08', '400115', 'Rwandan',   '+250 788 100 115', null,                               'District hospital referral',     'active'),
    ('Jean-Pierre Kabila Mbuyi',  'male',   'OP1234567',        '1984-09-14', '400119', 'Congolese', '+250 788 100 119', null,                               'Self-referred',                  'active'),
    ('Didier Kamanzi',            'male',   '1198980018192021', '1989-11-30', '400102', 'Rwandan',   '+250 788 100 102', null,                               'Internal hospital referral',     'active'),
    ('Chantal Uwera',             'female', null,               '1994-05-16', '400101', 'Rwandan',   '+250 788 100 101', null,                               'District hospital referral',     'active'),
    ('Samuel Rukundo',            'male',   '1198680019202122', '1986-02-02', '400116', 'Rwandan',   '+250 788 100 116', 'Agnes Rukundo, +250 788 200 116',  'Self-referred',                  'active');

  -- Appointments, one patient at a time -------------------------------------
  -- Day numbers: negative = days ago, 0 = today, positive = days ahead.

  -- 400101 · New referral: first consultation booked in 2 days
  perform pg_temp.visit('400101', 'psychiatric_consultation', head, 2);

  -- 400102 · Consultation done, waiting for lab results (nothing else booked)
  perform pg_temp.visit('400102', 'psychiatric_consultation', psy2, -12);

  -- 400103 · Preparation done, infusion 1 booked tomorrow
  perform pg_temp.visit('400103', 'psychiatric_consultation', head, -40);
  perform pg_temp.visit('400103', 'ketamine_preparation', pg1, -8);
  perform pg_temp.visit('400103', 'ketamine_infusion', n1, 1, null, '10:00');

  -- 400104 · 4 of 6 infusions, next one booked
  perform pg_temp.visit('400104', 'psychiatric_consultation', psy2, -60);
  perform pg_temp.visit('400104', 'ketamine_preparation', pg2, -30);
  perform pg_temp.series('400104', 'ketamine_infusion', n1, -25, 4, 4);   -- days -25, -21, -17, -13
  perform pg_temp.visit('400104', 'integration', pg2, -19);
  perform pg_temp.visit('400104', 'integration', pg2, -11);
  perform pg_temp.visit('400104', 'ketamine_infusion', n1, 2);

  -- 400105 · 4 of 6 infusions, NO next infusion booked (should be flagged); one missed integration
  perform pg_temp.visit('400105', 'psychiatric_consultation', head, -70);
  perform pg_temp.visit('400105', 'ketamine_preparation', pg1, -45);
  perform pg_temp.series('400105', 'ketamine_infusion', n2, -40, 4, 4);   -- -40 … -28
  perform pg_temp.visit('400105', 'integration', pg1, -34);
  perform pg_temp.visit('400105', 'integration', pg1, -30, 'missed');

  -- 400106 · 3 of 6 done; infusion 2 days ago still "booked" (awaiting attendance confirmation)
  perform pg_temp.visit('400106', 'psychiatric_consultation', psy2, -50);
  perform pg_temp.visit('400106', 'ketamine_preparation', pg3, -25);
  perform pg_temp.series('400106', 'ketamine_infusion', n2, -20, 3, 4);   -- -20, -16, -12
  perform pg_temp.visit('400106', 'integration', pg3, -14);
  perform pg_temp.visit('400106', 'ketamine_infusion', n2, -2, 'booked');

  -- 400107 · All 6 infusions done, 3rd integration booked → evaluation to arrange
  perform pg_temp.visit('400107', 'psychiatric_consultation', head, -80);
  perform pg_temp.visit('400107', 'ketamine_preparation', pg1, -55);
  perform pg_temp.series('400107', 'ketamine_infusion', n1, -50, 6, 4);   -- -50 … -30
  perform pg_temp.visit('400107', 'integration', pg1, -44);
  perform pg_temp.visit('400107', 'integration', pg1, -36);
  perform pg_temp.visit('400107', 'integration', pg1, 3);

  -- 400108 · Course complete, evaluation booked in 5 days
  perform pg_temp.visit('400108', 'psychiatric_consultation', psy2, -90);
  perform pg_temp.visit('400108', 'ketamine_preparation', pg2, -65);
  perform pg_temp.series('400108', 'ketamine_infusion', n2, -60, 6, 4);   -- -60 … -40
  perform pg_temp.series('400108', 'integration', pg2, -54, 3, 8);        -- -54, -46, -38
  perform pg_temp.visit('400108', 'psychiatric_evaluation', head, 5);

  -- 400109 · Evaluation 95 days ago → 3-month follow-up DUE
  perform pg_temp.visit('400109', 'psychiatric_consultation', head, -200);
  perform pg_temp.visit('400109', 'ketamine_preparation', pg3, -180);
  perform pg_temp.series('400109', 'ketamine_infusion', n1, -175, 6, 4);  -- -175 … -155
  perform pg_temp.series('400109', 'integration', pg3, -169, 3, 8);       -- -169, -161, -153
  perform pg_temp.visit('400109', 'psychiatric_evaluation', head, -95);

  -- 400110 · Follow-up due, one call attempt: could not reach (stays pending)
  perform pg_temp.visit('400110', 'psychiatric_consultation', psy2, -210);
  perform pg_temp.visit('400110', 'ketamine_preparation', pg2, -190);
  perform pg_temp.series('400110', 'ketamine_infusion', n2, -185, 6, 4);  -- -185 … -165
  perform pg_temp.series('400110', 'integration', pg2, -179, 3, 8);
  ev := pg_temp.visit('400110', 'psychiatric_evaluation', psy2, -100);
  perform pg_temp.follow_up(ev, -6, 'not_reached', 'No answer. Try again next week.');

  -- 400111 · Follow-up done (booster requested) + 2 boosters
  perform pg_temp.visit('400111', 'psychiatric_consultation', head, -300);
  perform pg_temp.visit('400111', 'ketamine_preparation', pg1, -280);
  perform pg_temp.series('400111', 'ketamine_infusion', n1, -275, 6, 4);  -- -275 … -255
  perform pg_temp.series('400111', 'integration', pg1, -269, 3, 8);
  ev := pg_temp.visit('400111', 'psychiatric_evaluation', head, -240);
  perform pg_temp.follow_up(ev, -148, 'booster_requested', 'Mood dipping again; discussed booster with psychologist.');
  perform pg_temp.visit('400111', 'ketamine_infusion', n1, -60);          -- booster 1
  perform pg_temp.visit('400111', 'ketamine_infusion', n2, -20);          -- booster 2

  -- 400112 · Evaluation 30 days ago → follow-up scheduled, not due yet
  perform pg_temp.visit('400112', 'psychiatric_consultation', psy2, -110);
  perform pg_temp.visit('400112', 'ketamine_preparation', pg3, -90);
  perform pg_temp.series('400112', 'ketamine_infusion', n2, -85, 6, 4);   -- -85 … -65
  perform pg_temp.series('400112', 'integration', pg3, -79, 3, 8);
  perform pg_temp.visit('400112', 'psychiatric_evaluation', psy2, -30);

  -- 400113 · Discontinued after 2 infusions (no reminders because status = discontinued)
  perform pg_temp.visit('400113', 'psychiatric_consultation', head, -100);
  perform pg_temp.visit('400113', 'ketamine_preparation', pg2, -80);
  perform pg_temp.series('400113', 'ketamine_infusion', n1, -75, 2, 4);

  -- 400114 · One infusion missed, rescheduled and completed; next booked tomorrow
  perform pg_temp.visit('400114', 'psychiatric_consultation', psy2, -45);
  perform pg_temp.visit('400114', 'ketamine_preparation', pg1, -22);
  perform pg_temp.visit('400114', 'ketamine_infusion', n2, -18);
  missed := pg_temp.visit('400114', 'ketamine_infusion', n2, -14, 'missed');
  rebooked := pg_temp.visit('400114', 'ketamine_infusion', n2, -12);
  update public.appointments set rescheduled_from_id = missed where id = rebooked;
  perform pg_temp.visit('400114', 'ketamine_infusion', n2, -8);
  perform pg_temp.visit('400114', 'ketamine_infusion', n2, 1, null, '11:00');

  -- 400115 · Preparation cancelled, rebooked in 4 days
  perform pg_temp.visit('400115', 'psychiatric_consultation', head, -20);
  perform pg_temp.visit('400115', 'ketamine_preparation', pg2, -5, 'cancelled');
  perform pg_temp.visit('400115', 'ketamine_preparation', pg2, 4);

  -- 400116 · Urgent call: consultation squeezed in today at 15:00
  perform pg_temp.visit('400116', 'psychiatric_consultation', psy2, 0, 'booked', '15:00', true);

  -- 400117 · Optional services: psychologist consultation + somatic session; preparation booked
  perform pg_temp.visit('400117', 'psychiatric_consultation', psy2, -35);
  perform pg_temp.visit('400117', 'psychologist_consultation', pg3, -25);
  perform pg_temp.visit('400117', 'somatic_experience', pg3, -15);
  perform pg_temp.visit('400117', 'ketamine_preparation', pg3, 6);

  -- 400118 · 5 of 6 done, 6th infusion today at 14:00
  perform pg_temp.visit('400118', 'psychiatric_consultation', head, -55);
  perform pg_temp.visit('400118', 'ketamine_preparation', pg1, -33);
  perform pg_temp.series('400118', 'ketamine_infusion', n1, -28, 5, 4);   -- -28 … -12
  perform pg_temp.visit('400118', 'integration', pg1, -22);
  perform pg_temp.visit('400118', 'integration', pg1, -14);
  perform pg_temp.visit('400118', 'ketamine_infusion', n1, 0, 'booked', '14:00');

  -- 400119 · Non-Rwandan (passport): consultation done, psychologist consultation booked
  perform pg_temp.visit('400119', 'psychiatric_consultation', head, -15);
  perform pg_temp.visit('400119', 'psychologist_consultation', pg2, 3);

  -- 400120 · Discharged after a full course and a good follow-up
  perform pg_temp.visit('400120', 'psychiatric_consultation', psy2, -400);
  perform pg_temp.visit('400120', 'ketamine_preparation', pg3, -380);
  perform pg_temp.series('400120', 'ketamine_infusion', n2, -375, 6, 4);  -- -375 … -355
  perform pg_temp.series('400120', 'integration', pg3, -369, 3, 8);
  ev := pg_temp.visit('400120', 'psychiatric_evaluation', psy2, -340);
  perform pg_temp.follow_up(ev, -248, 'doing_well', 'Doing well, back at work.');

  -- The GP (gp) has no appointments: lab-result checks aren't a booking service.
end $$;

-- Quick check: one row per patient with their progress
select clinic_number, mrn, full_name, care_status,
       initial_infusions_completed as infusions, boosters_completed as boosters,
       integrations_completed as integrations, evaluation_status, follow_up_status
from public.v_patient_progress
where mrn like '4001__'
order by mrn;

-- ---------------------------------------------------------------------------
-- Remove the demo data (select these lines and run them, then re-run the file)
-- ---------------------------------------------------------------------------
-- delete from public.follow_ups   where patient_id in (select id from public.patients where mrn like '4001__');
-- delete from public.appointments where patient_id in (select id from public.patients where mrn like '4001__');
-- delete from public.patients     where mrn like '4001__';
-- delete from public.staff where full_name in (
--   'Dr Jean-Claude Habimana','Dr Aline Uwase','Grace Mukamana','Eric Niyonzima','Diane Ingabire',
--   'Dr Patrick Mugisha','Claudine Uwimana','Samuel Nkurunziza','Fabrice Ndayisaba',
--   'Josiane Umutoni','Olivier Hakizimana','Yvonne Mukeshimana')
--   and not exists (select 1 from public.appointments a where a.clinician_id = staff.id);
