import type { Progress } from "./api"
import { INITIAL_INFUSIONS } from "@/features/appointments/appointment-rules"

// Dashboard reminder rules (from the requirements document).
// Only ACTIVE patients get reminders; discontinued/discharged patients drop off.

export type CourseReminder = Progress & {
  noNextBooked: boolean // no future infusion booked and nothing waiting for confirmation
  unconfirmed: boolean  // a booked infusion's time has passed without an entry
}

/** "Initial course has fewer than six completed infusions" */
export function courseReminders(list: Progress[]): CourseReminder[] {
  return list
    .filter(
      (p) =>
        p.careStatus === "active" &&
        p.initialInfusions < INITIAL_INFUSIONS &&
        // the course has started: an infusion is done, booked, or awaiting confirmation
        (p.initialInfusions > 0 || p.nextInfusionAt !== null || p.unconfirmedPastInfusions > 0),
    )
    .map((p) => ({
      ...p,
      noNextBooked: p.nextInfusionAt === null && p.unconfirmedPastInfusions === 0,
      unconfirmed: p.unconfirmedPastInfusions > 0,
    }))
    // patients needing action first
    .sort(
      (a, b) =>
        Number(b.noNextBooked || b.unconfirmed) - Number(a.noNextBooked || a.unconfirmed) ||
        a.clinicNumber - b.clinicNumber,
    )
}

/** "Sixth infusion recorded": arrange the evaluation, track it until completed */
export function evaluationReminders(list: Progress[]): Progress[] {
  return list
    .filter(
      (p) =>
        p.careStatus === "active" &&
        (p.evaluationStatus === "to_arrange" || p.evaluationStatus === "booked"),
    )
    .sort(
      (a, b) =>
        Number(b.evaluationStatus === "to_arrange") - Number(a.evaluationStatus === "to_arrange") ||
        (a.evaluationTargetDate ?? "").localeCompare(b.evaluationTargetDate ?? ""),
    )
}

/** "Three months since psychiatric evaluation" */
export function followUpReminders(list: Progress[]): Progress[] {
  return list
    .filter((p) => p.careStatus === "active" && p.followUpStatus === "due")
    .sort((a, b) => (a.followUpDueOn ?? "").localeCompare(b.followUpDueOn ?? ""))
}
