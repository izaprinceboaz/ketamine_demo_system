import { useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Info, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { FormField } from "@/components/form-field"
import type { Tables } from "@/lib/database.types"
import { formatDate, isPast, toTimestamp } from "@/lib/dates"
import { describeError } from "@/lib/errors"
import { careStatusLabels, serviceLabels, services } from "@/lib/labels"
import { usePatientAppointments, useBookAppointment, type Service } from "./api"
import { bookingHints } from "./appointment-rules"
import { ClinicianSelect } from "./ClinicianSelect"
import { PatientPicker } from "./PatientPicker"

const schema = z.object({
  patient_id: z.string().min(1, "Choose a patient"),
  service: z.enum(services, { error: "Choose a service" }),
  clinician_id: z.string().min(1, "Choose a clinician"),
  date: z.string().min(1, "Choose a date"),
  time: z.string().min(1, "Choose a time"),
  is_urgent: z.boolean(),
  admin_note: z.string().trim().max(200, "Keep the note under 200 characters"),
})
type FormValues = z.infer<typeof schema>

// Slide-in panel for booking an appointment
export function BookingSheet({ defaultDate, initialPatient, onClose }: {
  defaultDate: string
  initialPatient?: Tables<"patients"> // pre-selected when booking from a patient's profile
  onClose: () => void
}) {
  const book = useBookAppointment()
  const [patient, setPatient] = useState<Tables<"patients"> | null>(initialPatient ?? null)

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      patient_id: initialPatient?.id ?? "",
      service: undefined,
      clinician_id: "",
      date: defaultDate,
      time: "09:00",
      is_urgent: false,
      admin_note: "",
    },
  })
  const { errors, isSubmitting } = form.formState

  // Live values for the hints below the form
  const service = useWatch({ control: form.control, name: "service" }) as Service | undefined
  const date = useWatch({ control: form.control, name: "date" })
  const time = useWatch({ control: form.control, name: "time" })
  const { data: history = [] } = usePatientAppointments(patient?.id)
  const hints = patient ? bookingHints(history, service) : {}
  const inThePast = !!date && !!time && isPast(toTimestamp(date, time))

  function choosePatient(p: Tables<"patients"> | null) {
    setPatient(p)
    form.setValue("patient_id", p?.id ?? "", { shouldValidate: !!p })
  }

  async function onSubmit(v: FormValues) {
    try {
      await book.mutateAsync({
        patient_id: v.patient_id,
        service: v.service,
        clinician_id: v.clinician_id,
        scheduled_at: toTimestamp(v.date, v.time),
        is_urgent: v.is_urgent,
        admin_note: v.admin_note || null,
      })
      toast.success(
        `Booked: ${serviceLabels[v.service]} for ${patient?.full_name} on ${formatDate(v.date)} at ${v.time}`,
      )
      onClose()
    } catch (err) {
      toast.error(describeError(err).message)
    }
  }

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md"
      >
        <SheetHeader>
          <SheetTitle>Book appointment</SheetTitle>
          <SheetDescription>Times are Kigali time.</SheetDescription>
        </SheetHeader>

        <form id="booking-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 px-4">
          <FormField label="Patient" error={errors.patient_id?.message}>
            <PatientPicker selected={patient} onSelect={choosePatient} invalid={!!errors.patient_id} autoFocus />
            {!patient && (
              <p className="text-xs text-muted-foreground">New patient? Register them on the Patients page first.</p>
            )}
          </FormField>

          {patient && patient.care_status !== "active" && (
            <Hint kind="warning">
              This patient is marked {careStatusLabels[patient.care_status]}. Update their status on the
              Patients page if they are returning.
            </Hint>
          )}

          <FormField label="Service" error={errors.service?.message}>
            <Controller
              control={form.control}
              name="service"
              render={({ field }) => (
                <Select value={field.value ?? null} onValueChange={(v) => field.onChange(v)}>
                  <SelectTrigger className="w-full" aria-invalid={!!errors.service}>
                    <SelectValue>
                      {(v: Service | null) => (v ? serviceLabels[v] : "Choose a service")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {services.map((s) => (
                      <SelectItem key={s} value={s}>{serviceLabels[s]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          {hints.info && <Hint kind="info">{hints.info}</Hint>}
          {hints.warning && <Hint kind="warning">{hints.warning}</Hint>}

          <FormField label="Responsible clinician" error={errors.clinician_id?.message}>
            <Controller
              control={form.control}
              name="clinician_id"
              render={({ field }) => (
                <ClinicianSelect
                  value={field.value || null}
                  onChange={(id) => field.onChange(id ?? "")}
                  invalid={!!errors.clinician_id}
                />
              )}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField id="date" label="Date" error={errors.date?.message}>
              <Input id="date" type="date" {...form.register("date")} aria-invalid={!!errors.date} />
            </FormField>
            <FormField id="time" label="Time" error={errors.time?.message}>
              <Input id="time" type="time" step={900} {...form.register("time")} aria-invalid={!!errors.time} />
            </FormField>
          </div>

          {inThePast && (
            <Hint kind="warning">
              This time has already passed. The booking will show as awaiting attendance confirmation.
            </Hint>
          )}

          <Controller
            control={form.control}
            name="is_urgent"
            render={({ field }) => (
              <div className="flex items-center justify-between gap-4 rounded-md border p-3">
                <div>
                  <Label htmlFor="is_urgent">Urgent</Label>
                  <p className="text-xs text-muted-foreground">From an urgent call</p>
                </div>
                <Switch id="is_urgent" checked={field.value} onCheckedChange={(v) => field.onChange(v)} />
              </div>
            )}
          />

          <FormField id="admin_note" label="Scheduling note (optional)" error={errors.admin_note?.message}
            hint="Scheduling details only, no clinical information">
            <Input id="admin_note" {...form.register("admin_note")} />
          </FormField>
        </form>

        <SheetFooter className="flex-row justify-end">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="booking-form" disabled={isSubmitting}>
            {isSubmitting ? "Booking…" : "Book"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

function Hint({ kind, children }: { kind: "info" | "warning"; children: React.ReactNode }) {
  const Icon = kind === "info" ? Info : TriangleAlert
  return (
    <p
      className={
        kind === "info"
          ? "flex gap-2 rounded-md bg-sky-50 p-2 text-sm text-sky-900 dark:bg-sky-500/15 dark:text-sky-100"
          : "flex gap-2 rounded-md bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-100"
      }
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  )
}
