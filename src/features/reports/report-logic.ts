import type { AppointmentStatus, Service } from "@/features/appointments/api"
import { addDays, formatDate } from "@/lib/dates"
import { serviceLabels } from "@/lib/labels"

// ---------------------------------------------------------------------------
// Reporting period (month / year / custom range), read from the address bar
// ---------------------------------------------------------------------------

export type PeriodMode = "month" | "year" | "custom"

export type Period = {
  mode: PeriodMode
  from: string // first day, inclusive ("YYYY-MM-DD")
  to: string   // day AFTER the last day, exclusive
  label: string
  month: string      // "YYYY-MM"
  year: string       // "YYYY"
  customFrom: string
  customTo: string   // inclusive, as the user typed it
}

const monthName = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" })

export function periodFromParams(params: URLSearchParams, today: string): Period {
  const rawMode = params.get("period")
  const mode: PeriodMode = rawMode === "year" || rawMode === "custom" ? rawMode : "month"
  const month = /^\d{4}-\d{2}$/.test(params.get("month") ?? "") ? params.get("month")! : today.slice(0, 7)
  const year = /^\d{4}$/.test(params.get("year") ?? "") ? params.get("year")! : today.slice(0, 4)
  const isDate = (v: string | null) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v)
  const customFrom = isDate(params.get("from")) ? params.get("from")! : `${today.slice(0, 7)}-01`
  const customTo = isDate(params.get("to")) ? params.get("to")! : today
  const base = { mode, month, year, customFrom, customTo }

  if (mode === "year") {
    return { ...base, from: `${year}-01-01`, to: `${Number(year) + 1}-01-01`, label: year }
  }
  if (mode === "custom") {
    const [a, b] = customFrom <= customTo ? [customFrom, customTo] : [customTo, customFrom]
    return { ...base, from: a, to: addDays(b, 1), label: `${formatDate(a)} – ${formatDate(b)}` }
  }
  const [y, m] = month.split("-").map(Number)
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`
  return {
    ...base,
    from: `${month}-01`,
    to: `${next}-01`,
    label: monthName.format(new Date(`${month}-01T00:00:00Z`)),
  }
}

// ---------------------------------------------------------------------------
// Counting. Infusions are split into the initial six and boosters.
// ---------------------------------------------------------------------------

export type ReportService = Exclude<Service, "ketamine_infusion"> | "initial_infusion" | "booster"

export const reportServices: ReportService[] = [
  "psychiatric_consultation",
  "psychologist_consultation",
  "ketamine_preparation",
  "initial_infusion",
  "booster",
  "integration",
  "somatic_experience",
  "psychiatric_evaluation",
]

export const reportServiceLabels: Record<ReportService, string> = {
  psychiatric_consultation: serviceLabels.psychiatric_consultation,
  psychologist_consultation: serviceLabels.psychologist_consultation,
  ketamine_preparation: serviceLabels.ketamine_preparation,
  initial_infusion: "Ketamine infusion (initial 1–6)",
  booster: "Booster infusion",
  integration: serviceLabels.integration,
  somatic_experience: serviceLabels.somatic_experience,
  psychiatric_evaluation: serviceLabels.psychiatric_evaluation,
}

export const reportServiceShortLabels: Record<ReportService, string> = {
  psychiatric_consultation: "Psych. consult",
  psychologist_consultation: "Psychologist",
  ketamine_preparation: "Preparation",
  initial_infusion: "Infusion 1–6",
  booster: "Booster",
  integration: "Integration",
  somatic_experience: "Somatic",
  psychiatric_evaluation: "Evaluation",
}

export type ReportRow = {
  patient_id: string | null
  service: Service | null
  status: AppointmentStatus | null
  clinician_id: string | null
  clinician_name: string | null
  is_booster: boolean | null
  scheduled_at: string | null
}

export type ClinicianTotals = { name: string; counts: Map<ReportService, number>; total: number }

export function summarise(rows: ReportRow[], now = Date.now()) {
  const totals = { scheduled: 0, completed: 0, missed: 0, cancelled: 0, awaiting: 0 }
  const byService = new Map<ReportService, number>(reportServices.map((s) => [s, 0]))
  const byClinician = new Map<string, ClinicianTotals>()
  const patientsSeen = new Set<string>()

  for (const r of rows) {
    if (!r.service || !r.status || !r.scheduled_at) continue

    if (r.status === "cancelled") totals.cancelled++
    else totals.scheduled++
    if (r.status === "missed") totals.missed++
    if (r.status === "booked" && new Date(r.scheduled_at).getTime() < now) totals.awaiting++
    if (r.status !== "completed") continue

    totals.completed++
    if (r.patient_id) patientsSeen.add(r.patient_id)

    const key: ReportService =
      r.service === "ketamine_infusion" ? (r.is_booster ? "booster" : "initial_infusion") : r.service
    byService.set(key, (byService.get(key) ?? 0) + 1)

    const id = r.clinician_id ?? "unknown"
    const entry = byClinician.get(id) ?? { name: r.clinician_name ?? "Unknown", counts: new Map(), total: 0 }
    entry.counts.set(key, (entry.counts.get(key) ?? 0) + 1)
    entry.total++
    byClinician.set(id, entry)
  }

  const clinicians = [...byClinician.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
  return { totals, byService, clinicians, patientsSeen: patientsSeen.size }
}
