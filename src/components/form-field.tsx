import type { ReactNode } from "react"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type Props = {
  id?: string
  label: string
  error?: string
  hint?: string
  className?: string
  children: ReactNode
}

// Label + input + hint/error message, reused in every form
export function FormField({ id, label, error, hint, className, children }: Props) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  )
}
