import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FormField } from "@/components/form-field"
import type { Enums, Tables } from "@/lib/database.types"
import { describeError } from "@/lib/errors"
import { careStatusLabels, careStatuses, genderLabels, genders } from "@/lib/labels"
import { findPatientWith, useSavePatient } from "./api"

const today = () => new Date().toLocaleDateString("en-CA") // "YYYY-MM-DD" in local time

const schema = z.object({
  full_name: z.string().trim().min(1, "Enter the full name"),
  gender: z.enum(genders, { error: "Choose a gender" }),
  date_of_birth: z
    .string()
    .min(1, "Enter the date of birth")
    .refine((v) => v <= today(), "Date of birth can't be in the future"),
  mrn: z.string().trim().min(1, "Enter the hospital MRN"),
  national_id: z.string().trim(),
  nationality: z.string().trim().min(1, "Enter the nationality"),
  phone: z.string().trim(),
  emergency_contact: z.string().trim(),
  referral_source: z.string().trim(),
  care_status: z.enum(careStatuses),
})
type FormValues = z.infer<typeof schema>
type Gender = FormValues["gender"]

const toNull = (v: string) => (v === "" ? null : v) // optional fields: save blank as NULL

type Props = { patient?: Tables<"patients">; onClose: () => void }

export function PatientFormDialog({ patient, onClose }: Props) {
  const save = useSavePatient()
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: patient?.full_name ?? "",
      gender: patient?.gender as Gender | undefined,
      date_of_birth: patient?.date_of_birth ?? "",
      mrn: patient?.mrn ?? "",
      national_id: patient?.national_id ?? "",
      nationality: patient?.nationality ?? "Rwandan",
      phone: patient?.phone ?? "",
      emergency_contact: patient?.emergency_contact ?? "",
      referral_source: patient?.referral_source ?? "",
      care_status: patient?.care_status ?? "active",
    },
  })
  const { errors, isSubmitting } = form.formState

  // When the user leaves the MRN or ID field, warn straight away if it's taken
  async function checkDuplicate(field: "mrn" | "national_id", value: string) {
    const match = await findPatientWith(field, value, patient?.id)
    if (match) {
      const what = field === "mrn" ? "MRN" : "ID number"
      form.setError(field, {
        message: `This ${what} is already used by patient #${match.clinic_number} (${match.full_name}).`,
      })
    }
  }

  async function onSubmit(v: FormValues) {
    try {
      await save.mutateAsync({
        id: patient?.id,
        values: {
          ...v,
          national_id: toNull(v.national_id),
          phone: toNull(v.phone),
          emergency_contact: toNull(v.emergency_contact),
          referral_source: toNull(v.referral_source),
        },
      })
      toast.success(patient ? "Patient updated" : "Patient registered")
      onClose()
    } catch (err) {
      const { field, message } = describeError(err)
      if (field) {
        // Duplicate MRN / ID → show the message under that field
        form.setError(field as keyof FormValues, { message })
      } else {
        toast.error(message)
      }
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {patient ? `Edit patient #${patient.clinic_number}` : "Register patient"}
          </DialogTitle>
          <DialogDescription>
            {patient ? "Clinic number cannot be changed." : "The clinic number is assigned automatically."}
          </DialogDescription>
        </DialogHeader>

        <form id="patient-form" onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
          <FormField id="full_name" label="Full name" error={errors.full_name?.message} className="sm:col-span-2">
            <Input id="full_name" {...form.register("full_name")} aria-invalid={!!errors.full_name} />
          </FormField>

          <FormField id="mrn" label="Hospital MRN" error={errors.mrn?.message}>
            <Input
              id="mrn"
              {...form.register("mrn", { onBlur: (e) => void checkDuplicate("mrn", e.target.value) })}
              aria-invalid={!!errors.mrn}
            />
          </FormField>

          <FormField id="national_id" label="ID number (optional)" error={errors.national_id?.message}
            hint="National ID, passport or refugee ID">
            <Input
              id="national_id"
              {...form.register("national_id", {
                onBlur: (e) => void checkDuplicate("national_id", e.target.value),
              })}
              aria-invalid={!!errors.national_id}
            />
          </FormField>

          <FormField label="Gender" error={errors.gender?.message}>
            <Controller
              control={form.control}
              name="gender"
              render={({ field }) => (
                <Select value={field.value ?? null} onValueChange={(v) => field.onChange(v)}>
                  <SelectTrigger className="w-full" aria-invalid={!!errors.gender}>
                    <SelectValue>
                      {(value: Gender | null) => (value ? genderLabels[value] : "Choose")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {genders.map((g) => <SelectItem key={g} value={g}>{genderLabels[g]}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <FormField id="date_of_birth" label="Date of birth" error={errors.date_of_birth?.message}>
            <Input id="date_of_birth" type="date" max={today()} {...form.register("date_of_birth")}
              aria-invalid={!!errors.date_of_birth} />
          </FormField>

          <FormField id="nationality" label="Nationality" error={errors.nationality?.message}>
            <Input id="nationality" {...form.register("nationality")} aria-invalid={!!errors.nationality} />
          </FormField>

          <FormField id="phone" label="Phone (optional)">
            <Input id="phone" type="tel" placeholder="+250 7…" {...form.register("phone")} />
          </FormField>

          <FormField id="emergency_contact" label="Emergency contact (optional)">
            <Input id="emergency_contact" placeholder="Name and phone" {...form.register("emergency_contact")} />
          </FormField>

          <FormField id="referral_source" label="Referred by (optional)">
            <Input id="referral_source" placeholder="Doctor or facility" {...form.register("referral_source")} />
          </FormField>

          {/* Status only makes sense for an existing patient */}
          {patient && (
            <FormField label="Status" hint="Only active patients appear in reminders">
              <Controller
                control={form.control}
                name="care_status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={(v) => field.onChange(v)}>
                    <SelectTrigger className="w-full">
                      <SelectValue>
                        {(value: Enums<"care_status">) => careStatusLabels[value]}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {careStatuses.map((s) => <SelectItem key={s} value={s}>{careStatusLabels[s]}</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
          )}
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="patient-form" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : patient ? "Save changes" : "Register patient"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
