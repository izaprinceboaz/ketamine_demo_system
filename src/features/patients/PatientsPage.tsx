import { useState } from "react"
import { Link, useNavigate } from "react-router"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAuth } from "@/features/auth/auth-context"
import type { Tables } from "@/lib/database.types"
import { describeError } from "@/lib/errors"
import { careStatusLabels, genderLabels, genders } from "@/lib/labels"
import { useDebouncedValue } from "@/lib/use-debounce"
import { usePatients } from "./api"
import { PatientFormDialog } from "./PatientFormDialog"

function ageFrom(dob: string) {
  const birth = new Date(dob)
  const now = new Date()
  let age = now.getFullYear() - birth.getFullYear()
  const m = now.getMonth() - birth.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--
  return age
}

function genderLabel(value: string) {
  return (genders as readonly string[]).includes(value)
    ? genderLabels[value as (typeof genders)[number]]
    : value
}

export function PatientsPage() {
  const { canEdit } = useAuth()
  const navigate = useNavigate()
  const [search, setSearch] = useState("")
  const debouncedSearch = useDebouncedValue(search)
  const { data: patients = [], isLoading, isFetching, error } = usePatients(debouncedSearch)
  // null = dialog closed; {} = registering; { patient } = editing
  const [dialog, setDialog] = useState<{ patient?: Tables<"patients"> } | null>(null)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Patients</h1>
        {canEdit && <Button onClick={() => setDialog({})}>Register patient</Button>}
      </div>

      <Input
        type="search"
        placeholder="Search by name, MRN, ID number or clinic number"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-md"
      />

      {error && <p className="text-destructive">{describeError(error).message}</p>}

      <div className={`rounded-md border ${isFetching ? "opacity-70" : ""}`}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">No.</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>MRN</TableHead>
              <TableHead>Gender</TableHead>
              <TableHead>Age</TableHead>
              <TableHead>Nationality</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground">Loading…</TableCell>
              </TableRow>
            )}

            {!isLoading && patients.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  {debouncedSearch ? `No patients match "${debouncedSearch}".` : "No patients registered yet."}
                  {canEdit && (
                    <div className="mt-3">
                      <Button variant="outline" size="sm" onClick={() => setDialog({})}>
                        Register new patient
                      </Button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            )}

            {patients.map((p) => (
              <TableRow
                key={p.id}
                className="cursor-pointer"
                onClick={() => navigate(`/patients/${p.id}`)}
              >
                <TableCell>{p.clinic_number}</TableCell>
                <TableCell className="font-medium">
                  {/* A real link too, so it works with the keyboard and "open in new tab" */}
                  <Link to={`/patients/${p.id}`} onClick={(e) => e.stopPropagation()}
                    className="underline-offset-4 hover:underline">
                    {p.full_name}
                  </Link>
                </TableCell>
                <TableCell className="font-mono">{p.mrn}</TableCell>
                <TableCell>{genderLabel(p.gender)}</TableCell>
                <TableCell>{ageFrom(p.date_of_birth)}</TableCell>
                <TableCell>{p.nationality}</TableCell>
                <TableCell>
                  <Badge variant={p.care_status === "active" ? "secondary" : "outline"}>
                    {careStatusLabels[p.care_status]}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {dialog && <PatientFormDialog patient={dialog.patient} onClose={() => setDialog(null)} />}
    </div>
  )
}
