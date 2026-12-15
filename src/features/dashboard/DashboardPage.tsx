import { useState, type ReactNode } from "react"
import { Link } from "react-router"
import { CircleAlert, CircleCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAppointments, useAwaitingConfirmation } from "@/features/appointments/api"
import { sessionLabel } from "@/features/appointments/appointment-rules"
import { AppointmentDialog } from "@/features/appointments/AppointmentDialog"
import { StatusBadge } from "@/features/appointments/StatusBadge"
import { useAuth } from "@/features/auth/auth-context"
import { useProgressList, type Progress } from "@/features/pathway/api"
import { FollowUpDialog } from "@/features/pathway/FollowUpDialog"
import { courseReminders, evaluationReminders, followUpReminders } from "@/features/pathway/reminders"
import {
  addDays, clinicTime, formatDate, formatDateTime, formatDay, startOfDay, todayInClinic,
} from "@/lib/dates"
import { describeError } from "@/lib/errors"
import { followUpOutcomeLabels, serviceLabels } from "@/lib/labels"

export function DashboardPage() {
  const { canEdit } = useAuth()
  const today = todayInClinic()
  const { data: progress = [], isLoading, error } = useProgressList()
  const { data: awaiting = [] } = useAwaitingConfirmation()
  const { data: todays = [] } = useAppointments({
    from: startOfDay(today),
    to: startOfDay(addDays(today, 1)),
  })

  const [openAppointment, setOpenAppointment] = useState<string | null>(null)
  const [followUpFor, setFollowUpFor] = useState<Progress | null>(null)

  const course = courseReminders(progress)
  const evaluations = evaluationReminders(progress)
  const followUps = followUpReminders(progress)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">{formatDate(today, { weekday: true })}</p>
      </div>

      {/* 1. Alert at the top: appointments whose time passed with no entry */}
      {awaiting.length > 0 ? (
        <section
          aria-labelledby="awaiting-title"
          className="rounded-lg border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-500/10"
        >
          <h2 id="awaiting-title" className="flex items-center gap-2 font-semibold text-amber-900 dark:text-amber-100">
            <CircleAlert className="size-5" />
            {awaiting.length} appointment{awaiting.length === 1 ? "" : "s"} awaiting attendance confirmation
          </h2>
          <p className="mt-1 text-sm text-amber-900/80 dark:text-amber-100/80">
            The time has passed with nothing recorded. Check whether the patient attended. A missing entry
            alone doesn't mean the visit was missed.
          </p>
          <ul className="mt-3 divide-y divide-amber-200 rounded-md bg-background dark:divide-amber-500/20">
            {awaiting.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setOpenAppointment(a.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2 text-left text-sm hover:bg-muted"
                >
                  <span>
                    <span className="font-medium">MRN {a.mrn}</span> · {a.patientName}
                  </span>
                  <span className="text-muted-foreground">
                    {serviceLabels[a.service]} · {formatDateTime(a.scheduledAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CircleCheck className="size-4 text-emerald-600" />
          All past appointments have attendance recorded.
        </p>
      )}

      {error && <p className="text-destructive">{describeError(error).message}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 2. Infusion course in progress */}
        <ReminderCard
          title="Infusion course in progress"
          description="Fewer than six completed infusions"
          count={course.length}
          loading={isLoading}
          empty="No patients are part-way through the infusion course."
        >
          {course.map((p) => (
            <li key={p.patientId} className="space-y-1 py-2.5">
              <PatientLine p={p} />
              <p className="text-sm">
                <strong>{p.initialInfusions} of 6</strong> infusions completed
                {p.nextInfusionAt && (
                  <span className="text-muted-foreground"> · next {formatDateTime(p.nextInfusionAt)}</span>
                )}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {p.noNextBooked && <Flag>No next infusion booked</Flag>}
                {p.unconfirmed && <Flag>Booked session passed without confirmation</Flag>}
              </div>
            </li>
          ))}
        </ReminderCard>

        {/* 3. Psychiatric evaluation */}
        <ReminderCard
          title="Arrange psychiatric evaluation"
          description="Sixth infusion recorded. Tracked until the evaluation is completed."
          count={evaluations.length}
          loading={isLoading}
          empty="No evaluations to arrange."
        >
          {evaluations.map((p) => (
            <li key={p.patientId} className="space-y-1 py-2.5">
              <PatientLine p={p} />
              <p className="text-sm text-muted-foreground">
                6th infusion {p.sixthInfusionAt ? formatDay(p.sixthInfusionAt) : "—"} · 3rd integration{" "}
                {p.thirdIntegrationAt ? formatDay(p.thirdIntegrationAt) : "not yet"}
              </p>
              {p.evaluationStatus === "booked" && p.evaluationBookedAt ? (
                <Badge variant="secondary">Booked for {formatDateTime(p.evaluationBookedAt)}</Badge>
              ) : (
                <Flag>
                  To arrange
                  {p.evaluationTargetDate && ` · target ${formatDate(p.evaluationTargetDate)}`}
                </Flag>
              )}
            </li>
          ))}
        </ReminderCard>

        {/* 4. Three-month follow-up */}
        <ReminderCard
          title="3-month follow-up due"
          description="Three months since the completed psychiatric evaluation"
          count={followUps.length}
          loading={isLoading}
          empty="No follow-ups due."
        >
          {followUps.map((p) => (
            <li key={p.patientId} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
              <div className="space-y-1">
                <PatientLine p={p} />
                <p className="text-sm text-muted-foreground">
                  Due {p.followUpDueOn && formatDate(p.followUpDueOn)}
                  {p.lastFollowUpOn && p.lastFollowUpOutcome && (
                    <> · last attempt {formatDate(p.lastFollowUpOn)}: {followUpOutcomeLabels[p.lastFollowUpOutcome]}</>
                  )}
                </p>
              </div>
              {canEdit && p.evaluationId && (
                <Button size="sm" variant="outline" onClick={() => setFollowUpFor(p)}>
                  Record follow-up
                </Button>
              )}
            </li>
          ))}
        </ReminderCard>

        {/* 5. Today */}
        <ReminderCard
          title="Today's appointments"
          description={<Link to="/calendar?view=day" className="underline-offset-4 hover:underline">Open in calendar</Link>}
          count={todays.length}
          loading={false}
          empty="No appointments today."
        >
          {todays.map((a) => {
            const session = sessionLabel(a)
            return (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setOpenAppointment(a.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 py-2.5 text-left text-sm hover:bg-muted"
                >
                  <span>
                    <span className="font-medium tabular-nums">{clinicTime(a.scheduledAt)}</span>{" "}
                    {a.patientName} <span className="text-muted-foreground">· MRN {a.mrn}</span>
                    <span className="block text-xs text-muted-foreground">
                      {serviceLabels[a.service]}
                      {session && ` · ${session}`} · {a.clinicianName}
                    </span>
                  </span>
                  <StatusBadge status={a.status} awaiting={a.awaitingConfirmation} />
                </button>
              </li>
            )
          })}
        </ReminderCard>
      </div>

      {openAppointment && (
        <AppointmentDialog id={openAppointment} onClose={() => setOpenAppointment(null)} />
      )}
      {followUpFor?.evaluationId && (
        <FollowUpDialog
          patientId={followUpFor.patientId}
          evaluationId={followUpFor.evaluationId}
          patientName={followUpFor.fullName}
          mrn={followUpFor.mrn}
          onClose={() => setFollowUpFor(null)}
        />
      )}
    </div>
  )
}

function ReminderCard({ title, description, count, loading, empty, children }: {
  title: string
  description: ReactNode
  count: number
  loading: boolean
  empty: string
  children: ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {title}
          <Badge variant={count > 0 ? "default" : "secondary"}>{count}</Badge>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : count === 0 ? (
          <p className="text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="max-h-[28rem] divide-y overflow-y-auto">{children}</ul>
        )}
      </CardContent>
    </Card>
  )
}

function PatientLine({ p }: { p: Progress }) {
  return (
    <p className="text-sm">
      <span className="font-medium">MRN {p.mrn}</span> ·{" "}
      <Link to={`/patients/${p.patientId}`} className="underline-offset-4 hover:underline">
        {p.fullName}
      </Link>
    </p>
  )
}

function Flag({ children }: { children: ReactNode }) {
  return (
    <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
      <CircleAlert /> {children}
    </Badge>
  )
}
