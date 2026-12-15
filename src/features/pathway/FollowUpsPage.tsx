import { useState } from "react"
import { Link, useSearchParams } from "react-router"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAuth } from "@/features/auth/auth-context"
import { formatDate, formatDay } from "@/lib/dates"
import { describeError } from "@/lib/errors"
import { followUpOutcomeLabels } from "@/lib/labels"
import { useProgressList, type FollowUpStatus, type Progress } from "./api"
import { FollowUpDialog } from "./FollowUpDialog"

const tabs: { key: FollowUpStatus; label: string; empty: string }[] = [
  { key: "due", label: "Due", empty: "No follow-ups due." },
  { key: "scheduled", label: "Upcoming", empty: "No upcoming follow-ups." },
  { key: "done", label: "Done", empty: "No completed follow-ups yet." },
]

// The 3-month follow-up after the psychiatric evaluation, for every patient
export function FollowUpsPage() {
  const { canEdit } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = (tabs.find((t) => t.key === params.get("tab"))?.key ?? "due") as FollowUpStatus
  const { data: progress = [], isLoading, error } = useProgressList()
  const [recordFor, setRecordFor] = useState<Progress | null>(null)

  // Due/upcoming: active patients only. Done: everyone (history).
  const inTab = (p: Progress, key: FollowUpStatus) =>
    p.followUpStatus === key && (key === "done" || p.careStatus === "active")
  const rows = progress
    .filter((p) => inTab(p, tab))
    .sort((a, b) => (a.followUpDueOn ?? "").localeCompare(b.followUpDueOn ?? ""))

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Follow-ups</h1>
        <p className="text-sm text-muted-foreground">
          Three months after the completed psychiatric evaluation, reception contacts the patient and records the outcome.
        </p>
      </div>

      <div className="inline-flex rounded-lg border p-0.5" role="tablist" aria-label="Follow-up status">
        {tabs.map((t) => (
          <Button
            key={t.key}
            size="sm"
            role="tab"
            aria-selected={tab === t.key}
            variant={tab === t.key ? "secondary" : "ghost"}
            onClick={() => setParams(t.key === "due" ? {} : { tab: t.key }, { replace: true })}
          >
            {t.label}
            <Badge variant="outline" className="ml-1">{progress.filter((p) => inTab(p, t.key)).length}</Badge>
          </Button>
        ))}
      </div>

      {error && <p className="text-destructive">{describeError(error).message}</p>}

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patient</TableHead>
              <TableHead>MRN</TableHead>
              <TableHead>Evaluation</TableHead>
              <TableHead>Follow-up due</TableHead>
              <TableHead>Last contact</TableHead>
              {canEdit && <TableHead />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Loading…</TableCell></TableRow>
            )}
            {!isLoading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  {tabs.find((t) => t.key === tab)?.empty}
                </TableCell>
              </TableRow>
            )}
            {rows.map((p) => (
              <TableRow key={p.patientId}>
                <TableCell>
                  <Link to={`/patients/${p.patientId}`} className="font-medium underline-offset-4 hover:underline">
                    {p.fullName}
                  </Link>
                </TableCell>
                <TableCell className="font-mono">{p.mrn}</TableCell>
                <TableCell>{p.evaluationCompletedAt && formatDay(p.evaluationCompletedAt)}</TableCell>
                <TableCell>{p.followUpDueOn && formatDate(p.followUpDueOn)}</TableCell>
                <TableCell>
                  {p.lastFollowUpOn && p.lastFollowUpOutcome
                    ? `${formatDate(p.lastFollowUpOn)} · ${followUpOutcomeLabels[p.lastFollowUpOutcome]}`
                    : <span className="text-muted-foreground">—</span>}
                </TableCell>
                {canEdit && (
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => setRecordFor(p)}>Record</Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-muted-foreground">
        Only the first 3-month check-in is tracked. A repeat schedule after that is still for the clinic to decide.
      </p>

      {recordFor?.evaluationId && (
        <FollowUpDialog
          patientId={recordFor.patientId}
          evaluationId={recordFor.evaluationId}
          patientName={recordFor.fullName}
          mrn={recordFor.mrn}
          onClose={() => setRecordFor(null)}
        />
      )}
    </div>
  )
}
