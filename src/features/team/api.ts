import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/lib/supabase"
import type { TablesInsert } from "@/lib/database.types"

export type StaffInput = Pick<
  TablesInsert<"staff">,
  "full_name" | "role" | "holds_admin_role" | "is_center_head" | "active"
>

// Load all staff, A → Z
export function useStaff() {
  return useQuery({
    queryKey: ["staff"],
    queryFn: async () => {
      const { data, error } = await supabase.from("staff").select("*").order("full_name")
      if (error) throw error
      return data
    },
  })
}

// Add (no id) or update (with id) a staff member
export function useSaveStaff() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: StaffInput }) => {
      if (id) {
        const { error } = await supabase.from("staff").update(values).eq("id", id)
        if (error) throw error
      } else {
        const { error } = await supabase.from("staff").insert(values)
        if (error) throw error
      }
    },
    // Tell every list showing staff to reload
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["staff"] }),
  })
}
