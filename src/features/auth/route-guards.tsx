import { Navigate, Outlet, useLocation } from "react-router"
import { Button } from "@/components/ui/button"
import { useAuth, type AppRole } from "./auth-context"
import { SignInPage } from "./SignInPage"

function Loading() {
  return <p className="p-8 text-muted-foreground">Loading…</p>
}

// Wraps every signed-in page.
// Not signed in → /sign-in (remembering where you were going). No clinic role → "No access".
export function RequireAuth() {
  const { session, role, loading, signOut } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />

  if (!session) {
    return <Navigate to="/sign-in" replace state={{ from: location.pathname + location.search }} />
  }

  if (!role) {
    return (
      <div className="max-w-md space-y-4 p-8">
        <h1 className="text-xl font-semibold">No access</h1>
        <p>
          Your account ({session.user.email}) has no clinic role. Ask the administrator to give you
          access.
        </p>
        <Button variant="outline" onClick={() => void signOut()}>Sign out</Button>
      </div>
    )
  }

  return <Outlet />
}

// Wraps pages only some roles may open (e.g. the audit log). Others go back to the dashboard.
// This only hides screens; the database rules are what actually protect the data.
export function RequireRole({ roles }: { roles: AppRole[] }) {
  const { role } = useAuth()
  if (!role || !roles.includes(role)) return <Navigate to="/" replace />
  return <Outlet />
}

// The /sign-in page. Already signed in → go to where you were heading (or the dashboard).
export function SignInRoute() {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />

  if (session) {
    const from = (location.state as { from?: string } | null)?.from ?? "/"
    return <Navigate to={from} replace />
  }

  return <SignInPage />
}
