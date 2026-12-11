import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"

export default function App() {
  const [msg, setMsg] = useState("Checking…")

  useEffect(() => {
    supabase.from("patients").select("id", { count: "exact", head: true })
      .then(({ error, count }) =>
        setMsg(error ? `Error: ${error.message}` : `Connected ✔ (patients visible: ${count})`))
  }, [])

  return (
    <div className="p-8 space-y-4">
      <h1 className="text-2xl font-semibold">KTRC Clinic System</h1>
      <p>{msg}</p>
      <Button>shadcn works</Button>
    </div>
  )
}