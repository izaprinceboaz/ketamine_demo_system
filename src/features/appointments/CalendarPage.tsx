import { useState } from "react"
import { useSearchParams } from "react-router"
import { ChevronLeft, ChevronRight, Plus, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/auth-context"
import {
  addDays, clinicDate, clinicTime, formatDate, formatDayHeader, startOfDay, startOfWeek, todayInClinic,
} from "@/lib/dates"
import { describeError } from "@/lib/errors"
import { serviceLabels, services } from "@/lib/labels"
import { cn } from "@/lib/utils"
import { useAppointments, type Appointment } from "./api"
import { serviceStyles, sessionLabel } from "./appointment-rules"
import { AppointmentDialog } from "./AppointmentDialog"
import { BookingSheet } from "./BookingSheet"
import { ClinicianSelect } from "./ClinicianSelect"
import { StatusBadge } from "./StatusBadge"

// The view, date and clinician filter live in the address (?view=day&date=2026-12-15),
// so refresh and the back button keep your place.
export function CalendarPage() {
  const { canEdit } = useAuth()
  const [params, setParams] = useSearchParams()
  const today = todayInClinic()
  const view = params.get("view") === "day" ? "day" : "week"
  const date = params.get("date") ?? today
  const clinicianId = params.get("clinician")

  const [bookingDate, setBookingDate] = useState<string | null>(null) // non-null = booking panel open
  const [openId, setOpenId] = useState<string | null>(null)           // non-null = details dialog open

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true })
  }

  const days = view === "day"
    ? [date]
    : Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(date), i))
  const range = { from: startOfDay(days[0]), to: startOfDay(addDays(days[days.length - 1], 1)) }
  const { data: appointments = [], isLoading, isFetching, error } =
    useAppointments(range, clinicianId ?? undefined)

  const byDay = new Map<string, Appointment[]>()
  for (const a of appointments) {
    const day = clinicDate(a.scheduledAt)
    byDay.set(day, [...(byDay.get(day) ?? []), a])
  }

  const step = view === "day" ? 1 : 7
  const title = view === "day"
    ? formatDate(date, { weekday: true })
    : `${formatDate(days[0])} – ${formatDate(days[6])}`

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Calendar</h1>
        {canEdit && (
          <Button onClick={() => setBookingDate(view === "day" ? date : today)}>
            <Plus /> Book appointment
          </Button>
        )}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border p-0.5" role="group" aria-label="View">
          <Button size="sm" variant={view === "day" ? "secondary" : "ghost"} aria-pressed={view === "day"}
            onClick={() => update({ view: "day" })}>Day</Button>
          <Button size="sm" variant={view === "week" ? "secondary" : "ghost"} aria-pressed={view === "week"}
            onClick={() => update({ view: null })}>Week</Button>
        </div>
        <Button variant="outline" size="icon" aria-label={`Previous ${view}`}
          onClick={() => update({ date: addDays(date, -step) })}>
          <ChevronLeft />
        </Button>
        <Button variant="outline" size="sm" onClick={() => update({ date: null })}>Today</Button>
        <Button variant="outline" size="icon" aria-label={`Next ${view}`}
          onClick={() => update({ date: addDays(date, step) })}>
          <ChevronRight />
        </Button>
        <span className={cn("font-medium", isFetching && "opacity-60")}>{title}</span>
        <div className="w-full sm:ml-auto sm:w-72">
          <ClinicianSelect allowAll value={clinicianId} onChange={(id) => update({ clinician: id })} />
        </div>
      </div>

      {/* Legend */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Service colours">
        {services.map((s) => (
          <li key={s} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-full", serviceStyles[s].dot)} aria-hidden />
            {serviceLabels[s]}
          </li>
        ))}
      </ul>

      {error && <p className="text-destructive">{describeError(error).message}</p>}
      {isLoading && <p className="text-muted-foreground">Loading…</p>}

      {!isLoading && view === "week" && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
          {days.map((d) => {
            const list = byDay.get(d) ?? []
            return (
              <section
                key={d}
                aria-label={formatDate(d, { weekday: true })}
                className={cn("min-w-0 rounded-lg border p-2", d === today && "border-primary bg-primary/5")}
              >
                <button
                  type="button"
                  className="mb-2 w-full text-left text-sm font-medium hover:underline"
                  onClick={() => update({ view: "day", date: d })}
                >
                  {formatDayHeader(d)}
                  {d === today && <span className="ml-1 text-xs text-primary">Today</span>}
                </button>
                <div className="space-y-2">
                  {list.length === 0 && <p className="text-xs text-muted-foreground">No appointments</p>}
                  {list.map((a) => (
                    <AppointmentCard key={a.id} appointment={a} compact onOpen={() => setOpenId(a.id)} />
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      )}

      {!isLoading && view === "day" && (
        <div className="space-y-2">
          {(byDay.get(date) ?? []).length === 0 && (
            <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
              No appointments on this day.
              {canEdit && (
                <div className="mt-3">
                  <Button variant="outline" size="sm" onClick={() => setBookingDate(date)}>
                    Book appointment
                  </Button>
                </div>
              )}
            </div>
          )}
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {(byDay.get(date) ?? []).map((a) => (
              <AppointmentCard key={a.id} appointment={a} onOpen={() => setOpenId(a.id)} />
            ))}
          </div>
        </div>
      )}

      {bookingDate && <BookingSheet defaultDate={bookingDate} onClose={() => setBookingDate(null)} />}
      {openId && <AppointmentDialog id={openId} onClose={() => setOpenId(null)} />}
    </div>
  )
}

function AppointmentCard({ appointment: a, compact, onOpen }: {
  appointment: Appointment
  compact?: boolean
  onOpen: () => void
}) {
  const session = sessionLabel(a)
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "w-full rounded-md border border-l-4 bg-card p-2 text-left text-sm transition-colors hover:bg-muted",
        serviceStyles[a.service].border,
        a.status === "cancelled" && "opacity-60",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium tabular-nums">{clinicTime(a.scheduledAt)}</span>
        {a.isUrgent && (
          <span className="inline-flex items-center gap-0.5 text-xs font-medium text-destructive">
            <Zap className="size-3" /> Urgent
          </span>
        )}
      </div>
      <p className={cn("truncate font-medium", a.status === "cancelled" && "line-through")}>{a.patientName}</p>
      <p className="truncate text-xs text-muted-foreground">MRN {a.mrn}</p>
      <p className="truncate text-xs">
        {serviceLabels[a.service]}
        {session && ` · ${session}`}
      </p>
      {!compact && <p className="truncate text-xs text-muted-foreground">{a.clinicianName}</p>}
      <div className="mt-1.5">
        <StatusBadge status={a.status} awaiting={a.awaitingConfirmation} />
      </div>
    </button>
  )
}
