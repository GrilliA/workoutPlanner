import { useState } from "react";
import { Link } from "wouter";
import {
  ApiError,
  revokeCoachAssignment,
  updateCoachAssignment,
  useMutation,
  type CoachAssignment,
} from "@api";
import { ConfirmDialog } from "@components/confirmDialog";
import { Input } from "@components/input";
import { toast } from "@components/toast";
import { CoachCard } from "@pages/coach/coachCard";

const STATUS_LABELS: Record<CoachAssignment["status"], string> = {
  scheduled: "Programmata",
  active: "Attiva",
  expired: "Scaduta",
  revoked: "Revocata",
};

type AssignmentDates = Pick<CoachAssignment, "startsAt" | "expiresAt">;

type AssignmentCardProps = {
  assignment: CoachAssignment;
  athleteId: number;
  onUpdated: (assignment: CoachAssignment) => void;
};

/** One assignment of a client: its dates to edit and save, and revoke. Each card saves on its own. */
export function AssignmentCard({ assignment, athleteId, onUpdated }: AssignmentCardProps) {
  const [dates, setDates] = useState<AssignmentDates>({
    startsAt: assignment.startsAt,
    expiresAt: assignment.expiresAt,
  });
  const [isRevokeOpen, setIsRevokeOpen] = useState(false);

  const saveDates = useMutation({
    mutationFn: () =>
      updateCoachAssignment(assignment.id, {
        startsAt: dates.startsAt !== assignment.startsAt ? dates.startsAt : undefined,
        expiresAt: dates.expiresAt !== assignment.expiresAt ? dates.expiresAt : undefined,
      }),
    onSuccess: (updated) => {
      setDates({ startsAt: updated.startsAt, expiresAt: updated.expiresAt });
      onUpdated(updated);
      toast.success("Date aggiornate");
    },
    onError: (err) => toast.error(ApiError.messageFrom(err, "Salvataggio date fallito")),
  });

  const revoke = useMutation({
    mutationFn: () => revokeCoachAssignment(assignment.id),
    onSuccess: (updated) => {
      onUpdated(updated);
      toast.success("Scheda revocata");
    },
    onError: (err) => toast.error(ApiError.messageFrom(err, "Revoca fallita")),
  });

  const isRevoked = assignment.status === "revoked";
  const canRevoke = assignment.status === "active" || assignment.status === "scheduled";
  const datesChanged =
    dates.startsAt !== assignment.startsAt || dates.expiresAt !== assignment.expiresAt;
  const programHref = `/clients/${athleteId}/programs/${assignment.workoutId}`;
  const workoutName = assignment.workoutName ?? `Scheda #${assignment.workoutId}`;

  return (
    <CoachCard>
      <h3>
        <Link href={programHref} className="coach-card__title-link">
          {workoutName}
        </Link>
      </h3>
      <p className="coach-card__status">
        <span className={`coach-status ${assignment.status}`}>
          {STATUS_LABELS[assignment.status]}
        </span>
      </p>

      {isRevoked ? (
        <p>
          {assignment.startsAt} → {assignment.expiresAt}
        </p>
      ) : (
        <div className="coach-card-dates">
          <Input
            id={`assignment-${assignment.id}-start`}
            label="Inizio"
            type="date"
            value={dates.startsAt}
            onChange={(event) => setDates({ ...dates, startsAt: event.target.value })}
          />
          <Input
            id={`assignment-${assignment.id}-end`}
            label="Fine"
            type="date"
            value={dates.expiresAt}
            onChange={(event) => setDates({ ...dates, expiresAt: event.target.value })}
          />
        </div>
      )}

      <div className="coach-card-actions">
        <Link href={programHref} className="coach-link">
          Vedi scheda
        </Link>
        {isRevoked ? null : (
          <Link href={`${programHref}/edit`} className="coach-link">
            Modifica scheda
          </Link>
        )}
        {!isRevoked && datesChanged ? (
          <button
            type="button"
            className="coach-text-action"
            onClick={() => saveDates.mutate()}
            disabled={saveDates.isPending}
          >
            {saveDates.isPending ? "Salvataggio…" : "Salva date"}
          </button>
        ) : null}
        {canRevoke ? (
          <button
            type="button"
            className="coach-text-action coach-text-action--danger"
            onClick={() => setIsRevokeOpen(true)}
            disabled={revoke.isPending}
          >
            {revoke.isPending ? "Revoca…" : "Revoca"}
          </button>
        ) : null}
      </div>

      <ConfirmDialog
        isOpen={isRevokeOpen}
        title="Revocare la scheda?"
        message={`«${workoutName}» verrà revocata: non potrai più modificarla né cambiarne le date.`}
        confirmLabel="Revoca"
        onConfirm={() => {
          setIsRevokeOpen(false);
          revoke.mutate();
        }}
        onCancel={() => setIsRevokeOpen(false)}
      />
    </CoachCard>
  );
}
