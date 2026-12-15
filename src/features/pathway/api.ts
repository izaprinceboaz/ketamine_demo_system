import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/lib/supabase"
import type { Enums, Tables, TablesInsert } from "@/lib/database.types"
import { fetchAll } from "@/lib/fetch-all"

export type EvaluationStatus = "not_due" | "to_arrange" | "booked" | "completed"
export type FollowUpStatus = "scheduled" | "due" | "done"
export type FollowUpOutcome = Enums<"follow_up_outcome">

// One patient's treatment progress (from the v_patient_progress view).
// All counts come from COMPLETED visits only.
export type Progress = {
  patientId: string
  clinicNumber: number
  fullName: string
  mrn: string
  careStatus: Enums<"care_status">
  initialInfusions: number      // 0–6
  boosters: number
  integrations: number          // 0–3
  sixthInfusionAt: string | null
  thirdIntegrationAt: string | null
  nextInfusionAt: string | null // next booked infusion in the future
  unconfirmedPastInfusions: number
  evaluationId: string | null   // the completed evaluation after the course
  evaluationCompletedAt: string | null
  evaluationBookedAt: string | null
  evaluationStatus: EvaluationStatus
  evaluationTargetDate: string | null
  followUpDueOn: string | null
  followUpStatus: FollowUpStatus | null
  lastFollowUpOn: string | null
  lastFollowUpOutcome: FollowUpOutcome | null
}

function toProgress(r: Tables<"v_patient_progress">): Progress {
  return {
    patientId: r.patient_id!,
    clinicNumber: r.clinic_number ?? 0,
    fullName: r.full_name ?? "",
    mrn: r.mrn ?? "",
    careStatus: r.care_status ?? "active",
    initialInfusions: r.initial_infusions_completed ?? 0,
    boosters: r.boosters_completed ?? 0,
    integrations: r.integrations_completed ?? 0,
    sixthInfusionAt: r.sixth_infusion_at,
    thirdIntegrationAt: r.third_integration_at,
    nextInfusionAt: r.next_infusion_at,
    unconfirmedPastInfusions: r.unconfirmed_past_infusions ?? 0,
    evaluationId: r.evaluation_id,
    evaluationCompletedAt: r.evaluation_completed_at,
    evaluationBookedAt: r.evaluation_booked_at,
    evaluationStatus: (r.evaluation_status ?? "not_due") as EvaluationStatus,
    evaluationTargetDate: r.evaluation_target_date,
    followUpDueOn: r.follow_up_due_on,
    followUpStatus: r.follow_up_status as FollowUpStatus | null,
    lastFollowUpOn: r.last_follow_up_on,
    lastFollowUpOutcome: r.last_follow_up_outcome,
  }
}

// Progress for every patient (dashboard reminders, follow-ups page)
export function useProgressList() {
  return useQuery({
    queryKey: ["progress", "all"],
    queryFn: async () => {
      const rows = await fetchAll((from, to) =>
        supabase.from("v_patient_progress").select("*").order("clinic_number").range(from, to),
      )
      return rows.map(toProgress)
    },
  })
}

export function usePatientProgress(patientId: string | undefined) {
  return useQuery({
    queryKey: ["progress", patientId],
    enabled: !!patientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("v_patient_progress")
        .select("*")
        .eq("patient_id", patientId!)
        .single()
      if (error) throw error
      return toProgress(data)
    },
  })
}

export function useFollowUpHistory(patientId: string | undefined) {
  return useQuery({
    queryKey: ["follow-ups", patientId],
    enabled: !!patientId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("follow_ups")
        .select("*")
        .eq("patient_id", patientId!)
        .order("contacted_on", { ascending: false })
        .order("created_at", { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export type NewFollowUp = Pick<
  TablesInsert<"follow_ups">,
  "patient_id" | "evaluation_id" | "contacted_on" | "outcome" | "note"
>

export function useRecordFollowUp() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (values: NewFollowUp) => {
      const { error } = await supabase.from("follow_ups").insert(values)
      if (error) throw error
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["progress"] }),
        queryClient.invalidateQueries({ queryKey: ["follow-ups"] }),
      ]),
  })
}
