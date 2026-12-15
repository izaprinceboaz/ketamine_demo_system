import { Constants, type Enums } from "@/lib/database.types"

export const staffRoles = Constants.public.Enums.staff_role
export const careStatuses = Constants.public.Enums.care_status
export const genders = ["female", "male", "other"] as const
export const services = Constants.public.Enums.service_type

// Staff who can be the responsible clinician on a booking
export const clinicalRoles: Enums<"staff_role">[] = [
  "psychiatrist", "psychologist", "general_practitioner", "nurse",
]

export const serviceLabels: Record<Enums<"service_type">, string> = {
  psychiatric_consultation: "Psychiatric consultation",
  psychologist_consultation: "Psychologist consultation",
  ketamine_preparation: "Ketamine preparation",
  ketamine_infusion: "Ketamine infusion",
  somatic_experience: "Somatic experience",
  integration: "Integration session",
  psychiatric_evaluation: "Psychiatric evaluation",
}

export const followUpOutcomes = Constants.public.Enums.follow_up_outcome

export const followUpOutcomeLabels: Record<Enums<"follow_up_outcome">, string> = {
  doing_well: "Doing well",
  needs_clinical_review: "Needs clinical review",
  booster_requested: "Booster requested",
  not_reached: "Could not reach",
  declined: "Declined follow-up",
}

export const appointmentStatusLabels: Record<Enums<"appointment_status">, string> = {
  booked: "Booked",
  completed: "Completed",
  missed: "Missed",
  cancelled: "Cancelled",
}

export const staffRoleLabels: Record<Enums<"staff_role">, string> = {
  psychiatrist: "Psychiatrist",
  psychologist: "Psychologist",
  general_practitioner: "General practitioner (GP)",
  nurse: "Nurse",
  receptionist: "Receptionist",
  cashier: "Cashier",
  operations_manager: "Operations manager",
}

export const genderLabels: Record<(typeof genders)[number], string> = {
  female: "Female",
  male: "Male",
  other: "Other",
}

export const appRoleLabels: Record<Enums<"app_role">, string> = {
  receptionist: "Receptionist",
  administrator: "Administrator",
  operations_manager: "Operations Manager",
}

export const careStatusLabels: Record<Enums<"care_status">, string> = {
  active: "Active",
  discontinued: "Discontinued",
  discharged: "Discharged",
}