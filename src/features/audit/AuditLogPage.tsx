import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { FormField } from "@/components/form-field"
import { PatientPicker } from "@/features/appointments/PatientPicker"
import { useStaff } from "@/features/team/api"
import type { Tables } from "@/lib/database.types"
import { formatDateTime } from "@/lib/dates"
import { describeError } from "@/lib/errors"
import { AUDIT_PAGE_SIZE, useAuditLog, usePatientNames, useUserNames } from "./api"
import {
  asData, auditActions, auditTables, changedFields, fieldLabel, formatValue, recordSummary,
} from "./describe"

const ALL = "all"

// Who changed which record, and when. Management only (route + database rules).
export function AuditLogPage() {
  const [table, setTable] = useState<string | null>(null)
  const [patient, setPatient] = useState<Tables<"patients"> | null>(null)
  const [page, setPage] = useState(0)

  const { data, isLoading, isFetching, error } = useAuditLog({ table, patientId: patient?.id ?? null, page })
  const rows = data?.rows ?? []
  const total = data?.total ?? 0

  // Build one id → name lookup: users, staff and the patients on this page
  const { data: userNames } = useUserNames()
  const { data: staff = [] } = useStaff()
  const patientIds = rows.flatMap((r) => {
    const d = asData(r.new_data) ?? asData(r.old_data)
    return [r.table_name === "patients" ? r.record_id : String(d?.patient_id ?? "")].filter(Boolean)
  })
  const { data: patientNames } = usePatientNames(patientIds)
  const names = new Map<string, string>([
    ...staff.map((s) => [s.id, s.full_name] as [string, string]),
    ...(patientNames ?? []),
  ])

  const lastPage = Math.max(0, Math.ceil(total / AUDIT_PAGE_SIZE) - 1)

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Audit log</h1>
        <p className="text-sm text-muted-foreground">Every change to patients, appointments, follow-ups and the team directory.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-[14rem_minmax(0,24rem)]">
        <FormField label="Record type">
          <Select
            value={table ?? ALL}
            onValueChange={(v) => { setTable(!v || v === ALL ? null : String(v)); setPage(0) }}
          >
            <SelectTrigger className="w-full">
              <SelectValue>{(v: string | null) => (v && v !== ALL ? auditTables[v] : "All records")}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All records</SelectItem>
              {Object.entries(auditTables).map(([key, label]) => (
                <SelectItem key={key} value={key}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField label="Patient">
          <PatientPicker
            selected={patient}
            onSelect={(p) => { setPatient(p); setPage(0) }}
            placeholder="Filter by patient (name or MRN)"
          />
        </FormField>
      </div>

      {error && <p className="text-destructive">{describeError(error).message}</p>}

      <div className={`overflow-x-auto rounded-md border ${isFetching ? "opacity-70" : ""}`}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-44">When</TableHead>
              <TableHead className="w-40">Who</TableHead>
              <TableHead className="w-48">What</TableHead>
              <TableHead>Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Loading…</TableCell></TableRow>
            )}
            {!isLoading && rows.length === 0 && (
              <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">No changes found.</TableCell></TableRow>
            )}
            {rows.map((r) => {
              const oldData = asData(r.old_data)
              const newData = asData(r.new_data)
              const changes = r.action === "UPDATE" ? changedFields(oldData, newData) : []
              return (
                <TableRow key={r.id} className="align-top">
                  <TableCell className="whitespace-nowrap">{formatDateTime(r.changed_at)}</TableCell>
                  <TableCell>
                    {r.changed_by
                      ? userNames?.get(r.changed_by) ?? `User #${r.changed_by.slice(0, 8)}`
                      : <span className="text-muted-foreground">System / admin</span>}
                  </TableCell>
                  <TableCell>
                    <Badge variant={r.action === "DELETE" ? "destructive" : r.action === "INSERT" ? "secondary" : "outline"}>
                      {auditActions[r.action] ?? r.action}
                    </Badge>{" "}
                    {auditTables[r.table_name] ?? r.table_name}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <p>{recordSummary(r.table_name, newData ?? oldData, names)}</p>
                    {changes.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                        {changes.map((c) => (
                          <li key={c.field}>
                            <span className="font-medium text-foreground">{fieldLabel(c.field)}:</span>{" "}
                            {formatValue(c.field, c.from, names)} → {formatValue(c.field, c.to, names)}
                          </li>
                        ))}
                      </ul>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">
          {total === 0 ? "0 changes" : `${page * AUDIT_PAGE_SIZE + 1}–${Math.min(total, (page + 1) * AUDIT_PAGE_SIZE)} of ${total} changes`}
        </span>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Newer</Button>
          <Button variant="outline" size="sm" disabled={page >= lastPage} onClick={() => setPage((p) => p + 1)}>Older</Button>
        </div>
      </div>
    </div>
  )
}
