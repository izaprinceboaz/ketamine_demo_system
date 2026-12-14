import type { PostgrestError } from "@supabase/supabase-js"

const uniqueConstraints: Record<string, { field: string; message: string }> = {
  patients_mrn_key: { field: "mrn", message: "A patient with this MRN already exists." },
  patients_national_id_key: { field: "national_id", message: "A patient with this ID number already exists." },
}

export function describeError(error: unknown): { field?: string; message: string } {
  const e = error as Partial<PostgrestError> | null

  if (e?.code === "23505") {               // unique_violation
    const match = Object.entries(uniqueConstraints).find(([name]) => e.message?.includes(name))
    return match ? match[1] : { message: "This record already exists." }
  }
  if (e?.code === "42501") {               // blocked by RLS
    return { message: "You don't have permission to do this." }
  }
  return { message: e?.message ?? "Something went wrong. Please try again." }
}