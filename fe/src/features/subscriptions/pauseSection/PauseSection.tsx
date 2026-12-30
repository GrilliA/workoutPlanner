import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { pickSupportedLanguage } from "@shared/i18n";
import {
  createCoachClientPause,
  removeCoachClientPause,
  useMutation,
  type ApiError,
  type Pause,
  type Subscription,
} from "@api";
import { Button } from "@components/button";
import { ConfirmDialog } from "@components/confirmDialog";
import { Input } from "@components/input";
import { toast } from "@components/toast";
import {
  addRomeDays,
  formatLongDate,
  isValidDateKey,
  withDatePreposition,
} from "@utils/romeCalendar";
import { describePausePreview, pauseDatesError, type PauseDates } from "../mappers/pause";
import "./style.css";

type PauseSectionProps = {
  athleteId: number;
  subscription: Subscription;
  activePause: Pause | null;
  isEnded: boolean;
  /** The notice that says why the form is off when the subscription is closed. */
  endedNoticeId: string;
  /** A reload is on its way: `canRemove` may be stale until it arrives. */
  isRefreshing: boolean;
  today: string;
  onPauseCreated: (created: { pause: Pause; subscription: Subscription }) => void;
  onChanged: () => void;
  onWriteError: (error: ApiError, fallback: string) => void;
};

export function PauseSection(props: PauseSectionProps) {
  if (props.activePause !== null && !props.isEnded) {
    return <ActivePause {...props} activePause={props.activePause} />;
  }

  return <NewPause {...props} />;
}

function NewPause({
  athleteId,
  subscription,
  isEnded,
  endedNoticeId,
  today,
  onPauseCreated,
  onWriteError,
}: PauseSectionProps) {
  const { t, i18n } = useTranslation("subscriptions");
  const language = pickSupportedLanguage([i18n.language]);
  const [pause, setPause] = useState<PauseDates>({ startsOn: today, endsOn: "" });
  const [submitError, setSubmitError] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: (dates: PauseDates) => createCoachClientPause(athleteId, dates),
    onSuccess: (created) => {
      toast.success(t("pause.created"));
      setPause({ startsOn: today, endsOn: "" });
      onPauseCreated(created);
    },
    onError: (error) => onWriteError(error, t("pause.createFailed")),
  });

  const areDatesComplete = isValidDateKey(pause.startsOn) && isValidDateKey(pause.endsOn);
  const datesError = areDatesComplete
    ? pauseDatesError(pause, { today, startedOn: subscription.startedOn }, t)
    : null;
  const isPreviewShown = areDatesComplete && datesError === null;
  const hasPauseEnded = isPreviewShown && pause.endsOn < today;

  const changePause = (changes: Partial<PauseDates>) => {
    setPause((current) => ({ ...current, ...changes }));
    setSubmitError(null);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (!areDatesComplete) {
      setSubmitError(t("pause.invalidDate"));
      return;
    }

    if (datesError === null) {
      create.mutate(pause);
    }
  };

  const inlineError = submitError ?? datesError;

  return (
    <section className="pause-section" aria-labelledby="pause-section-title">
      <div className="intro">
        <h2 id="pause-section-title" className="title">
          {t("pause.newTitle")}
        </h2>
        <p className="hint">{t("pause.hint")}</p>
      </div>

      <form className="form" noValidate onSubmit={handleSubmit}>
        <fieldset className="dates" disabled={isEnded}>
          <legend className="sr-only">{t("pause.datesLegend")}</legend>
          <Input
            id="pause-starts-on"
            label={t("pause.from")}
            type="date"
            min={addRomeDays(today, -31)}
            value={pause.startsOn}
            onChange={(event) => changePause({ startsOn: event.target.value })}
          />
          <Input
            id="pause-ends-on"
            label={t("pause.to")}
            type="date"
            min={pause.startsOn}
            value={pause.endsOn}
            onChange={(event) => changePause({ endsOn: event.target.value })}
          />
        </fieldset>

        {inlineError !== null ? (
          <p className="error" role="alert">
            {inlineError}
          </p>
        ) : null}

        {isPreviewShown ? (
          <p className="preview" role="status">
            {describePausePreview(subscription, pause, t, language)}
          </p>
        ) : null}

        {hasPauseEnded ? (
          <p className="warning">{t("pause.endedWarning")}</p>
        ) : null}

        <div className="actions">
          <Button
            type="submit"
            variant="secondary"
            loading={create.isPending}
            disabled={isEnded}
            aria-describedby={isEnded ? endedNoticeId : undefined}
          >
            {t("pause.submit")}
          </Button>
        </div>
      </form>
    </section>
  );
}

function ActivePause({
  athleteId,
  activePause,
  isRefreshing,
  today,
  onChanged,
  onWriteError,
}: PauseSectionProps & { activePause: Pause }) {
  const { t, i18n } = useTranslation("subscriptions");
  const language = pickSupportedLanguage([i18n.language]);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  // A pause that has not started is cancelled; a running one ends yesterday (contract R2).
  const isCancellable = activePause.startsOn >= today;

  const remove = useMutation({
    mutationFn: () => removeCoachClientPause(athleteId),
    onSuccess: () => {
      toast.success(isCancellable ? t("pause.cancelled") : t("pause.ended"));
      onChanged();
    },
    onError: (error) => onWriteError(error, t("pause.removeFailed")),
  });

  const isScheduled = activePause.startsOn > today;
  const from = withDatePreposition("dal", activePause.startsOn, { language });
  const to = withDatePreposition("al", activePause.endsOn, { language });
  const summary = isScheduled ? t("pause.scheduled", { from, to }) : t("pause.pausedUntil", { to });
  const actionLabel = isCancellable ? t("pause.cancel") : t("pause.end");
  const yesterday = formatLongDate(addRomeDays(today, -1), language);
  const confirmMessage = isCancellable
    ? t("pause.confirmCancel")
    : t("pause.confirmEnd", { date: yesterday });

  const confirmRemove = () => {
    setIsConfirmOpen(false);
    remove.mutate();
  };

  return (
    <section className="pause-section" aria-labelledby="pause-section-title">
      <div className="intro">
        <h2 id="pause-section-title" className="title">
          {t("pause.activeTitle")}
        </h2>
        <p className="summary">{summary}</p>
      </div>

      {activePause.canRemove ? (
        <div className="actions">
          <Button
            variant="secondary"
            loading={remove.isPending}
            disabled={isRefreshing}
            onClick={() => setIsConfirmOpen(true)}
          >
            {actionLabel}
          </Button>
        </div>
      ) : (
        <p className="hint">{t("pause.notRemovable")}</p>
      )}

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title={t("pause.confirmTitle", { action: actionLabel })}
        message={confirmMessage}
        confirmLabel={actionLabel}
        cancelLabel={t("pause.back")}
        onConfirm={confirmRemove}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </section>
  );
}
