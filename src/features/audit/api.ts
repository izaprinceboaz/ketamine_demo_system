import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { supabase } from "@/lib/supabase"
import { appRoleLabels } from "@/lib/labels"

export const AUDIT_PAGE_SIZE = 50

// The audit log, newest first. Only administrators and the Operations Manager can read it
// (enforced by the database).
export function useAuditLog({ table, patientId, page }: {
  table: string | null
  patientId: string | null
  page: number
}) {
  return useQuery({
    queryKey: ["audit", table, patientId, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let query = supabase
        .from("audit_log")
        .select("*", { count: "exact" })
        .order("changed_at", { ascending: false })
        .order("id", { ascending: false })
        .range(page * AUDIT_PAGE_SIZE, page * AUDIT_PAGE_SIZE + AUDIT_PAGE_SIZE - 1)

      if (table) query = query.eq("table_name", table)
      if (patientId) {
        // the patient record itself, or any appointment / follow-up that belongs to them
        query = query.or(
          `record_id.eq.${patientId},new_data->>patient_id.eq.${patientId},old_data->>patient_id.eq.${patientId}`,
        )
      }

      const { data, error, count } = await query
      if (error) throw error
      return { rows: data, total: count ?? 0 }
    },
  })
}

// patient id → "Name (MRN …)" for the patients mentioned on the current page
export function usePatientNames(ids: string[]) {
  const unique = [...new Set(ids)].sort()
  return useQuery({
    queryKey: ["patients", "names", unique],
    enabled: unique.length > 0,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await supabase.from("patients").select("id, full_name, mrn").in("id", unique)
      if (error) throw error
      return new Map(data.map((p) => [p.id, `${p.full_name} (MRN ${p.mrn})`]))
    },
  })
}

// user id → display name (their team-directory name, or their role)
export function useUserNames() {
  return useQuery({
    queryKey: ["user-names"],
    queryFn: async () => {
      const { data, error } = await supabase.from("user_profiles").select("user_id, app_role, staff(full_name)")
      if (error) throw error
      return new Map(data.map((u) => [u.user_id, u.staff?.full_name ?? appRoleLabels[u.app_role]]))
    },
  })
}
