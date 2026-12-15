import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { supabase } from "@/lib/supabase"
import { startOfDay } from "@/lib/dates"
import { fetchAll } from "@/lib/fetch-all"

// Everything scheduled in [from, to), plus how many bookings were MADE in that period.
// Lives under the "appointments" key so any appointment change refreshes reports too.
export function useReportData(from: string, to: string) {
  return useQuery({
    queryKey: ["appointments", "report", from, to],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const rows = await fetchAll((a, b) =>
        supabase
          .from("v_appointments")
          .select("patient_id, service, status, clinician_id, clinician_name, is_booster, scheduled_at")
          .gte("scheduled_at", startOfDay(from))
          .lt("scheduled_at", startOfDay(to))
          .order("scheduled_at")
          .order("id")
          .range(a, b),
      )

      const { count, error } = await supabase
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .gte("created_at", startOfDay(from))
        .lt("created_at", startOfDay(to))
      if (error) throw error

      return { rows, bookingsMade: count ?? 0 }
    },
  })
}
