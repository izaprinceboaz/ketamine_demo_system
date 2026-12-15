import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FormField } from "@/components/form-field"
import { todayInClinic } from "@/lib/dates"
import { describeError } from "@/lib/errors"
import { followUpOutcomeLabels, followUpOutcomes } from "@/lib/labels"
import { useRecordFollowUp, type FollowUpOutcome } from "./api"

// Record one follow-up contact after the psychiatric evaluation.
// "Could not reach" keeps the follow-up pending; any other outcome closes it.
export function FollowUpDialog({ patientId, evaluationId, patientName, mrn, onClose }: {
  patientId: string
  evaluationId: string
  patientName: string
  mrn: string
  onClose: () => void
}) {
  const record = useRecordFollowUp()
  const today = todayInClinic()
  const [contactedOn, setContactedOn] = useState(today)
  const [outcome, setOutcome] = useState<FollowUpOutcome | null>(null)
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function save() {
    if (!outcome) return setError("Choose an outcome")
    if (!contactedOn || contactedOn > today) return setError("Choose a contact date that isn't in the future")
    setError(null)
    try {
      await record.mutateAsync({
        patient_id: patientId,
        evaluation_id: evaluationId,
        contacted_on: contactedOn,
        outcome,
        note: note.trim() || null,
      })
      toast.success(
        outcome === "not_reached"
          ? "Attempt recorded. The follow-up stays on the list."
          : "Follow-up recorded",
      )
      onClose()
    } catch (err) {
      toast.error(describeError(err).message)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record follow-up</DialogTitle>
          <DialogDescription>{patientName} · MRN {mrn}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <FormField id="contacted_on" label="Date of contact">
            <Input id="contacted_on" type="date" max={today} value={contactedOn}
              onChange={(e) => setContactedOn(e.target.value)} />
          </FormField>

          <FormField label="Outcome" hint={'"Could not reach" keeps the patient on the follow-up list'}>
            <Select value={outcome} onValueChange={(v) => setOutcome(v as FollowUpOutcome | null)}>
              <SelectTrigger className="w-full" aria-invalid={!outcome && !!error}>
                <SelectValue>
                  {(v: FollowUpOutcome | null) => (v ? followUpOutcomeLabels[v] : "Choose an outcome")}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {followUpOutcomes.map((o) => (
                  <SelectItem key={o} value={o}>{followUpOutcomeLabels[o]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField id="note" label="Note (optional)" hint="Brief and non-clinical, e.g. 'No answer, try Friday'">
            <Input id="note" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} />
          </FormField>

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void save()} disabled={record.isPending}>
            {record.isPending ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
