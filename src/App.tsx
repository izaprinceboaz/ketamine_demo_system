import { Button } from "@/components/ui/button"
import { useAuth, type AppRole } from "@/features/auth/auth-context"
import { SignInPage } from "@/features/auth/SignInPage"

const roleLabels: Record<AppRole, string> = {
  receptionist: "Receptionist",
  administrator: "Administrator",
  operations_manager: "Operations Manager",
}

export default function App() {
  const { session, role, loading, canEdit, signOut } = useAuth()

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

  // Temporary home page; task 3 replaces this with the sidebar layout
  return (
    <div className="p-8 space-y-4">
      <h1 className="text-2xl font-semibold">KTRC Clinic System</h1>
      <p>Signed in as <strong>{session.user.email}</strong></p>
      <p>Role: <strong>{roleLabels[role]}</strong> ({canEdit ? "can edit" : "view only"})</p>
      <Button variant="outline" onClick={() => void signOut()}>Sign out</Button>
    </div>
  )
}