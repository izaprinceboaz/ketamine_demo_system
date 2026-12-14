import { useEffect, useState, type ReactNode } from "react"
import type { Session } from "@supabase/supabase-js"
import { supabase } from "@/lib/supabase"
import { queryClient } from "@/lib/query-client"
import { AuthContext, type AppRole } from "./auth-context"

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [sessionLoading, setSessionLoading] = useState(true)
  // We remember WHICH user the role belongs to, so a stale role never leaks to another user
  const [profile, setProfile] = useState<{ userId: string; role: AppRole | null } | null>(null)

  // A. Session: read the saved session (survives page refresh), then listen for changes
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setSessionLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession) // fires on sign-in, sign-out and token refresh
    })

    return () => subscription.unsubscribe() // clean up when the component unmounts
  }, [])

  // B. Role: whenever the signed-in user changes, look up their row in user_profiles
  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    let cancelled = false

    supabase
      .from("user_profiles")
      .select("app_role")
      .eq("user_id", userId)
      .eq("active", true)
      .maybeSingle() // returns null instead of an error when there's no row
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) console.error("Could not load role:", error.message)
        setProfile({ userId, role: data?.app_role ?? null })
      })

    return () => { cancelled = true } // ignore the answer if the user changed meanwhile
  }, [userId])

  // Values worked out from the state above
  const role = profile && profile.userId === userId ? profile.role : null
  const loading = sessionLoading || (!!userId && profile?.userId !== userId)

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? error.message : null
  }

  async function signOut() {
    await supabase.auth.signOut()
    queryClient.clear() // don't leave the previous user's data in the cache
  }

  return (
    <AuthContext.Provider
      value={{ session, role, loading, canEdit: role === "receptionist", signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  )
}