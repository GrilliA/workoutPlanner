import { useState, type FormEvent } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { pickSupportedLanguage } from "@shared/i18n";
import {
  saveCoachClientSubscription,
  useMutation,
  type ApiError,
  type Subscription,
  type SubscriptionDetail,
} from "@api";
import { Button } from "@components/button";
import { ConfirmDialog } from "@components/confirmDialog";
import { Input } from "@components/input";
import { toast } from "@components/toast";
import { isValidDateKey, withDatePreposition } from "@utils/romeCalendar";
import "./style.css";

type SubscriptionEndProps = {
  athleteId: number;
  subscription: Subscription;
  today: string;
  onSaved: (detail: SubscriptionDetail) => void;
  onWriteError: (error: ApiError, fallback: string) => void;
};

const endedOnError = (
  endedOn: string,
  startedOn: string,
  t: TFunction<"subscriptions">,
): string | null => {
  if (!isValidDateKey(endedOn)) {
    return t("end.errors.invalidDate");
  }

  if (endedOn < startedOn) {
    return t("end.errors.beforeStart");
  }

  return null;
};

/** D5: close on a chosen day (today by default) and resume with `endedOn: null`. */
export function SubscriptionEnd({
  athleteId,
  subscription,
  today,
  onSaved,
  onWriteError,
}: SubscriptionEndProps) {
  const { t, i18n } = useTranslation("subscriptions");
  const language = pickSupportedLanguage([i18n.language]);
  const [endedOn, setEndedOn] = useState(today);
  const [error, setError] = useState<string | null>(null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const save = useMutation({
    mutationFn: (nextEndedOn: string | null) =>
      saveCoachClientSubscription(athleteId, { endedOn: nextEndedOn }),
    onSuccess: (detail, nextEndedOn) => {
      toast.success(nextEndedOn === null ? t("end.resumed") : t("end.closed"));
      onSaved(detail);
    },
    onError: (saveError) => onWriteError(saveError, t("end.saveFailed")),
  });

  if (subscription.endedOn !== null) {
    const isEndingLater = subscription.endedOn > today;
    const date = withDatePreposition("il", subscription.endedOn, { language });
    const statusText = isEndingLater ? t("end.endsOn", { date }) : t("end.endedOnText", { date });

    return (
      <section className="subscription-end" aria-label={t("end.sectionLabel")}>
        <p className="status">{statusText}</p>
        <Button variant="secondary" size="sm" loading={save.isPending} onClick={() => save.mutate(null)}>
          {t("end.resume")}
        </Button>
      </section>
    );
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const problem = endedOnError(endedOn, subscription.startedOn, t);
    setError(problem);

    if (problem === null) {
      setIsConfirmOpen(true);
    }
  };

  const confirmClose = () => {
    setIsConfirmOpen(false);
    save.mutate(endedOn);
  };

  const confirmMessage = t("end.confirmMessage", {
    date: withDatePreposition("il", endedOn, { language }),
  });

  return (
    <section className="subscription-end" aria-labelledby="subscription-end-title">
      <h2 id="subscription-end-title" className="title">
        {t("end.title")}
      </h2>
      <form className="fields" noValidate onSubmit={handleSubmit}>
        <Input
          id="subscription-ended-on"
          label={t("end.endedOn")}
          type="date"
          min={subscription.startedOn}
          value={endedOn}
          onChange={(event) => setEndedOn(event.target.value)}
          error={error ?? undefined}
        />
        <Button type="submit" variant="secondary" loading={save.isPending}>
          {t("end.submit")}
        </Button>
      </form>

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title={t("end.confirmTitle")}
        message={confirmMessage}
        confirmLabel={t("end.submit")}
        cancelLabel={t("end.back")}
        onConfirm={confirmClose}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </section>
  );
}
