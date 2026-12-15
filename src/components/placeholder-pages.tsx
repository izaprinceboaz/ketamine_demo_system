import { Link } from "react-router"
import { buttonVariants } from "@/components/ui/button"

// Temporary page for screens that are planned but not built yet
export function ComingSoon({ title, phase, description }: {
  title: string
  phase: string
  description: string
}) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <div className="rounded-lg border border-dashed p-8 text-center">
        <p className="font-medium">Coming in {phase}</p>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">This address doesn't exist in the clinic system.</p>
      <Link to="/" className={buttonVariants()}>Back to dashboard</Link>
    </div>
  )
}
