import { useState, type ReactNode } from "react"
import { Link, useParams } from "react-router"
import { ArrowLeft, Check, Plus } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { usePatientVisits, type Appointment, type Service } from "@/features/appointments/api"
import {
  INITIAL_INFUSIONS, INITIAL_INTEGRATIONS, sessionLabel,
} from "@/features/appointments/appointment-rules"
import { AppointmentDialog } from "@/features/appointments/AppointmentDialog"
import { BookingSheet } from "@/features/appointments/BookingSheet"
import { StatusBadge } from "@/features/appointments/StatusBadge"
import { useAuth } from "@/features/auth/auth-context"
import { useFollowUpHistory, usePatientProgress, type Progress } from "@/features/pathway/api"
import { FollowUpDialog } from "@/features/pathway/FollowUpDialog"
import {
  formatDate, formatDateTime, formatDay, formatShortDate, todayInClinic,
} from "@/lib/dates"
import { describeError } from "@/lib/errors"
import { careStatusLabels, followUpOutcomeLabels, genderLabels, genders, serviceLabels } from "@/lib/labels"
import { cn } from "@/lib/utils"
import { usePatient } from "./api"
import { PatientFormDialog } from "./PatientFormDialog"

export function PatientProfilePage() {
  const { patientId } = useParams()
  const { canEdit } = useAuth()
  const { data: patient, isLoading, error } = usePatient(patientId)
  const { data: progress } = usePatientProgress(patientId)
  const { data: visits = [] } = usePatientVisits(patientId)
  const { data: followUps = [] } = useFollowUpHistory(patientId)

  const [editing, setEditing] = useState(false)
  const [booking, setBooking] = useState(false)
  const [recordingFollowUp, setRecordingFollowUp] = useState(false)
  const [openAppointment, setOpenAppointment] = useState<string | null>(null)

  if (isLoading) return <p className="text-muted-foreground">Loading…</p>
  if (error || !patient) {
    return (
      <div className="space-y-3">
        <p>{error ? describeError(error).message : "Patient not found."}</p>
        <Link to="/patients" className="text-sm underline">Back to patients</Link>
      </div>
    )
  }

  const gender = (genders as readonly string[]).includes(patient.gender)
    ? genderLabels[patient.gender as (typeof genders)[number]]
    : patient.gender

  return (
    <div className="space-y-6">
      <Link to="/patients" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Patients
      </Link>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{patient.full_name}</h1>
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">MRN {patient.mrn}</span> · Clinic no.{" "}
            {patient.clinic_number} · {gender} · born {formatDate(patient.date_of_birth)}
          </p>
          <p className="text-sm text-muted-foreground">
            {patient.phone ?? "No phone"}{patient.national_id && ` · ID ${patient.national_id}`}
            {patient.referral_source && ` · Referred by ${patient.referral_source}`}
          </p>
          <Badge className="mt-2" variant={patient.care_status === "active" ? "secondary" : "outline"}>
            {careStatusLabels[patient.care_status]}
          </Badge>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEditing(true)}>Edit details</Button>
            <Button onClick={() => setBooking(true)}><Plus /> Book appointment</Button>
          </div>
        )}
      </div>

      <ProgressCard
        visits={visits}
        progress={progress}
        canRecordFollowUp={canEdit}
        onRecordFollowUp={() => setRecordingFollowUp(true)}
      />

      {/* Visit timeline */}
      <Card>
        <CardHeader><CardTitle>Visits</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          {visits.length === 0 ? (
            <p className="text-sm text-muted-foreground">No appointments yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Clinician</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visits.map((v) => {
                  const session = sessionLabel(v)
                  return (
                    <TableRow key={v.id} className="cursor-pointer" onClick={() => setOpenAppointment(v.id)}>
                      <TableCell className="whitespace-nowrap">{formatDateTime(v.scheduledAt)}</TableCell>
                      <TableCell>
                        {serviceLabels[v.service]}
                        {session && <span className="text-muted-foreground"> · {session}</span>}
                      </TableCell>
                      <TableCell>{v.clinicianName}</TableCell>
                      <TableCell><StatusBadge status={v.status} awaiting={v.awaitingConfirmation} /></TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Follow-up history */}
      <Card>
        <CardHeader><CardTitle>Follow-up contacts</CardTitle></CardHeader>
        <CardContent>
          {followUps.length === 0 ? (
            <p className="text-sm text-muted-foreground">No follow-up contacts recorded.</p>
          ) : (
            <ul className="divide-y text-sm">
              {followUps.map((f) => (
                <li key={f.id} className="py-2">
                  <span className="font-medium">{formatDate(f.contacted_on)}</span> · {followUpOutcomeLabels[f.outcome]}
                  {f.note && <span className="block text-muted-foreground">{f.note}</span>}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {editing && <PatientFormDialog patient={patient} onClose={() => setEditing(false)} />}
      {booking && (
        <BookingSheet defaultDate={todayInClinic()} initialPatient={patient} onClose={() => setBooking(false)} />
      )}
      {recordingFollowUp && progress?.evaluationId && (
        <FollowUpDialog
          patientId={patient.id}
          evaluationId={progress.evaluationId}
          patientName={patient.full_name}
          mrn={patient.mrn}
          onClose={() => setRecordingFollowUp(false)}
        />
      )}
      {openAppointment && <AppointmentDialog id={openAppointment} onClose={() => setOpenAppointment(null)} />}
    </div>
  )
}

// Treatment progress tracker: preparation, 6 infusions, 3 integrations, boosters,
// evaluation and the 3-month follow-up. Counts use COMPLETED visits only.
function ProgressCard({ visits, progress, canRecordFollowUp, onRecordFollowUp }: {
  visits: Appointment[]
  progress: Progress | undefined
  canRecordFollowUp: boolean
  onRecordFollowUp: () => void
}) {
  const completed = visits.filter((v) => v.status === "completed")
  const sessionDates = (service: Service, max: number) => {
    const map = new Map<number, string>()
    for (const v of completed) {
      if (v.service === service && v.sessionNumber && v.sessionNumber <= max) map.set(v.sessionNumber, v.scheduledAt)
    }
    return map
  }
  const nextBooked = (service: Service) =>
    visits
      .filter((v) => v.service === service && v.status === "booked")
      .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0]

  const preparation = completed.find((v) => v.service === "ketamine_preparation")
  const preparationBooked = nextBooked("ketamine_preparation")
  const boosters = completed
    .filter((v) => v.isBooster)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))

  return (
    <Card>
      <CardHeader><CardTitle>Treatment progress</CardTitle></CardHeader>
      <CardContent className="space-y-6">
        <Row label="Preparation">
          {preparation ? (
            <span className="inline-flex items-center gap-1"><Check className="size-4 text-emerald-600" /> Completed {formatDay(preparation.scheduledAt)}</span>
          ) : preparationBooked ? (
            `Booked for ${formatDateTime(preparationBooked.scheduledAt)}`
          ) : (
            <span className="text-muted-foreground">Not yet</span>
          )}
        </Row>

        <Steps label="Infusions" total={INITIAL_INFUSIONS}
          dates={sessionDates("ketamine_infusion", INITIAL_INFUSIONS)} next={nextBooked("ketamine_infusion")} />
        <Steps label="Integration sessions" total={INITIAL_INTEGRATIONS}
          dates={sessionDates("integration", INITIAL_INTEGRATIONS)} next={nextBooked("integration")} />

        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <Row label="Psychiatric evaluation">
            {progress?.evaluationStatus === "completed" && progress.evaluationCompletedAt
              ? `Completed ${formatDay(progress.evaluationCompletedAt)}`
              : progress?.evaluationStatus === "booked" && progress.evaluationBookedAt
                ? `Booked for ${formatDateTime(progress.evaluationBookedAt)}`
                : progress?.evaluationStatus === "to_arrange"
                  ? `To arrange${progress.evaluationTargetDate ? ` · target ${formatDate(progress.evaluationTargetDate)}` : ""}`
                  : <span className="text-muted-foreground">After the 6th infusion</span>}
          </Row>
          <Row label="3-month follow-up">
            {progress?.followUpDueOn ? (
              <span>
                {progress.followUpStatus === "done" ? "Done" : progress.followUpStatus === "due" ? "Due" : "Scheduled"}
                {" · "}{formatDate(progress.followUpDueOn)}
                {progress.lastFollowUpOutcome && (
                  <span className="block text-muted-foreground">
                    Last: {followUpOutcomeLabels[progress.lastFollowUpOutcome]}
                  </span>
                )}
                {canRecordFollowUp && progress.evaluationId && (
                  <Button size="sm" variant="outline" className="mt-2" onClick={onRecordFollowUp}>
                    Record follow-up
                  </Button>
                )}
              </span>
            ) : (
              <span className="text-muted-foreground">3 months after the evaluation</span>
            )}
          </Row>
          <Row label="Boosters">
            {boosters.length === 0
              ? <span className="text-muted-foreground">None</span>
              : `${boosters.length} (${boosters.map((b) => formatShortDate(b.scheduledAt)).join(", ")})`}
          </Row>
        </dl>
      </CardContent>
    </Card>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  )
}

function Steps({ label, total, dates, next }: {
  label: string
  total: number
  dates: Map<number, string>
  next?: Appointment
}) {
  const done = dates.size
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-muted-foreground">{done} of {total} completed</span>
      </div>
      <ol className="mt-2 grid gap-2" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
        {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
          const date = dates.get(n)
          const isNext = !date && n === done + 1 && !!next
          return (
            <li key={n} className="flex flex-col items-center gap-1 text-center">
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-full border text-xs font-medium",
                  date && "border-primary bg-primary text-primary-foreground",
                  isNext && "border-dashed border-primary text-primary",
                  !date && !isNext && "text-muted-foreground",
                )}
                aria-label={`${label} ${n}: ${date ? `completed ${formatShortDate(date)}` : isNext ? "booked" : "not done"}`}
              >
                {date ? <Check className="size-4" /> : n}
              </span>
              <span className="text-[11px] leading-tight text-muted-foreground">
                {date ? formatShortDate(date) : isNext && next ? `Booked ${formatShortDate(next.scheduledAt)}` : "—"}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
