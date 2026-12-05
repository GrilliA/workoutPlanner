import { Link } from "wouter";
import {
  ApiError,
  revokeCoachAssignment,
  useMutation,
  type CoachAssignment,
} from "@api";
import { toast } from "@components/toast";
import { PageHeader } from "@components/pageHeader";
import { CoachCard, CoachCardList, CoachCardListSkeleton } from "@pages/coach/coachCard";
import { useAssignments } from "../api/useAssignments";
import "@pages/coach/style.css";

const statusLabel: Record<CoachAssignment["status"], string> = {
  scheduled: "Programmata",
  active: "Attiva",
  expired: "Scaduta",
  revoked: "Revocata",
};

export function AssignmentsPage() {
  const { assignments, setAssignments, loading } = useAssignments();
  const revoke = useMutation({
    mutationFn: revokeCoachAssignment,
    fallback: "Revoca fallita",
    onSuccess: (updated) => {
      setAssignments((rows) =>
        rows.map((row) => (row.id === updated.id ? updated : row)),
      );
      toast.success("Scheda revocata");
    },
    onError: (err) => {
      toast.error(ApiError.messageFrom(err, "Revoca fallita"));
    },
  });

  return (
    <div className="coach-page page-container page-container--wide">
      <PageHeader
        title="Schede assegnate"
        subtitle="Validità e stato delle schede clienti"
        action={
          <Link href="/assignments/new" className="coach-btn-link coach-btn-link--primary">
            Assegna scheda
          </Link>
        }
      />

      {loading ? (
        <CoachCardListSkeleton />
      ) : null}

      {!loading && assignments.length === 0 ? (
        <section className="coach-dashboard__empty">
          <h2>Nessuna assegnazione</h2>
          <p className="coach-empty">
            Condividi il codice invito, oppure assegna una scheda a un cliente già collegato.
          </p>
          <div className="coach-dashboard__actions">
            <Link
              href="/clients/new"
              className="coach-btn-link coach-btn-link--primary"
            >
              Invita cliente
            </Link>
            <Link href="/assignments/new" className="coach-link">
              Assegna scheda
            </Link>
          </div>
        </section>
      ) : null}

      {!loading && assignments.length > 0 ? (
        <CoachCardList>
          {assignments.map((assignment) => (
            <CoachCard key={assignment.id}>
              <h2>
                <Link
                  href={`/clients/${assignment.athleteId}/programs/${assignment.workoutId}`}
                  className="coach-card__title-link"
                >
                  {assignment.workoutName ?? `Scheda #${assignment.workoutId}`}
                </Link>
              </h2>
              <p>
                {assignment.athleteName ?? assignment.athleteEmail} ·{" "}
                {assignment.startsAt} → {assignment.expiresAt}{" "}
                <span className={`coach-status ${assignment.status}`}>
                  {statusLabel[assignment.status]}
                </span>
              </p>
              <div className="coach-card-actions">
                <Link href={`/clients/${assignment.athleteId}`} className="coach-link">
                  Cliente
                </Link>
                {assignment.status === "active" || assignment.status === "scheduled" ? (
                  <button
                    type="button"
                    className="coach-text-action coach-text-action--danger"
                    onClick={() => revoke.mutate(assignment.id)}
                    disabled={revoke.isPending && revoke.variables === assignment.id}
                  >
                    {revoke.isPending && revoke.variables === assignment.id
                      ? "Revoca…"
                      : "Revoca"}
                  </button>
                ) : null}
              </div>
            </CoachCard>
          ))}
        </CoachCardList>
      ) : null}
    </div>
  );
}
