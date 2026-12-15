// Date helpers. The clinic works in Kigali time (UTC+2, no daylight saving),
// so every date shown or entered is in Kigali time, whatever the computer's own clock is set to.
//
// Conventions:
//   "date"      = "YYYY-MM-DD" (a calendar day in Kigali)
//   "time"      = "HH:mm"      (24-hour, Kigali)
//   "timestamp" = ISO string from/to the database

export const CLINIC_TIME_ZONE = "Africa/Kigali"
const CLINIC_UTC_OFFSET = "+02:00"

const dateFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: CLINIC_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
})
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: CLINIC_TIME_ZONE, hour: "2-digit", minute: "2-digit", hour12: false,
})

/** Kigali calendar day of a timestamp → "2026-12-15" */
export function clinicDate(timestamp: string | Date): string {
  return dateFormat.format(new Date(timestamp))
}

/** Kigali time of a timestamp → "09:30" */
export function clinicTime(timestamp: string | Date): string {
  return timeFormat.format(new Date(timestamp))
}

/** Today in Kigali → "2026-12-15" */
export function todayInClinic(): string {
  return clinicDate(new Date())
}

/** Date + time typed by the user (Kigali) → timestamp for the database */
export function toTimestamp(date: string, time: string): string {
  return `${date}T${time}:00${CLINIC_UTC_OFFSET}`
}

/** Midnight (Kigali) at the start of a day, as a timestamp */
export function startOfDay(date: string): string {
  return toTimestamp(date, "00:00")
}

/** "2026-12-15" + 3 → "2026-12-18" */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** The Monday of the week containing `date` */
export function startOfWeek(date: string): string {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay() // 0 = Sunday
  return addDays(date, -((weekday + 6) % 7))
}

/** Has this timestamp already passed? */
export function isPast(timestamp: string): boolean {
  return new Date(timestamp).getTime() < Date.now()
}

const longDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", day: "numeric", month: "short", year: "numeric",
})
const longDateWithWeekday = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric",
})
const dayHeader = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", weekday: "short", day: "numeric", month: "short",
})

/** "2026-12-15" → "15 Dec 2026" (or "Tue 15 Dec 2026") */
export function formatDate(date: string, options: { weekday?: boolean } = {}): string {
  const d = new Date(`${date}T00:00:00Z`)
  return (options.weekday ? longDateWithWeekday : longDate).format(d)
}

/** "2026-12-15" → "Tue 15 Dec" (calendar column headers) */
export function formatDayHeader(date: string): string {
  return dayHeader.format(new Date(`${date}T00:00:00Z`))
}

/** Timestamp → "15 Dec 2026" (its Kigali day) */
export function formatDay(timestamp: string): string {
  return formatDate(clinicDate(timestamp))
}

const shortDate = new Intl.DateTimeFormat("en-GB", { timeZone: CLINIC_TIME_ZONE, day: "numeric", month: "short" })

/** Timestamp or date → "15 Dec" (Kigali) */
export function formatShortDate(value: string): string {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00+02:00`) : new Date(value)
  return shortDate.format(d)
}

/** Timestamp → "15 Dec 2026, 09:30" in Kigali time */
export function formatDateTime(timestamp: string): string {
  return `${formatDate(clinicDate(timestamp))}, ${clinicTime(timestamp)}`
}
