import {
  Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { useStaff } from "@/features/team/api"
import { clinicalRoles, staffRoleLabels } from "@/lib/labels"

const ALL = "all"

// Active clinicians from the team directory, grouped by role.
// With allowAll, an "All clinicians" option is added (value null = all).
export function ClinicianSelect({ value, onChange, allowAll, invalid }: {
  value: string | null
  onChange: (id: string | null) => void
  allowAll?: boolean
  invalid?: boolean
}) {
  const { data: staff = [] } = useStaff()
  const clinicians = staff.filter((s) => s.active && clinicalRoles.includes(s.role))

  function labelFor(id: string | null) {
    if (id === ALL) return "All clinicians"
    const s = clinicians.find((c) => c.id === id)
    return s ? `${s.full_name} · ${staffRoleLabels[s.role]}` : "Choose a clinician"
  }

  return (
    <Select
      value={value ?? (allowAll ? ALL : null)}
      onValueChange={(v) => onChange(!v || v === ALL ? null : String(v))}
    >
      <SelectTrigger className="w-full" aria-invalid={invalid}>
        <SelectValue>{(v: string | null) => labelFor(v)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {allowAll && <SelectItem value={ALL}>All clinicians</SelectItem>}
        {clinicalRoles.map((role) => {
          const group = clinicians.filter((c) => c.role === role)
          if (group.length === 0) return null
          return (
            <SelectGroup key={role}>
              <SelectLabel>{staffRoleLabels[role]}</SelectLabel>
              {group.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>
              ))}
            </SelectGroup>
          )
        })}
      </SelectContent>
    </Select>
  )
}
