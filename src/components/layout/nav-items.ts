import {
  CalendarDays, ChartColumn, History, LayoutDashboard, PhoneCall, UserCog, Users,
  type LucideIcon,
} from "lucide-react"
import type { AppRole } from "@/features/auth/auth-context"

// Roles that can see management-only pages (the audit log)
export const managementRoles: AppRole[] = ["administrator", "operations_manager"]

export type NavItem = {
  to: string
  label: string
  icon: LucideIcon
  roles?: AppRole[] // leave out = everyone with a clinic role
}

export const navItems: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/patients", label: "Patients", icon: Users },
  { to: "/follow-ups", label: "Follow-ups", icon: PhoneCall },
  { to: "/reports", label: "Reports", icon: ChartColumn },
  { to: "/team", label: "Team", icon: UserCog },
  { to: "/audit", label: "Audit log", icon: History, roles: managementRoles },
]
