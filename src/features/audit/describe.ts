import type { Service } from "@/features/appointments/api"
import type { FollowUpOutcome } from "@/features/pathway/api"
import type { Json } from "@/lib/database.types"
import { formatDate, formatDateTime } from "@/lib/dates"
import {
  appointmentStatusLabels, careStatusLabels, followUpOutcomeLabels, serviceLabels, staffRoleLabels,
} from "@/lib/labels"

// Turns raw audit rows into plain sentences for the audit log page

export const auditTables: Record<string, string> = {
  patients: "Patient",
  appointments: "Appointment",
  follow_ups: "Follow-up",
  staff: "Team member",
}

export const auditActions: Record<string, string> = {
  INSERT: "Created",
  UPDATE: "Updated",
  DELETE: "Deleted",
}

type Data = Record<string, unknown>

export function asData(json: Json | null): Data | null {
  return json && typeof json === "object" && !Array.isArray(json) ? (json as Data) : null
}

// Bookkeeping columns that change automatically and aren't interesting to show
const ignoredFields = new Set([
  "id", "created_at", "created_by", "updated_at", "status_recorded_at", "status_recorded_by",
])

const fieldLabels: Record<string, string> = {
  full_name: "Name",
  mrn: "MRN",
  national_id: "ID number",
  date_of_birth: "Date of birth",
  care_status: "Patient status",
  scheduled_at: "Date and time",
  clinician_id: "Clinician",
  is_urgent: "Urgent",
  admin_note: "Note",
  rescheduled_from_id: "Rescheduled from",
  contacted_on: "Contact date",
  holds_admin_role: "Administrator",
  is_center_head: "Center Head",
}

export function fieldLabel(field: string) {
  return fieldLabels[field] ?? field.charAt(0).toUpperCase() + field.slice(1).replaceAll("_", " ")
}

/** Fields that differ between the old and new version of a record */
export function changedFields(oldData: Data | null, newData: Data | null) {
  if (!oldData || !newData) return []
  const keys = new Set([...Object.keys(oldData), ...Object.keys(newData)])
  return [...keys]
    .filter((k) => !ignoredFields.has(k) && JSON.stringify(oldData[k]) !== JSON.stringify(newData[k]))
    .map((k) => ({ field: k, from: oldData[k], to: newData[k] }))
}

/** A readable value; ids are replaced with names where we know them */
export function formatValue(field: string, value: unknown, names: Map<string, string>): string {
  if (value === null || value === undefined || value === "") return "—"
  if (typeof value === "boolean") return value ? "Yes" : "No"
  const v = String(value)
  switch (field) {
    case "service": return serviceLabels[v as Service] ?? v
    case "status": return appointmentStatusLabels[v as keyof typeof appointmentStatusLabels] ?? v
    case "outcome": return followUpOutcomeLabels[v as FollowUpOutcome] ?? v
    case "care_status": return careStatusLabels[v as keyof typeof careStatusLabels] ?? v
    case "role": return staffRoleLabels[v as keyof typeof staffRoleLabels] ?? v
    case "scheduled_at": return formatDateTime(v)
    case "date_of_birth":
    case "contacted_on": return formatDate(v)
  }
  if (field.endsWith("_id")) return names.get(v) ?? `#${v.slice(0, 8)}`
  return v
}

/** One line identifying the record that changed */
export function recordSummary(table: string, data: Data | null, names: Map<string, string>): string {
  if (!data) return ""
  const get = (k: string) => (data[k] == null ? "" : String(data[k]))
  switch (table) {
    case "patients":
      return `${get("full_name")} (MRN ${get("mrn")})`
    case "appointments":
      return [
        names.get(get("patient_id")),
        formatValue("service", data.service, names),
        formatValue("scheduled_at", data.scheduled_at, names),
      ].filter(Boolean).join(" · ")
    case "follow_ups":
      return [names.get(get("patient_id")), formatValue("outcome", data.outcome, names)].filter(Boolean).join(" · ")
    case "staff":
      return `${get("full_name")} (${formatValue("role", data.role, names)})`
    default:
      return ""
  }
}
