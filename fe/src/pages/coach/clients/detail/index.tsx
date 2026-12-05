import { useState, type FormEvent } from "react";
import { Link, useLocation, useRoute } from "wouter";
import {
  ApiError,
  resetCoachClientPassword,
  unlinkCoachClient,
  useMutation,
  type CoachAssignment,
} from "@api";
import { Button } from "@components/button";
import { ConfirmDialog } from "@components/confirmDialog";
import { Input } from "@components/input";
import { formatInstantDate } from "@utils/romeCalendar";
import { toast } from "@components/toast";
import { PageHeader } from "@components/pageHeader";
import { CoachCard, CoachCardList, CoachCardListSkeleton } from "../../coachCard";
import { ClientAnalyticsSection } from "./analytics/clientanalytics";
import { AssignmentCard } from "@features/assignments";
import { ClientTabs, useClientDetail } from "@features/clients";
import "../../style.css";

// Postgres `integer`: a larger id is not a client, and the API would refuse it.
const MAX_DATABASE_ID = 2_147_483_647;

export default function ClientDetailPage() {
  const [, params] = useRoute("/clients/:id");
  const athleteId = Number(params?.id);
  const idValid =
    Number.isInteger(athleteId) && athleteId >= 1 && athleteId <= MAX_DATABASE_ID;

  if (!idValid) {
    return (
      <div className="coach-page page-container page-container--wide">
        <PageHeader title="Cliente" />
        <p className="coach-empty">Cliente non trovato</p>
      </div>
    );
  }

  return <ClientDetailLoaded key={athleteId} athleteId={athleteId} />;
}

function ClientDetailLoaded({ athleteId }: { athleteId: number }) {
  const [, setLocation] = useLocation();
  const { detail, setDetail, loading } = useClientDetail(athleteId);
  const [password, setPassword] = useState("");
  const [isUnlinkOpen, setIsUnlinkOpen] = useState(false);

  const client = detail?.client ?? null;
  const assignments = detail?.assignments ?? [];
  const recentSessions = detail?.recentSessions ?? [];

  const replaceAssignment = (updated: CoachAssignment) => {
    setDetail((existing) => {
      if (!existing) {
        return existing;
      }

      return {
        ...existing,
        assignments: existing.assignments.map((row) =>
          row.id === updated.id ? updated : row,
        ),
      };
    });
  };

  const resetPassword = useMutation({
    mutationFn: (nextPassword: string) =>
      resetCoachClientPassword(athleteId, { password: nextPassword }),
    onSuccess: () => {
      setPassword("");
      toast.success("Password aggiornata");
    },
    onError: (err) => {
      toast.error(ApiError.messageFrom(err, "Reset password fallito"));
    },
  });

  const unlink = useMutation<void, Awaited<ReturnType<typeof unlinkCoachClient>>>({
    mutationFn: () => unlinkCoachClient(athleteId),
    onSuccess: () => {
      toast.success("Cliente scollegato");
      setLocation("/clients");
    },
    onError: (err) => {
      toast.error(ApiError.messageFrom(err, "Scollegamento fallito"));
    },
  });

  const handleResetPassword = (event: FormEvent) => {
    event.preventDefault();
    resetPassword.mutate(password);
  };

  return (
    <div className="coach-page page-container page-container--wide">
      <PageHeader
        title={client?.name ?? client?.email ?? "Cliente"}
        subtitle={client?.email}
        action={
          <Link
            href={`/assignments/new?athleteId=${athleteId}`}
            className="coach-btn-link coach-btn-link--primary"
          >
            Assegna scheda
          </Link>
        }
      />

      <ClientTabs athleteId={athleteId} activeTab="workouts" />

      {loading ? (
        <CoachCardListSkeleton />
      ) : null}

      {!loading && !client ? (
        <p className="coach-empty">Cliente non trovato</p>
      ) : null}

      {!loading && client ? (
        <>
          <ClientAnalyticsSection athleteId={athleteId} />

          <section className="coach-section">
            <h2>Storico allenamenti</h2>
            {recentSessions.length === 0 ? (
              <p className="coach-empty">Nessuna sessione completata</p>
            ) : (
              <CoachCardList>
                {recentSessions.map((session) => (
                  <CoachCard
                    key={session.sessionId}
                    title={session.workoutName}
                    subtitle={`${formatInstantDate(session.completedAt)} · ${session.durationMin} min · ${Math.round(session.volumeKg)} kg`}
                  />
                ))}
              </CoachCardList>
            )}
          </section>

          <section className="coach-section">
            <h2>Password</h2>
            <form className="coach-form" onSubmit={(event) => void handleResetPassword(event)}>
              <Input
                id="client-detail-reset-password"
                label="Nuova password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="minimo 8 caratteri"
              />

              <Button
                type="submit"
                variant="secondary"
                loading={resetPassword.isPending}
              >
                Reimposta password
              </Button>
            </form>
          </section>

          <section className="coach-section">
            <h2>Schede</h2>
            {assignments.length === 0 ? (
              <p className="coach-empty">Nessuna scheda assegnata</p>
            ) : (
              <CoachCardList>
                {assignments.map((assignment) => (
                  <AssignmentCard
                    key={assignment.id}
                    assignment={assignment}
                    athleteId={athleteId}
                    onUpdated={replaceAssignment}
                  />
                ))}
              </CoachCardList>
            )}
          </section>

          <section className="coach-section coach-section--spaced">
            <h2>Scollega cliente</h2>
            <p className="coach-empty coach-section__intro">
              Rimuove il collegamento coach-atleta e revoca le schede assegnate. L&apos;account
              atleta non viene eliminato.
            </p>
            <Button
              variant="secondary"
              loading={unlink.isPending}
              onClick={() => setIsUnlinkOpen(true)}
            >
              Scollega cliente
            </Button>
          </section>
        </>
      ) : null}

      <ConfirmDialog
        isOpen={isUnlinkOpen}
        title="Scollegare il cliente?"
        message="Le schede assegnate verranno revocate. L'account atleta resterà attivo."
        confirmLabel="Scollega"
        onConfirm={() => {
          setIsUnlinkOpen(false);
          unlink.mutate();
        }}
        onCancel={() => setIsUnlinkOpen(false)}
      />
    </div>
  );
}
