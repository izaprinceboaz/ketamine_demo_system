import { useSearchParams } from "react-router"
import { Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { downloadCsv } from "@/lib/csv"
import { todayInClinic } from "@/lib/dates"
import { describeError } from "@/lib/errors"
import { cn } from "@/lib/utils"
import { useReportData } from "./api"
import {
  periodFromParams, reportServiceLabels, reportServices, reportServiceShortLabels, summarise,
  type PeriodMode,
} from "./report-logic"

export function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const period = periodFromParams(params, todayInClinic())
  const { data, isLoading, isFetching, error } = useReportData(period.from, period.to)
  const summary = data ? summarise(data.rows) : null

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true })
  }

  function exportClinicians() {
    if (!summary) return
    downloadCsv(`ktrc-completed-services-${period.from}-to-${period.to}.csv`, [
      ["Clinician", ...reportServices.map((s) => reportServiceLabels[s]), "Total"],
      ...summary.clinicians.map((c) => [c.name, ...reportServices.map((s) => c.counts.get(s) ?? 0), c.total]),
      ["All clinicians", ...reportServices.map((s) => summary.byService.get(s) ?? 0), summary.totals.completed],
    ])
  }

  const maxService = summary ? Math.max(1, ...summary.byService.values()) : 1

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="text-sm text-muted-foreground">Clinic activity for a month, a year or a custom date range.</p>
      </div>

      {/* Period selector */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="inline-flex rounded-lg border p-0.5" role="group" aria-label="Period type">
          {(["month", "year", "custom"] as PeriodMode[]).map((m) => (
            <Button key={m} size="sm" variant={period.mode === m ? "secondary" : "ghost"}
              aria-pressed={period.mode === m} onClick={() => update({ period: m === "month" ? null : m })}>
              {m === "month" ? "Month" : m === "year" ? "Year" : "Custom range"}
            </Button>
          ))}
        </div>

        {period.mode === "month" && (
          <div className="space-y-1">
            <Label htmlFor="month">Month</Label>
            <Input id="month" type="month" value={period.month} className="w-44"
              onChange={(e) => e.target.value && update({ month: e.target.value })} />
          </div>
        )}
        {period.mode === "year" && (
          <div className="space-y-1">
            <Label htmlFor="year">Year</Label>
            <Input id="year" type="number" min={2020} max={2100} value={period.year} className="w-28"
              onChange={(e) => /^\d{4}$/.test(e.target.value) && update({ year: e.target.value })} />
          </div>
        )}
        {period.mode === "custom" && (
          <>
            <div className="space-y-1">
              <Label htmlFor="from">From</Label>
              <Input id="from" type="date" value={period.customFrom}
                onChange={(e) => e.target.value && update({ from: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="to">To</Label>
              <Input id="to" type="date" value={period.customTo}
                onChange={(e) => e.target.value && update({ to: e.target.value })} />
            </div>
          </>
        )}
        <p className={cn("pb-1.5 font-medium", isFetching && "opacity-60")}>{period.label}</p>
      </div>

      {error && <p className="text-destructive">{describeError(error).message}</p>}
      {isLoading && <p className="text-muted-foreground">Loading…</p>}

      {summary && data && (
        <>
          {/* Headline numbers */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <Tile label="Bookings made" value={data.bookingsMade} hint="Created in this period" />
            <Tile label="Appointments scheduled" value={summary.totals.scheduled} hint="Excluding cancelled" />
            <Tile label="Visits completed" value={summary.totals.completed} />
            <Tile label="Missed (confirmed)" value={summary.totals.missed} />
            <Tile label="Awaiting confirmation" value={summary.totals.awaiting} warn={summary.totals.awaiting > 0} />
            <Tile label="Patients seen" value={summary.patientsSeen} hint="With a completed visit" />
          </div>

          {/* Completed by service */}
          <Card>
            <CardHeader>
              <CardTitle>Services completed</CardTitle>
              <CardDescription>Boosters are counted separately from the initial six infusions.</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5">
                {reportServices.map((s) => {
                  const value = summary.byService.get(s) ?? 0
                  return (
                    <li key={s} className="grid grid-cols-[minmax(0,14rem)_1fr_3rem] items-center gap-3 text-sm">
                      <span className="truncate">{reportServiceLabels[s]}</span>
                      <span className="h-2.5 rounded-full bg-muted" aria-hidden>
                        <span className="block h-full rounded-full bg-primary"
                          style={{ width: `${(value / maxService) * 100}%` }} />
                      </span>
                      <span className="text-right font-medium tabular-nums">{value}</span>
                    </li>
                  )
                })}
              </ul>
            </CardContent>
          </Card>

          {/* Completed by clinician × service */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle>Completed services by clinician</CardTitle>
                <CardDescription>Responsible clinician on each completed visit.</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={exportClinicians} disabled={summary.clinicians.length === 0}>
                <Download /> Export CSV
              </Button>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {summary.clinicians.length === 0 ? (
                <p className="text-sm text-muted-foreground">No completed visits in this period.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Clinician</TableHead>
                      {reportServices.map((s) => (
                        <TableHead key={s} className="text-right" title={reportServiceLabels[s]}>
                          {reportServiceShortLabels[s]}
                        </TableHead>
                      ))}
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {summary.clinicians.map((c) => (
                      <TableRow key={c.name}>
                        <TableCell className="font-medium whitespace-nowrap">{c.name}</TableCell>
                        {reportServices.map((s) => (
                          <TableCell key={s} className="text-right tabular-nums">
                            {c.counts.get(s) || <span className="text-muted-foreground">·</span>}
                          </TableCell>
                        ))}
                        <TableCell className="text-right font-medium tabular-nums">{c.total}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="font-medium">
                      <TableCell>All clinicians</TableCell>
                      {reportServices.map((s) => (
                        <TableCell key={s} className="text-right tabular-nums">{summary.byService.get(s) ?? 0}</TableCell>
                      ))}
                      <TableCell className="text-right tabular-nums">{summary.totals.completed}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <p className="text-xs text-muted-foreground">
            Counts use each appointment's scheduled date (Kigali time). "Bookings made" counts appointments
            created in the period, whatever their date. {summary.totals.cancelled} cancelled appointment
            {summary.totals.cancelled === 1 ? " is" : "s are"} excluded from "scheduled".
          </p>
        </>
      )}
    </div>
  )
}

function Tile({ label, value, hint, warn }: { label: string; value: number; hint?: string; warn?: boolean }) {
  return (
    <div className={cn("rounded-lg border p-3", warn && "border-amber-300 bg-amber-50 dark:border-amber-500/40 dark:bg-amber-500/10")}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  )
}
