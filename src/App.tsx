import { useState } from "react"
import { Button } from "@/components/ui/button"
import { useAuth, type AppRole } from "@/features/auth/auth-context"
import { SignInPage } from "@/features/auth/SignInPage"
import { PatientsPage } from "@/features/patients/PatientsPage"
import { TeamPage } from "@/features/team/TeamPage"

const roleLabels: Record<AppRole, string> = {
  receptionist: "Receptionist",
  administrator: "Administrator",
  operations_manager: "Operations Manager",
}

export default function App() {
  const { session, role, loading, canEdit, signOut } = useAuth()
  const [page, setPage] = useState<"patients" | "team">("patients")

  if (loading) {
    return <p className="p-8 text-muted-foreground">Loading…</p>
  }

  if (!session) {
    return <SignInPage />
  }

  if (!role) {
    return (
      <div className="p-8 space-y-4 max-w-md">
        <h1 className="text-xl font-semibold">No access</h1>
        <p>
          Your account ({session.user.email}) has no clinic role. Ask the
          administrator to give you access.
        </p>
        <Button variant="outline" onClick={() => void signOut()}>Sign out</Button>
      </div>
    )
  }

  // Temporary page switcher; task 3 replaces this with the router + sidebar layout
  return (
    <div className="p-8 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-2">
          <span className="mr-4 font-semibold">KTRC Clinic System</span>
          <Button variant={page === "patients" ? "default" : "ghost"} onClick={() => setPage("patients")}>
            Patients
          </Button>
          <Button variant={page === "team" ? "default" : "ghost"} onClick={() => setPage("team")}>
            Team
          </Button>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <span>
            {session.user.email} · {roleLabels[role]} ({canEdit ? "can edit" : "view only"})
          </span>
          <Button variant="outline" onClick={() => void signOut()}>Sign out</Button>
        </div>
      </header>

      {page === "patients" ? <PatientsPage /> : <TeamPage />}
    </div>
  )
}