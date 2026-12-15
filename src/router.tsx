import { createBrowserRouter } from "react-router"
import { AppLayout } from "@/components/layout/AppLayout"
import { managementRoles } from "@/components/layout/nav-items"
import { ComingSoon, NotFoundPage } from "@/components/placeholder-pages"
import { RequireAuth, RequireRole, SignInRoute } from "@/features/auth/route-guards"
import { PatientsPage } from "@/features/patients/PatientsPage"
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
          {
            index: true,
            element: (
              <ComingSoon
                title="Dashboard"
                phase="Phase 4"
                description="Reminders: visits awaiting confirmation, infusion progress, evaluations to arrange and follow-ups due."
              />
            ),
          },
          {
            path: "calendar",
            element: (
              <ComingSoon
                title="Calendar"
                phase="Phase 3"
                description="Day and week views of appointments, coloured by service, with a clinician filter."
              />
            ),
          },
          { path: "patients", element: <PatientsPage /> },
          {
            path: "follow-ups",
            element: (
              <ComingSoon
                title="Follow-ups"
                phase="Phase 4"
                description="Patients due for the 3-month follow-up call, and recording the outcome."
              />
            ),
          },
          {
            path: "reports",
            element: (
              <ComingSoon
                title="Reports"
                phase="Phase 5"
                description="Monthly, yearly or custom-range activity by service and clinician, with boosters counted separately."
              />
            ),
          },
          { path: "team", element: <TeamPage /> },
          {
            // Management only
            element: <RequireRole roles={managementRoles} />,
            children: [
              {
                path: "audit",
                element: (
                  <ComingSoon
                    title="Audit log"
                    phase="Phase 5"
                    description="Who changed which record, and when."
                  />
                ),
              },
            ],
          },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
