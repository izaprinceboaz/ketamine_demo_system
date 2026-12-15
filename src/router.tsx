import { createBrowserRouter } from "react-router"
import { AppLayout } from "@/components/layout/AppLayout"
import { managementRoles } from "@/components/layout/nav-items"
import { NotFoundPage } from "@/components/placeholder-pages"
import { CalendarPage } from "@/features/appointments/CalendarPage"
import { AuditLogPage } from "@/features/audit/AuditLogPage"
import { RequireAuth, RequireRole, SignInRoute } from "@/features/auth/route-guards"
import { DashboardPage } from "@/features/dashboard/DashboardPage"
import { FollowUpsPage } from "@/features/pathway/FollowUpsPage"
import { PatientProfilePage } from "@/features/patients/PatientProfilePage"
import { PatientsPage } from "@/features/patients/PatientsPage"
import { ReportsPage } from "@/features/reports/ReportsPage"
import { TeamPage } from "@/features/team/TeamPage"

// Every address in the app and what it shows.
//   /sign-in          → public
//   everything else   → must be signed in with a clinic role (RequireAuth),
//                       shown inside the sidebar layout (AppLayout)
export const router = createBrowserRouter([
  { path: "/sign-in", element: <SignInRoute /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: "calendar", element: <CalendarPage /> },
          { path: "patients", element: <PatientsPage /> },
          { path: "patients/:patientId", element: <PatientProfilePage /> },
          { path: "follow-ups", element: <FollowUpsPage /> },
          { path: "reports", element: <ReportsPage /> },
          { path: "team", element: <TeamPage /> },
          {
            // Management only
            element: <RequireRole roles={managementRoles} />,
            children: [{ path: "audit", element: <AuditLogPage /> }],
          },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
