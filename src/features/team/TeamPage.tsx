import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useAuth } from "@/features/auth/auth-context"
import type { Tables } from "@/lib/database.types"
import { describeError } from "@/lib/errors"
import { staffRoleLabels } from "@/lib/labels"
import { useStaff } from "./api"
import { StaffFormDialog } from "./StaffFormDialog"

export function TeamPage() {
  const { canEdit } = useAuth()
  const { data: staff = [], isLoading, error } = useStaff()
  const [showInactive, setShowInactive] = useState(false)
  // null = dialog closed; {} = adding; { staff } = editing
  const [dialog, setDialog] = useState<{ staff?: Tables<"staff"> } | null>(null)

  const visible = showInactive ? staff : staff.filter((s) => s.active)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">Team directory</h1>
        {canEdit && <Button onClick={() => setDialog({})}>Add team member</Button>}
      </div>

      <label className="flex items-center gap-2 text-sm">
        <Switch checked={showInactive} onCheckedChange={(v) => setShowInactive(v)} />
        Show inactive
      </label>

      {isLoading && <p className="text-muted-foreground">Loading…</p>}
      {error && <p className="text-destructive">{describeError(error).message}</p>}

      {!isLoading && !error && (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                {canEdit && <TableHead className="w-20" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    No team members yet.
                  </TableCell>
                </TableRow>
              )}
              {visible.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">
                    {s.full_name}
                    {s.is_center_head && <Badge variant="secondary" className="ml-2">Center Head</Badge>}
                    {s.holds_admin_role && <Badge variant="secondary" className="ml-2">Admin</Badge>}
                  </TableCell>
                  <TableCell>{staffRoleLabels[s.role]}</TableCell>
                  <TableCell>
                    <Badge variant={s.active ? "outline" : "secondary"}>
                      {s.active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  {canEdit && (
                    <TableCell>
                      <Button variant="ghost" size="sm" onClick={() => setDialog({ staff: s })}>
                        Edit
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {dialog && <StaffFormDialog staff={dialog.staff} onClose={() => setDialog(null)} />}
    </div>
  )
}
