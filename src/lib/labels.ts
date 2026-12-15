import { Constants, type Enums } from "@/lib/database.types"

export const staffRoles = Constants.public.Enums.staff_role
export const careStatuses = Constants.public.Enums.care_status
export const genders = ["female", "male", "other"] as const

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