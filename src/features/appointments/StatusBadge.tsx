import { Ban, CircleAlert, CircleCheck, CircleX, Clock } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { appointmentStatusLabels } from "@/lib/labels"
import type { AppointmentStatus } from "./api"

// Status chip with an icon AND text, so status never relies on colour alone
export function StatusBadge({ status, awaiting }: { status: AppointmentStatus; awaiting?: boolean }) {
  if (awaiting) {
    return (
      <Badge className="bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200">
        <CircleAlert /> Awaiting confirmation
      </Badge>
    )
  }

  switch (status) {
    case "completed":
      return (
        <Badge className="bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200">
          <CircleCheck /> {appointmentStatusLabels.completed}
        </Badge>
      )
    case "missed":
      return <Badge variant="destructive"><CircleX /> {appointmentStatusLabels.missed}</Badge>
    case "cancelled":
      return <Badge variant="outline" className="text-muted-foreground"><Ban /> {appointmentStatusLabels.cancelled}</Badge>
    default:
      return <Badge variant="secondary"><Clock /> {appointmentStatusLabels.booked}</Badge>
  }
}
