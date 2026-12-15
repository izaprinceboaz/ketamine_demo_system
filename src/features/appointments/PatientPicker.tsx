import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { usePatients } from "@/features/patients/api"
import type { Tables } from "@/lib/database.types"
import { careStatusLabels } from "@/lib/labels"
import { useDebouncedValue } from "@/lib/use-debounce"

type Patient = Tables<"patients">

// Search the register and pick one patient. Always shows the MRN next to the name,
// so patients with similar names can be told apart.
export function PatientPicker({ selected, onSelect, invalid, autoFocus, placeholder }: {
  selected: Patient | null
  onSelect: (patient: Patient | null) => void
  invalid?: boolean
  autoFocus?: boolean
  placeholder?: string
}) {
  const [search, setSearch] = useState("")
  const debounced = useDebouncedValue(search)
  const { data: results = [], isFetching } = usePatients(debounced)

  if (selected) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md border p-3">
        <div className="min-w-0">
          <p className="truncate font-medium">{selected.full_name}</p>
          <p className="text-xs text-muted-foreground">
            MRN {selected.mrn} · Clinic no. {selected.clinic_number}
          </p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => onSelect(null)}>
          Change
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <Input
        type="search"
        placeholder={placeholder ?? "Search name, MRN or clinic number"}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-invalid={invalid}
        autoFocus={autoFocus}
      />
      {debounced.trim() && (
        <ul className="max-h-64 divide-y overflow-y-auto rounded-md border" aria-busy={isFetching}>
          {results.length === 0 && (
            <li className="p-3 text-sm text-muted-foreground">
              No patients match.
            </li>
          )}
          {results.slice(0, 8).map((p) => (
            <li key={p.id}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                onClick={() => onSelect(p)}
              >
                <span className="font-medium">{p.full_name}</span>
                <span className="block text-xs text-muted-foreground">
                  MRN {p.mrn} · Clinic no. {p.clinic_number}
                  {p.care_status !== "active" && ` · ${careStatusLabels[p.care_status]}`}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
