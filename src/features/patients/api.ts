import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/lib/supabase"
import type { TablesInsert } from "@/lib/database.types"

export type PatientInput = Omit<
  TablesInsert<"patients">,
  "id" | "clinic_number" | "created_at" | "created_by" | "updated_at"
>

// Search by name, MRN, ID number or clinic number (newest first, max 100)
export function usePatients(search: string) {
  return useQuery({
    queryKey: ["patients", search],
    placeholderData: keepPreviousData, // keep the old list visible while the new search loads
    queryFn: async () => {
      let query = supabase
        .from("patients")
        .select("*")
        .order("clinic_number", { ascending: false })
        .limit(100)

      // Remove characters that have a special meaning in Supabase filters
      const term = search.replace(/[,()"\\:%*]/g, " ").trim()
      if (term) {
        const filters = [
          `full_name.ilike.%${term}%`,
          `mrn.ilike.%${term}%`,
          `national_id.ilike.%${term}%`,
        ]
        if (/^\d+$/.test(term)) filters.push(`clinic_number.eq.${term}`)
        query = query.or(filters.join(","))
      }

      const { data, error } = await query
      if (error) throw error
      return data
    },
  })
}

// One patient by id (patient profile)
export function usePatient(id: string | undefined) {
  return useQuery({
    queryKey: ["patients", "detail", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("patients").select("*").eq("id", id!).maybeSingle()
      if (error) throw error
      return data
    },
  })
}

// Early duplicate warning: is this MRN / ID number already used by another patient?
// Case-insensitive exact match, like the unique index in the database.
// The database still has the final say when saving.
export async function findPatientWith(
  field: "mrn" | "national_id",
  value: string,
  excludeId?: string,
) {
  const v = value.trim()
  if (!v) return null

  const exact = v.replace(/[\\%_]/g, (c) => `\\${c}`) // make ilike match literally, no wildcards
  let query = supabase.from("patients").select("clinic_number, full_name").ilike(field, exact).limit(1)
  if (excludeId) query = query.neq("id", excludeId)

  const { data } = await query.maybeSingle()
  return data
}

// Register (no id) or update (with id) a patient.
// clinic_number is never sent: the database assigns 1, 2, 3… itself.
export function useSavePatient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: PatientInput }) => {
      if (id) {
        const { error } = await supabase.from("patients").update(values).eq("id", id)
        if (error) throw error
      } else {
        const { error } = await supabase.from("patients").insert(values)
        if (error) throw error
      }
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["patients"] }),
        queryClient.invalidateQueries({ queryKey: ["progress"] }),   // name / status shown in reminders
        queryClient.invalidateQueries({ queryKey: ["appointments"] }), // name shown on the calendar
      ]),
  })
}
