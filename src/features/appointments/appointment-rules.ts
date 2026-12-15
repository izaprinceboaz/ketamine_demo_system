import type { Appointment, AppointmentStatus, Service } from "./api"

// Colour per service (left border on calendar cards, dot in the legend)
export const serviceStyles: Record<Service, { border: string; dot: string }> = {
  psychiatric_consultation: { border: "border-l-sky-500", dot: "bg-sky-500" },
  psychologist_consultation: { border: "border-l-violet-500", dot: "bg-violet-500" },
  ketamine_preparation: { border: "border-l-amber-500", dot: "bg-amber-500" },
  ketamine_infusion: { border: "border-l-teal-600", dot: "bg-teal-600" },
  somatic_experience: { border: "border-l-pink-500", dot: "bg-pink-500" },
  integration: { border: "border-l-emerald-500", dot: "bg-emerald-500" },
  psychiatric_evaluation: { border: "border-l-indigo-600", dot: "bg-indigo-600" },
}

export const INITIAL_INFUSIONS = 6
export const INITIAL_INTEGRATIONS = 3

/** "Infusion 3 of 6", "Booster 1", "Integration 2 of 3", or null */
export function sessionLabel(a: Pick<Appointment, "service" | "sessionNumber" | "isBooster">) {
  if (a.sessionNumber == null) return null
  if (a.service === "ketamine_infusion") {
    return a.isBooster
      ? `Booster ${a.sessionNumber - INITIAL_INFUSIONS}`
      : `Infusion ${a.sessionNumber} of ${INITIAL_INFUSIONS}`
  }
  if (a.service === "integration") {
    return a.sessionNumber <= INITIAL_INTEGRATIONS
      ? `Integration ${a.sessionNumber} of ${INITIAL_INTEGRATIONS}`
      : `Extra integration (${a.sessionNumber})`
  }
  return null
}

/** Attendance can be recorded from 15 minutes before the appointment (same rule as the database) */
export function canRecordAttendance(scheduledAt: string) {
  return Date.now() >= new Date(scheduledAt).getTime() - 15 * 60_000
}

type HistoryItem = { service: Service; status: AppointmentStatus }

/** Hints shown while booking, based on the patient's history */
export function bookingHints(history: HistoryItem[], service: Service | undefined): {
  info?: string
  warning?: string
} {
  if (!service) return {}
  const count = (s: Service, status: AppointmentStatus) =>
    history.filter((a) => a.service === s && a.status === status).length

  if (service === "ketamine_infusion") {
    const done = count("ketamine_infusion", "completed")
    const booked = count("ketamine_infusion", "booked")
    const next = done + booked + 1
    const more = booked ? `, ${booked} more already booked` : ""
    const info = next > INITIAL_INFUSIONS
      ? `This will be booster ${next - INITIAL_INFUSIONS} (${done} infusions completed${more}).`
      : `This will be infusion ${next} of ${INITIAL_INFUSIONS} (${done} completed${more}).`
    const noPreparation = done + booked === 0 && count("ketamine_preparation", "completed") === 0
    return {
      info,
      warning: noPreparation
        ? "No completed preparation session yet. The course normally starts with one."
        : undefined,
    }
  }

  if (service === "integration") {
    const done = count("integration", "completed")
    const booked = count("integration", "booked")
    const next = done + booked + 1
    const more = booked ? `, ${booked} more already booked` : ""
    return {
      info: next > INITIAL_INTEGRATIONS
        ? `This will be integration ${next}; the initial course has ${INITIAL_INTEGRATIONS}.`
        : `This will be integration ${next} of ${INITIAL_INTEGRATIONS} (${done} completed${more}).`,
    }
  }

  if (service === "psychiatric_evaluation") {
    const done = count("ketamine_infusion", "completed")
    if (done < INITIAL_INFUSIONS) {
      return { warning: `Only ${done} of ${INITIAL_INFUSIONS} infusions completed so far.` }
    }
  }

  if (service === "ketamine_preparation" && count("ketamine_preparation", "completed") > 0) {
    return { warning: "This patient already has a completed preparation session." }
  }

  return {}
}
