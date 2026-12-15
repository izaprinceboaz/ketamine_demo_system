import { useState } from "react"
import { toast } from "sonner"
import { Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { FormField } from "@/components/form-field"
import { useAuth } from "@/features/auth/auth-context"
import { formatDate, formatDateTime, todayInClinic, toTimestamp } from "@/lib/dates"
import { describeError } from "@/lib/errors"
import { appointmentStatusLabels, serviceLabels } from "@/lib/labels"
import {
  useAppointmentDetail, useRescheduleAppointment, useSetAppointmentStatus,
  type Appointment, type AppointmentStatus,
} from "./api"
import { canRecordAttendance, sessionLabel } from "./appointment-rules"
import { ClinicianSelect } from "./ClinicianSelect"
import { StatusBadge } from "./StatusBadge"

// Opens when an appointment is clicked: details, attendance, reschedule, cancel
export function AppointmentDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { data, isLoading, error } = useAppointmentDetail(id)

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {isLoading && <DialogTitle>Loading…</DialogTitle>}
        {error && (
          <>
            <DialogTitle>Could not load appointment</DialogTitle>
            <p className="text-destructive">{describeError(error).message}</p>
          </>
        )}
        {data && (
          <AppointmentDetails
            appointment={data.appointment}
            rescheduledFrom={data.rescheduledFrom}
            rescheduledTo={data.rescheduledTo}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

type Linked = { scheduled_at: string; status: AppointmentStatus } | null

function AppointmentDetails({ appointment: a, rescheduledFrom, rescheduledTo, onClose }: {
  appointment: Appointment
  rescheduledFrom: Linked
  rescheduledTo: Linked
  onClose: () => void
}) {
  const { canEdit } = useAuth()
  const setStatus = useSetAppointmentStatus()
  const reschedule = useRescheduleAppointment()

  const [mode, setMode] = useState<"view" | "reschedule" | "confirm-cancel">("view")
  const [newDate, setNewDate] = useState("")
  const [newTime, setNewTime] = useState("09:00")
  const [newClinician, setNewClinician] = useState<string | null>(a.clinicianId)

  const busy = setStatus.isPending || reschedule.isPending
  const attendanceOpen = canRecordAttendance(a.scheduledAt)
  const session = sessionLabel(a)

  async function changeStatus(status: AppointmentStatus, message: string) {
    try {
      await setStatus.mutateAsync({ id: a.id, status })
      toast.success(message)
      setMode("view")
    } catch (err) {
      toast.error(describeError(err).message)
    }
  }

  function startReschedule() {
    setNewDate(todayInClinic())
    setNewClinician(a.clinicianId)
    setMode("reschedule")
  }

  async function saveReschedule() {
    if (!newDate || !newTime || !newClinician) return
    try {
      await reschedule.mutateAsync({
        original: a,
        scheduledAt: toTimestamp(newDate, newTime),
        clinicianId: newClinician,
      })
      toast.success(`Rescheduled to ${formatDate(newDate)} at ${newTime}`)
      onClose()
    } catch (err) {
      toast.error(describeError(err).message)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex flex-wrap items-center gap-2">
          {serviceLabels[a.service]}
          {session && <span className="font-normal text-muted-foreground">· {session}</span>}
        </DialogTitle>
        <DialogDescription>{formatDateTime(a.scheduledAt)} (Kigali time)</DialogDescription>
      </DialogHeader>

      <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Patient</dt>
        <dd>
          <span className="font-medium">{a.patientName}</span>
          <span className="block text-xs text-muted-foreground">
            MRN {a.mrn} · Clinic no. {a.clinicNumber}
          </span>
        </dd>
        <dt className="text-muted-foreground">Clinician</dt>
        <dd>{a.clinicianName}</dd>
        <dt className="text-muted-foreground">Status</dt>
        <dd><StatusBadge status={a.status} awaiting={a.awaitingConfirmation} /></dd>
        {a.isUrgent && (
          <>
            <dt className="text-muted-foreground">Priority</dt>
            <dd className="inline-flex items-center gap-1 font-medium text-destructive">
              <Zap className="size-4" /> Urgent
            </dd>
          </>
        )}
        {a.adminNote && (
          <>
            <dt className="text-muted-foreground">Note</dt>
            <dd>{a.adminNote}</dd>
          </>
        )}
      </dl>

      <ul className="space-y-1 border-t pt-3 text-xs text-muted-foreground">
        <li>Booked {formatDateTime(a.createdAt)}</li>
        {a.statusRecordedAt && (
          <li>Marked {appointmentStatusLabels[a.status].toLowerCase()} {formatDateTime(a.statusRecordedAt)}</li>
        )}
        {rescheduledFrom && (
          <li>
            Rescheduled from {formatDateTime(rescheduledFrom.scheduled_at)} (
            {appointmentStatusLabels[rescheduledFrom.status].toLowerCase()})
          </li>
        )}
        {rescheduledTo && <li>Rescheduled to {formatDateTime(rescheduledTo.scheduled_at)}</li>}
      </ul>

      {canEdit && mode === "reschedule" && (
        <div className="space-y-3 rounded-md border p-3">
          <p className="text-sm font-medium">New date and time</p>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="new-date" label="Date">
              <Input id="new-date" type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
            </FormField>
            <FormField id="new-time" label="Time">
              <Input id="new-time" type="time" step={900} value={newTime}
                onChange={(e) => setNewTime(e.target.value)} />
            </FormField>
          </div>
          <FormField label="Clinician">
            <ClinicianSelect value={newClinician} onChange={setNewClinician} />
          </FormField>
          {a.status === "booked" && (
            <p className="text-xs text-muted-foreground">The current booking will be marked cancelled.</p>
          )}
        </div>
      )}

      {canEdit && mode === "confirm-cancel" && (
        <p className="rounded-md bg-muted p-3 text-sm">
          Cancel this booking? Use this when the patient or clinic cancels in advance. If the patient simply
          didn't come, record it as missed instead.
        </p>
      )}

      {canEdit && a.status === "booked" && mode === "view" && !attendanceOpen && (
        <p className="text-xs text-muted-foreground">
          Attendance can be recorded from 15 minutes before the appointment time.
        </p>
      )}

      {canEdit && (
        <DialogFooter className="flex-wrap">
          {mode === "reschedule" && (
            <>
              <Button variant="outline" onClick={() => setMode("view")} disabled={busy}>Back</Button>
              <Button onClick={() => void saveReschedule()} disabled={busy || !newDate || !newTime || !newClinician}>
                {reschedule.isPending ? "Saving…" : "Save new time"}
              </Button>
            </>
          )}

          {mode === "confirm-cancel" && (
            <>
              <Button variant="outline" onClick={() => setMode("view")} disabled={busy}>Keep booking</Button>
              <Button variant="destructive" disabled={busy}
                onClick={() => void changeStatus("cancelled", "Booking cancelled")}>
                Cancel booking
              </Button>
            </>
          )}

          {mode === "view" && a.status === "booked" && (
            <>
              <Button variant="ghost" onClick={() => setMode("confirm-cancel")} disabled={busy}>
                Cancel booking
              </Button>
              <Button variant="outline" onClick={startReschedule} disabled={busy}>Reschedule</Button>
              {attendanceOpen && (
                <>
                  <Button variant="outline" disabled={busy}
                    onClick={() => void changeStatus("missed", "Recorded as missed")}>
                    Missed
                  </Button>
                  <Button disabled={busy}
                    onClick={() => void changeStatus("completed", "Visit recorded as completed")}>
                    Completed
                  </Button>
                </>
              )}
            </>
          )}

          {mode === "view" && a.status !== "booked" && (
            <>
              <Button variant="ghost" disabled={busy}
                onClick={() => void changeStatus("booked", "Status set back to booked")}>
                Undo: set back to booked
              </Button>
              {a.status === "missed" && !rescheduledTo && (
                <Button onClick={startReschedule} disabled={busy}>Rebook</Button>
              )}
            </>
          )}
        </DialogFooter>
      )}
    </>
  )
}
