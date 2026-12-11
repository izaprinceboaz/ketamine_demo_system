-- KTRC core schema: patients, team directory, appointments, follow-ups,
-- role-based access, audit log, and the views that drive reminders and reports.
-- See docs/requirements-review.md for the decisions behind each default.

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

-- System access role (who can do what in the app).
create type public.app_role as enum ('receptionist', 'administrator', 'operations_manager');

-- Clinical / job role shown in the team directory.
create type public.staff_role as enum (
  'psychiatrist', 'psychologist', 'general_practitioner', 'nurse',
  'receptionist', 'cashier', 'operations_manager'
);

create type public.service_type as enum (
  'psychiatric_consultation',
  'psychologist_consultation',
  'ketamine_preparation',
  'ketamine_infusion',
  'somatic_experience',
  'integration',
  'psychiatric_evaluation'
);

create type public.appointment_status as enum ('booked', 'completed', 'missed', 'cancelled');

create type public.care_status as enum ('active', 'discontinued', 'discharged');

create type public.follow_up_outcome as enum (
  'doing_well', 'needs_clinical_review', 'booster_requested', 'not_reached', 'declined'
);

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.staff (
  id               uuid primary key default gen_random_uuid(),
  full_name        text not null check (length(trim(full_name)) > 0),
  role             public.staff_role not null,
  holds_admin_role boolean not null default false,
  is_center_head   boolean not null default false,
  active           boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Links a Supabase Auth user to an access role (and optionally a staff entry).
-- Accounts are created by invitation; there is no self sign-up.
create table public.user_profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  staff_id   uuid references public.staff (id),
  app_role   public.app_role not null,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.patients (
  id                uuid primary key default gen_random_uuid(),
  clinic_number     integer generated always as identity unique,
  full_name         text not null check (length(trim(full_name)) > 0),
  gender            text not null check (gender in ('female', 'male', 'other')),
  national_id       text,
  date_of_birth     date not null,
  mrn               text not null check (length(trim(mrn)) > 0),
  nationality       text not null,
  -- Proposed additions (not in the requirements document):
  phone             text,
  emergency_contact text,
  referral_source   text,
  care_status       public.care_status not null default 'active',
  created_at        timestamptz not null default now(),
  created_by        uuid default auth.uid() references auth.users (id),
  updated_at        timestamptz not null default now()
);

create unique index patients_mrn_key on public.patients (upper(trim(mrn)));
create unique index patients_national_id_key on public.patients (upper(trim(national_id)))
  where national_id is not null and trim(national_id) <> '';
create index patients_full_name_search on public.patients
  using gin (full_name extensions.gin_trgm_ops);

create table public.appointments (
  id                  uuid primary key default gen_random_uuid(),
  patient_id          uuid not null references public.patients (id) on delete restrict,
  service             public.service_type not null,
  clinician_id        uuid not null references public.staff (id) on delete restrict,
  scheduled_at        timestamptz not null,
  status              public.appointment_status not null default 'booked',
  status_recorded_at  timestamptz,
  status_recorded_by  uuid references auth.users (id),
  is_urgent           boolean not null default false,
  rescheduled_from_id uuid references public.appointments (id),
  admin_note          text,  -- scheduling notes only; no clinical content
  created_at          timestamptz not null default now(),
  created_by          uuid default auth.uid() references auth.users (id),
  updated_at          timestamptz not null default now()
);

create index appointments_patient_service on public.appointments (patient_id, service, status);
create index appointments_scheduled_at on public.appointments (scheduled_at);
create index appointments_status_scheduled on public.appointments (status, scheduled_at);
create index appointments_clinician on public.appointments (clinician_id, scheduled_at);

-- One row per follow-up contact attempt after a completed psychiatric evaluation.
create table public.follow_ups (
  id            uuid primary key default gen_random_uuid(),
  patient_id    uuid not null references public.patients (id) on delete restrict,
  evaluation_id uuid not null references public.appointments (id) on delete restrict,
  contacted_on  date not null,
  outcome       public.follow_up_outcome not null,
  note          text,
  created_at    timestamptz not null default now(),
  created_by    uuid default auth.uid() references auth.users (id)
);

create index follow_ups_evaluation on public.follow_ups (evaluation_id);

create table public.audit_log (
  id         bigint generated always as identity primary key,
  table_name text not null,
  record_id  uuid not null,
  action     text not null,
  old_data   jsonb,
  new_data   jsonb,
  changed_by uuid,
  changed_at timestamptz not null default now()
);

create index audit_log_record on public.audit_log (table_name, record_id);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger staff_updated_at before update on public.staff
  for each row execute function public.set_updated_at();
create trigger patients_updated_at before update on public.patients
  for each row execute function public.set_updated_at();
create trigger appointments_updated_at before update on public.appointments
  for each row execute function public.set_updated_at();

-- Attendance rules: a visit can only be confirmed (completed / missed) once its
-- time has passed (15 min tolerance for walk-ins), and only active clinicians
-- can be booked.
create function public.appointments_guard() returns trigger
language plpgsql as $$
begin
  if new.status in ('completed', 'missed')
     and (tg_op = 'INSERT' or new.status is distinct from old.status
          or new.scheduled_at is distinct from old.scheduled_at)
     and new.scheduled_at > now() + interval '15 minutes' then
    raise exception 'Attendance can only be recorded after the appointment time';
  end if;

  if (tg_op = 'INSERT' or new.clinician_id is distinct from old.clinician_id)
     and not exists (select 1 from public.staff where id = new.clinician_id and active) then
    raise exception 'Selected clinician is not active in the team directory';
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'booked' then
      new.status_recorded_at := now();
      new.status_recorded_by := auth.uid();
    end if;
  elsif new.status is distinct from old.status then
    new.status_recorded_at := case when new.status = 'booked' then null else now() end;
    new.status_recorded_by := case when new.status = 'booked' then null else auth.uid() end;
  end if;

  return new;
end;
$$;

create trigger appointments_guard before insert or update on public.appointments
  for each row execute function public.appointments_guard();

-- A follow-up must point at a completed psychiatric evaluation of the same patient.
create function public.follow_ups_guard() returns trigger
language plpgsql as $$
begin
  if not exists (
    select 1 from public.appointments
    where id = new.evaluation_id
      and patient_id = new.patient_id
      and service = 'psychiatric_evaluation'
      and status = 'completed'
  ) then
    raise exception 'Follow-up must reference a completed psychiatric evaluation for this patient';
  end if;
  return new;
end;
$$;

create trigger follow_ups_guard before insert or update on public.follow_ups
  for each row execute function public.follow_ups_guard();

create function public.write_audit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_log (table_name, record_id, action, new_data, changed_by)
    values (tg_table_name, new.id, tg_op, to_jsonb(new), auth.uid());
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.audit_log (table_name, record_id, action, old_data, new_data, changed_by)
    values (tg_table_name, new.id, tg_op, to_jsonb(old), to_jsonb(new), auth.uid());
    return new;
  else
    insert into public.audit_log (table_name, record_id, action, old_data, changed_by)
    values (tg_table_name, old.id, tg_op, to_jsonb(old), auth.uid());
    return old;
  end if;
end;
$$;

create trigger staff_audit after insert or update or delete on public.staff
  for each row execute function public.write_audit();
create trigger patients_audit after insert or update or delete on public.patients
  for each row execute function public.write_audit();
create trigger appointments_audit after insert or update or delete on public.appointments
  for each row execute function public.write_audit();
create trigger follow_ups_audit after insert or update or delete on public.follow_ups
  for each row execute function public.write_audit();

-- ---------------------------------------------------------------------------
-- Access control
-- ---------------------------------------------------------------------------

create function public.current_app_role() returns public.app_role
language sql stable security definer set search_path = public as $$
  select app_role from public.user_profiles where user_id = auth.uid() and active;
$$;

alter table public.staff         enable row level security;
alter table public.user_profiles enable row level security;
alter table public.patients      enable row level security;
alter table public.appointments  enable row level security;
alter table public.follow_ups    enable row level security;
alter table public.audit_log     enable row level security;

-- Every signed-in clinic user can read clinic records.
create policy "clinic users read staff" on public.staff
  for select to authenticated using (public.current_app_role() is not null);
create policy "clinic users read patients" on public.patients
  for select to authenticated using (public.current_app_role() is not null);
create policy "clinic users read appointments" on public.appointments
  for select to authenticated using (public.current_app_role() is not null);
create policy "clinic users read follow-ups" on public.follow_ups
  for select to authenticated using (public.current_app_role() is not null);

-- Only reception writes. No delete policies: records are cancelled, never deleted.
create policy "reception inserts staff" on public.staff
  for insert to authenticated with check (public.current_app_role() = 'receptionist');
create policy "reception updates staff" on public.staff
  for update to authenticated
  using (public.current_app_role() = 'receptionist')
  with check (public.current_app_role() = 'receptionist');

create policy "reception inserts patients" on public.patients
  for insert to authenticated with check (public.current_app_role() = 'receptionist');
create policy "reception updates patients" on public.patients
  for update to authenticated
  using (public.current_app_role() = 'receptionist')
  with check (public.current_app_role() = 'receptionist');

create policy "reception inserts appointments" on public.appointments
  for insert to authenticated with check (public.current_app_role() = 'receptionist');
create policy "reception updates appointments" on public.appointments
  for update to authenticated
  using (public.current_app_role() = 'receptionist')
  with check (public.current_app_role() = 'receptionist');

create policy "reception inserts follow-ups" on public.follow_ups
  for insert to authenticated with check (public.current_app_role() = 'receptionist');
create policy "reception updates follow-ups" on public.follow_ups
  for update to authenticated
  using (public.current_app_role() = 'receptionist')
  with check (public.current_app_role() = 'receptionist');

-- Users see their own profile; management sees all. Profiles are managed by
-- the project owner in the Supabase dashboard (service role).
create policy "own profile or management" on public.user_profiles
  for select to authenticated
  using (user_id = auth.uid()
         or public.current_app_role() in ('administrator', 'operations_manager'));

create policy "management reads audit log" on public.audit_log
  for select to authenticated
  using (public.current_app_role() in ('administrator', 'operations_manager'));

revoke delete on public.staff, public.patients, public.appointments, public.follow_ups
  from anon, authenticated;
revoke all on public.audit_log, public.user_profiles from anon;
revoke insert, update, delete on public.audit_log, public.user_profiles from authenticated;

-- ---------------------------------------------------------------------------
-- Views (security_invoker so the RLS policies above still apply)
-- ---------------------------------------------------------------------------

-- Appointments with patient/clinician details, session numbers and booster flag.
-- Session numbers come only from COMPLETED visits, in date order, so booking or
-- rescheduling can never change a patient's progress.
create view public.v_appointments with (security_invoker = true) as
with numbered as (
  select a.*,
         row_number() over (
           partition by a.patient_id, a.service, a.status
           order by a.scheduled_at, a.created_at
         ) as rn
  from public.appointments a
)
select
  n.id, n.patient_id, n.service, n.clinician_id, n.scheduled_at, n.status,
  n.status_recorded_at, n.status_recorded_by, n.is_urgent, n.rescheduled_from_id,
  n.admin_note, n.created_at, n.created_by, n.updated_at,
  (n.scheduled_at at time zone 'Africa/Kigali')::date as local_date,
  p.clinic_number, p.full_name as patient_name, p.mrn, p.care_status,
  s.full_name as clinician_name, s.role as clinician_role,
  case when n.status = 'completed' and n.service in ('ketamine_infusion', 'integration')
       then n.rn end as session_number,
  (n.status = 'completed' and n.service = 'ketamine_infusion' and n.rn > 6) as is_booster,
  (n.status = 'booked' and n.scheduled_at < now()) as awaiting_confirmation
from numbered n
join public.patients p on p.id = n.patient_id
join public.staff s on s.id = n.clinician_id;

-- One row per patient: treatment progress, evaluation and follow-up status.
create view public.v_patient_progress with (security_invoker = true) as
with infusions as (
  select patient_id,
         count(*) filter (where session_number <= 6) as initial_done,
         count(*) filter (where session_number > 6)  as boosters_done,
         max(scheduled_at) filter (where session_number = 6) as sixth_at
  from public.v_appointments
  where service = 'ketamine_infusion' and status = 'completed'
  group by patient_id
),
integrations as (
  select patient_id,
         count(*) filter (where session_number <= 3) as done,
         max(scheduled_at) filter (where session_number = 3) as third_at
  from public.v_appointments
  where service = 'integration' and status = 'completed'
  group by patient_id
),
booked_infusions as (
  select patient_id,
         min(scheduled_at) filter (where scheduled_at >= now()) as next_at,
         count(*) filter (where scheduled_at < now())           as unconfirmed_past
  from public.appointments
  where service = 'ketamine_infusion' and status = 'booked'
  group by patient_id
),
base as (
  select
    p.id as patient_id, p.clinic_number, p.full_name, p.mrn, p.care_status,
    coalesce(i.initial_done, 0)       as initial_infusions_completed,
    coalesce(i.boosters_done, 0)      as boosters_completed,
    coalesce(g.done, 0)               as integrations_completed,
    i.sixth_at                        as sixth_infusion_at,
    g.third_at                        as third_integration_at,
    b.next_at                         as next_infusion_at,
    coalesce(b.unconfirmed_past, 0)   as unconfirmed_past_infusions,
    ev_done.id                        as evaluation_id,
    ev_done.scheduled_at              as evaluation_completed_at,
    ev_booked.scheduled_at            as evaluation_booked_at
  from public.patients p
  left join infusions i on i.patient_id = p.id
  left join integrations g on g.patient_id = p.id
  left join booked_infusions b on b.patient_id = p.id
  left join lateral (
    select e.id, e.scheduled_at
    from public.appointments e
    where e.patient_id = p.id and e.service = 'psychiatric_evaluation'
      and e.status = 'completed' and e.scheduled_at >= i.sixth_at
    order by e.scheduled_at desc
    limit 1
  ) ev_done on true
  left join lateral (
    select e.scheduled_at
    from public.appointments e
    where e.patient_id = p.id and e.service = 'psychiatric_evaluation' and e.status = 'booked'
    order by e.scheduled_at
    limit 1
  ) ev_booked on true
)
select
  b.*,
  case
    when b.evaluation_id is not null then 'completed'
    when b.evaluation_booked_at is not null then 'booked'
    when b.sixth_infusion_at is not null then 'to_arrange'
    else 'not_due'
  end as evaluation_status,
  -- Q1 default: later of (6th infusion, 3rd integration) + 7 days.
  (greatest(b.sixth_infusion_at, b.third_integration_at) at time zone 'Africa/Kigali')::date + 7
    as evaluation_target_date,
  ((b.evaluation_completed_at at time zone 'Africa/Kigali')::date + interval '3 months')::date
    as follow_up_due_on,
  fu.contacted_on as last_follow_up_on,
  fu.outcome      as last_follow_up_outcome,
  case
    when b.evaluation_id is null then null
    when exists (select 1 from public.follow_ups f
                 where f.evaluation_id = b.evaluation_id and f.outcome <> 'not_reached')
      then 'done'
    when ((b.evaluation_completed_at at time zone 'Africa/Kigali')::date + interval '3 months')::date
         <= (now() at time zone 'Africa/Kigali')::date
      then 'due'
    else 'scheduled'
  end as follow_up_status
from base b
left join lateral (
  select f.contacted_on, f.outcome
  from public.follow_ups f
  where f.evaluation_id = b.evaluation_id
  order by f.contacted_on desc, f.created_at desc
  limit 1
) fu on true;
