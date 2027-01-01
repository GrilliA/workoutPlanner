import { and, count, desc, eq, gte, inArray, isNotNull, isNull, lte, max, ne } from "drizzle-orm";
import { db } from "../../../db";
import {
  clientSubscriptions,
  coachAthletes,
  programAssignments,
  subscriptionPauses,
  workoutDays,
  workoutSessions,
  workouts,
} from "../../../db/schema";
import { listCoachAthletes } from "../../coaching";
import { churnRisk } from "./churnRisk";
import { FREQUENCY_WINDOW_DAYS, trainingFrequency } from "./clientActivity";
import { addRomeDays, toRomeDateKey } from "../../../utils/romeCalendar";
import {
  subscriptionState,
  type PauseDates,
  type SubscriptionStatus,
} from "../../subscriptions";

/** Subscriptions of linked clients only: an ex client's row stays for the business numbers. */
const listLinkedSubscriptions = (coachId: number) =>
  db
    .select({
      id: clientSubscriptions.id,
      athleteId: clientSubscriptions.athleteId,
      paidThrough: clientSubscriptions.paidThrough,
      endedOn: clientSubscriptions.endedOn,
    })
    .from(clientSubscriptions)
    .innerJoin(
      coachAthletes,
      and(
        eq(coachAthletes.coachId, clientSubscriptions.coachId),
        eq(coachAthletes.athleteId, clientSubscriptions.athleteId),
      ),
    )
    .where(eq(clientSubscriptions.coachId, coachId));

/** Newest start first: with dirty data the first pause of a subscription wins, as in `findActivePause`. */
const listCoachLivePauses = (coachId: number, today: string) =>
  db
    .select({
      subscriptionId: subscriptionPauses.subscriptionId,
      startsOn: subscriptionPauses.startsOn,
      endsOn: subscriptionPauses.endsOn,
    })
    .from(subscriptionPauses)
    .innerJoin(clientSubscriptions, eq(clientSubscriptions.id, subscriptionPauses.subscriptionId))
    .where(
      and(
        eq(clientSubscriptions.coachId, coachId),
        isNull(subscriptionPauses.cancelledAt),
        gte(subscriptionPauses.endsOn, today),
      ),
    )
    .orderBy(desc(subscriptionPauses.startsOn));

// Every session of a linked athlete counts, also outside this coach's programs.
const isCompletedSessionOfCoachClient = (coachId: number) =>
  and(
    eq(coachAthletes.coachId, coachId),
    eq(workoutSessions.status, "completed"),
    isNotNull(workoutSessions.completedAt),
  );

const listLastCompletionTimes = (coachId: number) =>
  db
    .select({
      athleteId: workoutSessions.userId,
      lastCompletedAt: max(workoutSessions.completedAt),
    })
    .from(workoutSessions)
    .innerJoin(coachAthletes, eq(coachAthletes.athleteId, workoutSessions.userId))
    .where(isCompletedSessionOfCoachClient(coachId))
    .groupBy(workoutSessions.userId);

/**
 * `completed_at` holds the UTC instant without a zone. Rome is UTC+1 or +2, so midnight UTC of
 * the day before the window comes before the window starts; `trainingFrequency` drops the extra
 * rows once the instants are Rome days.
 */
const listRecentCompletedSessions = (coachId: number, today: string) => {
  const windowLowerBound = new Date(`${addRomeDays(today, -FREQUENCY_WINDOW_DAYS)}T00:00:00Z`);

  return db
    .select({ athleteId: workoutSessions.userId, completedAt: workoutSessions.completedAt })
    .from(workoutSessions)
    .innerJoin(coachAthletes, eq(coachAthletes.athleteId, workoutSessions.userId))
    .where(
      and(
        isCompletedSessionOfCoachClient(coachId),
        gte(workoutSessions.completedAt, windowLowerBound),
      ),
    );
};

/**
 * Active by its dates, as `computeAssignmentStatus` decides: the stored status changes only
 * on a sync, and this read must not write. Highest id first, as `getActiveAssignmentForAthlete`.
 * `startsAt` is for the risk and `expiresAt` for Today; grouping by the primary key allows them.
 */
const listActiveAssignmentDayCounts = (coachId: number, today: string) =>
  db
    .select({
      athleteId: programAssignments.athleteId,
      workoutDayCount: count(workoutDays.id),
      startsAt: programAssignments.startsAt,
      expiresAt: programAssignments.expiresAt,
    })
    .from(programAssignments)
    .leftJoin(
      workoutDays,
      and(
        eq(workoutDays.workoutId, programAssignments.workoutId),
        isNull(workoutDays.archivedAt),
      ),
    )
    .where(
      and(
        eq(programAssignments.coachId, coachId),
        ne(programAssignments.status, "revoked"),
        lte(programAssignments.startsAt, today),
        gte(programAssignments.expiresAt, today),
      ),
    )
    .groupBy(programAssignments.id)
    .orderBy(desc(programAssignments.id));

export type ClientSubscriptionSummary = {
  status: SubscriptionStatus;
  paidThrough: string;
  daysLeft: number;
  pausedUntil: string | null;
};

/** The subscription of a row; `livePauses` are the coach's pauses not cancelled nor over. */
const summarizeSubscription = (
  subscription: { id: number; paidThrough: string; endedOn: string | null },
  livePauses: (PauseDates & { subscriptionId: number })[],
  today: string,
): ClientSubscriptionSummary => {
  const activePause = livePauses.find((pause) => pause.subscriptionId === subscription.id) ?? null;
  const state = subscriptionState({
    paidThrough: subscription.paidThrough,
    endedOn: subscription.endedOn,
    today,
    activePause,
  });

  return {
    status: state.status,
    paidThrough: subscription.paidThrough,
    daysLeft: state.daysLeft,
    pausedUntil: state.pausedUntil,
  };
};

/**
 * The six queries of the clients table, joined in memory by athlete. Today reads the same rows,
 * plus the end of the active program, which the table does not show.
 */
export const loadCoachClientSnapshots = async (coachId: number, today: string) => {
  const [clients, subscriptions, livePauses, lastSessions, recentSessions, activeAssignments] =
    await Promise.all([
      listCoachAthletes(coachId),
      listLinkedSubscriptions(coachId),
      listCoachLivePauses(coachId, today),
      listLastCompletionTimes(coachId),
      listRecentCompletedSessions(coachId, today),
      listActiveAssignmentDayCounts(coachId, today),
    ]);

  return clients.map((client) => {
    const subscription = subscriptions.find((row) => row.athleteId === client.id);
    const lastCompletedAt =
      lastSessions.find((row) => row.athleteId === client.id)?.lastCompletedAt ?? null;
    const lastSessionOn = lastCompletedAt === null ? null : toRomeDateKey(lastCompletedAt);
    const completedOn = recentSessions
      .filter((row) => row.athleteId === client.id)
      .map((row) => row.completedAt)
      .filter((completedAt): completedAt is Date => completedAt !== null)
      .map((completedAt) => toRomeDateKey(completedAt));
    const activeAssignment = activeAssignments.find((row) => row.athleteId === client.id);

    return {
      row: {
        ...client,
        subscription:
          subscription === undefined ? null : summarizeSubscription(subscription, livePauses, today),
        lastSessionOn,
        last14Days: trainingFrequency({
          completedOn,
          workoutDayCount: activeAssignment?.workoutDayCount ?? null,
          today,
        }),
      },
      programStartedOn: activeAssignment?.startsAt ?? null,
      programExpiresOn: activeAssignment?.expiresAt ?? null,
    };
  });
};

/** The clients table: a fixed number of queries per request; the risk adds none. */
export const listCoachClientRows = async (coachId: number, today: string) => {
  const snapshots = await loadCoachClientSnapshots(coachId, today);

  return snapshots.map(({ row, programStartedOn }) => ({
    ...row,
    risk: churnRisk({
      subscription: row.subscription,
      last14Days: row.last14Days,
      programStartedOn,
      lastSessionOn: row.lastSessionOn,
      linkedOn: toRomeDateKey(row.linkedAt),
      today,
    }),
  }));
};

