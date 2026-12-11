import { createContext, useContext } from "react"
import type { Session } from "@supabase/supabase-js"
import type { Database } from "@/lib/database.types"

export type AppRole = Database["public"]["Enums"]["app_role"]

export type AuthState = {
  session: Session | null
  role: AppRole | null
  loading: boolean
  canEdit: boolean
  signIn: (email: string, password: string) => Promise<string | null> // returns an error message or null
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>")
  return ctx
}