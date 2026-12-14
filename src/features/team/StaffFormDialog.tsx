import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { FormField } from "@/components/form-field"
import type { Enums, Tables } from "@/lib/database.types"
import { describeError } from "@/lib/errors"
import { staffRoleLabels, staffRoles } from "@/lib/labels"
import { useSaveStaff } from "./api"

// 1. Validation rules
const schema = z.object({
  full_name: z.string().trim().min(1, "Enter the full name"),
  role: z.enum(staffRoles, { error: "Choose a role" }),
  holds_admin_role: z.boolean(),
  is_center_head: z.boolean(),
  active: z.boolean(),
})
type FormValues = z.infer<typeof schema>

type Props = {
  staff?: Tables<"staff"> // undefined = adding a new person
  onClose: () => void
}

export function StaffFormDialog({ staff, onClose }: Props) {
  const save = useSaveStaff()

  // 2. Form state, pre-filled when editing
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: staff?.full_name ?? "",
      role: staff?.role,
      holds_admin_role: staff?.holds_admin_role ?? false,
      is_center_head: staff?.is_center_head ?? false,
      active: staff?.active ?? true,
    },
  })
  const { errors, isSubmitting } = form.formState

  // 3. Runs only if validation passed
  async function onSubmit(values: FormValues) {
    try {
      await save.mutateAsync({ id: staff?.id, values })
      toast.success(staff ? "Team member updated" : "Team member added")
      onClose()
    } catch (err) {
      toast.error(describeError(err).message)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{staff ? "Edit team member" : "Add team member"}</DialogTitle>
          <DialogDescription>Active clinicians appear in the booking clinician list.</DialogDescription>
        </DialogHeader>

        <form id="staff-form" onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField id="full_name" label="Full name" error={errors.full_name?.message}>
            <Input id="full_name" {...form.register("full_name")} aria-invalid={!!errors.full_name} />
          </FormField>

          {/* Select isn't a native input, so we use Controller instead of register */}
          <FormField label="Role" error={errors.role?.message}>
            <Controller
              control={form.control}
              name="role"
              render={({ field }) => (
                <Select value={field.value ?? null} onValueChange={(v) => field.onChange(v)}>
                  <SelectTrigger className="w-full" aria-invalid={!!errors.role}>
                    <SelectValue>
                      {(value: Enums<"staff_role"> | null) => (value ? staffRoleLabels[value] : "Choose a role")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {staffRoles.map((role) => (
                      <SelectItem key={role} value={role}>{staffRoleLabels[role]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>

          <Controller
            control={form.control}
            name="holds_admin_role"
            render={({ field }) => (
              <SwitchRow id="holds_admin_role" label="Also an administrator"
                checked={field.value} onChange={field.onChange} />
            )}
          />
          <Controller
            control={form.control}
            name="is_center_head"
            render={({ field }) => (
              <SwitchRow id="is_center_head" label="Center Head"
                checked={field.value} onChange={field.onChange} />
            )}
          />
          <Controller
            control={form.control}
            name="active"
            render={({ field }) => (
              <SwitchRow id="active" label="Active" hint="Turn off when someone leaves the clinic"
                checked={field.value} onChange={field.onChange} />
            )}
          />
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          {/* form="staff-form" links this button to the form above */}
          <Button type="submit" form="staff-form" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SwitchRow(props: {
  id: string; label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-md border p-3">
      <div>
        <Label htmlFor={props.id}>{props.label}</Label>
        {props.hint && <p className="text-xs text-muted-foreground">{props.hint}</p>}
      </div>
      <Switch id={props.id} checked={props.checked} onCheckedChange={(v) => props.onChange(v)} />
    </div>
  )
}
