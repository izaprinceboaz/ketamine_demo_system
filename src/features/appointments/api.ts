import {
  keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient,
} from "@tanstack/react-query"
import { supabase } from "@/lib/supabase"
import type { Enums, Tables, TablesInsert } from "@/lib/database.types"

export type Service = Enums<"service_type">
export type AppointmentStatus = Enums<"appointment_status">

// One appointment as the screens use it (from the v_appointments view)
export type Appointment = {
  id: string
  patientId: string
  patientName: string
  mrn: string
  clinicNumber: number
  service: Service
  clinicianId: string
  clinicianName: string
  scheduledAt: string
  status: AppointmentStatus
  isUrgent: boolean
  adminNote: string | null
  sessionNumber: number | null // infusion/integration number, only for completed visits
  isBooster: boolean
  awaitingConfirmation: boolean // booked, but the time has passed with nothing recorded
  rescheduledFromId: string | null
  createdAt: string
  statusRecordedAt: string | null
}

// Views make every column nullable in the generated types; these never are.
function toAppointment(r: Tables<"v_appointments">): Appointment {
  const scheduledAt = r.scheduled_at!
  const status = r.status!
  return {
    id: r.id!,
    patientId: r.patient_id!,
    patientName: r.patient_name ?? "",
    mrn: r.mrn ?? "",
    clinicNumber: r.clinic_number ?? 0,
    service: r.service!,
    clinicianId: r.clinician_id!,
    clinicianName: r.clinician_name ?? "",
    scheduledAt,
    status,
    isUrgent: !!r.is_urgent,
    adminNote: r.admin_note,
    sessionNumber: r.session_number,
    isBooster: !!r.is_booster,
    awaitingConfirmation: status === "booked" && new Date(scheduledAt).getTime() < Date.now(),
    rescheduledFromId: r.rescheduled_from_id,
    createdAt: r.created_at!,
    statusRecordedAt: r.status_recorded_at,
  }
}

// All appointments in a time range (calendar), optionally for one clinician
export function useAppointments(range: { from: string; to: string }, clinicianId?: string) {
  return useQuery({
    queryKey: ["appointments", "range", range.from, range.to, clinicianId ?? "all"],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let query = supabase
        .from("v_appointments")
        .select("*")
        .gte("scheduled_at", range.from)
        .lt("scheduled_at", range.to)
        .order("scheduled_at")
      if (clinicianId) query = query.eq("clinician_id", clinicianId)

      const { data, error } = await query
      if (error) throw error
      return data.map(toAppointment)
    },
  })
}

type LinkedAppointment = { id: string; scheduled_at: string; status: AppointmentStatus }

// One appointment plus the bookings it was rescheduled from / to
export function useAppointmentDetail(id: string) {
  return useQuery({
    queryKey: ["appointments", "detail", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("v_appointments").select("*").eq("id", id).single()
      if (error) throw error
      const appointment = toAppointment(data)

      let rescheduledFrom: LinkedAppointment | null = null
      if (appointment.rescheduledFromId) {
        const res = await supabase
          .from("appointments")
          .select("id, scheduled_at, status")
          .eq("id", appointment.rescheduledFromId)
          .maybeSingle()
        rescheduledFrom = res.data
      }

      const { data: rescheduledTo } = await supabase
        .from("appointments")
        .select("id, scheduled_at, status")
        .eq("rescheduled_from_id", id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()

      return { appointment, rescheduledFrom, rescheduledTo }
    },
  })
}

// A patient's appointment history (used for the "infusion 5 of 6" hints)
export function usePatientAppointments(patientId: string | undefined) {
  return useQuery({
    queryKey: ["appointments", "patient", patientId],
    enabled: !!patientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointments")
        .select("id, service, status, scheduled_at")
        .eq("patient_id", patientId!)
        .order("scheduled_at")
      if (error) throw error
      return data
    },
  })
}

// Every visit for one patient, newest first (patient profile timeline)
export function usePatientVisits(patientId: string | undefined) {
  return useQuery({
    queryKey: ["appointments", "visits", patientId],
    enabled: !!patientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("v_appointments")
        .select("*")
        .eq("patient_id", patientId!)
        .order("scheduled_at", { ascending: false })
      if (error) throw error
      return data.map(toAppointment)
    },
  })
}

// Bookings whose time has passed with no attendance recorded (dashboard alert)
export function useAwaitingConfirmation() {
  return useQuery({
    queryKey: ["appointments", "awaiting"],
    refetchInterval: 5 * 60_000, // new items appear as appointment times pass
    queryFn: async () => {
      const { data, error } = await supabase
        .from("v_appointments")
        .select("*")
        .eq("status", "booked")
        .lt("scheduled_at", new Date().toISOString())
        .order("scheduled_at")
      if (error) throw error
      return data.map(toAppointment)
    },
  })
}

// An appointment change can move a patient's progress, reminders and reports
function refreshAfterAppointmentChange(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["appointments"] }),
    queryClient.invalidateQueries({ queryKey: ["progress"] }),
  ])
}

export type NewAppointment = Pick<
  TablesInsert<"appointments">,
  "patient_id" | "service" | "clinician_id" | "scheduled_at" | "is_urgent" | "admin_note"
>

export function useBookAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (values: NewAppointment) => {
      const { error } = await supabase.from("appointments").insert(values)
      if (error) throw error
    },
    onSuccess: () => refreshAfterAppointmentChange(queryClient),
  })
}

// Completed / missed / cancelled, or back to booked to correct a mistake.
// The database refuses "completed"/"missed" before the appointment time.
export function useSetAppointmentStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: AppointmentStatus }) => {
      const { error } = await supabase.from("appointments").update({ status }).eq("id", id)
      if (error) throw error
    },
    onSuccess: () => refreshAfterAppointmentChange(queryClient),
  })
}

// Book a new slot linked to the original. A still-booked original is cancelled;
// a missed one stays "missed" so the missed-visit count stays correct.
export function useRescheduleAppointment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ original, scheduledAt, clinicianId }: {
      original: Appointment
      scheduledAt: string
      clinicianId: string
    }) => {
      const { error } = await supabase.from("appointments").insert({
        patient_id: original.patientId,
        service: original.service,
        clinician_id: clinicianId,
        scheduled_at: scheduledAt,
        is_urgent: original.isUrgent,
        admin_note: original.adminNote,
        rescheduled_from_id: original.id,
      })
      if (error) throw error

      if (original.status === "booked") {
        const { error: cancelError } = await supabase
          .from("appointments")
          .update({ status: "cancelled" })
          .eq("id", original.id)
        if (cancelError) throw cancelError
      }
    },
    onSuccess: () => refreshAfterAppointmentChange(queryClient),
  })
}
