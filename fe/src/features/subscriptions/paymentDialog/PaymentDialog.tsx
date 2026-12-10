import { useId, useLayoutEffect, useRef, useState, type FormEvent, type SyntheticEvent } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { pickSupportedLanguage, type Language } from "@shared/i18n";
import {
  ApiError,
  getCoachClientPaymentPreview,
  recordCoachClientPayment,
  useMutation,
  useQuery,
  type Pause,
  type PaymentInput,
  type PaymentMethod,
  type PaymentOption,
  type PaymentStart,
  type Subscription,
} from "@api";
import { Button } from "@components/button";
import { Input } from "@components/input";
import { Skeleton } from "@components/skeleton";
import { toast } from "@components/toast";
import { cx } from "@utils/cx";
import { formatCentsAsInput, formatEuros, parseEurosToCents } from "@utils/money";
import { formatLongDate, withDatePreposition } from "@utils/romeCalendar";
import {
  MAX_PAYMENT_PERIODS,
  MIN_PAYMENT_PERIODS,
  PAYMENT_METHODS,
  chosenPaymentOption,
  doesCoverageCrossPause,
  paidOnError,
  paymentPeriodsLabel,
} from "../mappers/paymentForm";
import "./style.css";

const MAX_NOTE_LENGTH = 500;

type PaymentDraft = {
  periods: number;
  paidOn: string;
  /** null while the amount follows the suggested one. */
  amountText: string | null;
  /** null while the start follows the suggested one. */
  start: PaymentStart | null;
  method: PaymentMethod | null;
  note: string;
};

type PaymentDraftErrors = {
  amount?: string;
  method?: string;
};

type PaymentDialogProps = {
  athleteId: number;
  /** "<Nome> · <Offerta> · <prezzo> ogni <durata>". */
  subtitle: string;
  subscription: Subscription;
  activePause: Pause | null;
  /** D7: the method of the last payment, null for the first one. */
  defaultMethod: PaymentMethod | null;
  today: string;
  onRecorded: (subscription: Subscription) => void;
  onClose: () => void;
  onWriteError: (error: ApiError, fallback: string) => void;
};

const coverageSentence = (
  option: PaymentOption,
  t: TFunction<"subscriptions">,
  language: Language,
): string => {
  if (option.start === "paid_on") {
    return t("payment.coverage.paidOn");
  }

  const date = withDatePreposition("dal", option.coversFrom, { language });
  return t("payment.coverage.paidThrough", { date });
};

/** Mounted only while open, so every opening starts from a fresh draft. */
export function PaymentDialog({
  athleteId,
  subtitle,
  subscription,
  activePause,
  defaultMethod,
  today,
  onRecorded,
  onClose,
  onWriteError,
}: PaymentDialogProps) {
  const { t, i18n } = useTranslation("subscriptions");
  const language = pickSupportedLanguage([i18n.language]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const subtitleId = useId();
  const periodsLabelId = useId();
  const methodLabelId = useId();
  const amountId = useId();
  const paidOnId = useId();
  const noteId = useId();
  const noteCountId = useId();
  const [draft, setDraft] = useState<PaymentDraft>({
    periods: MIN_PAYMENT_PERIODS,
    paidOn: today,
    amountText: null,
    start: null,
    method: defaultMethod,
    note: "",
  });
  const [errors, setErrors] = useState<PaymentDraftErrors>({});

  // showModal() puts the dialog in the top layer, traps focus and handles Esc.
  // Closing it on unmount gives the focus back to the button that opened it:
  // a layout effect cleans up while the dialog is still in the document.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;

    if (dialog !== null && !dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog !== null && dialog.open) {
        dialog.close();
      }
    };
  }, []);

  const paidOnProblem = paidOnError(draft.paidOn, today, t);

  // A new key aborts the request still in flight, so a late answer never wins.
  const preview = useQuery({
    queryKey: [athleteId, draft.paidOn, draft.periods],
    queryFn: ({ signal }) => {
      if (paidOnProblem !== null) {
        return Promise.resolve(null);
      }

      return getCoachClientPaymentPreview(
        athleteId,
        { paidOn: draft.paidOn, periods: draft.periods },
        { signal },
      );
    },
    throwOnError: false,
    onError: (error) => {
      toast.error(ApiError.messageFrom(error, t("payment.previewFailed")));
    },
  });

  const record = useMutation({
    mutationFn: (input: PaymentInput) => recordCoachClientPayment(athleteId, input),
    onSuccess: (recorded) => onRecorded(recorded.subscription),
    onError: (error) => onWriteError(error, t("payment.recordFailed")),
  });

  const previewData = preview.data ?? null;
  const option = previewData === null ? null : chosenPaymentOption(previewData, draft.start);
  const suggestedAmountText =
    previewData === null ? "" : formatCentsAsInput(previewData.suggestedAmountCents, language);
  const amountText = draft.amountText ?? suggestedAmountText;
  const amount = parseEurosToCents(amountText);
  const isCoverageShown = option !== null && !preview.isPending;
  const isPreviewLoading = paidOnProblem === null && preview.isPending;
  const isPreviewMissing = paidOnProblem === null && !preview.isPending && option === null;
  const isPauseCrossed =
    isCoverageShown && activePause !== null && doesCoverageCrossPause(option, activePause);
  const amountHelper = previewData?.isSuggestedAmountCapped ? t("payment.amountCapped") : undefined;
  const submitLabel = amount.ok
    ? t("payment.submitAmount", { amount: formatEuros(amount.cents, language) })
    : t("payment.submit");
  const canSubmit = isCoverageShown && paidOnProblem === null;

  const changeDraft = (changes: Partial<PaymentDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };

  // A new count of periods brings back the suggested amount and start (AC25, AC26).
  const changePeriods = (periods: number) => {
    changeDraft({ periods, amountText: null, start: null });
  };

  // While the payment is being saved, Esc does nothing: closing would hide its outcome.
  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();

    if (!record.isPending) {
      onClose();
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    const nextErrors: PaymentDraftErrors = {
      amount: amount.ok ? undefined : t(`amount.${amount.error}`),
      method: draft.method === null ? t("payment.errors.methodRequired") : undefined,
    };
    setErrors(nextErrors);

    if (!amount.ok || draft.method === null || option === null || paidOnProblem !== null) {
      return;
    }

    const note = draft.note.trim();

    record.mutate({
      amountCents: amount.cents,
      paidOn: draft.paidOn,
      method: draft.method,
      periods: draft.periods,
      start: option.start,
      note: note === "" ? null : note,
    });
  };

  return (
    <dialog
      ref={dialogRef}
      className="payment-dialog"
      aria-labelledby={titleId}
      aria-describedby={subtitleId}
      onCancel={handleCancel}
    >
      <form className="body" noValidate onSubmit={handleSubmit}>
        <header className="header">
          <div>
            <h2 id={titleId} className="title">
              {t("payment.title")}
            </h2>
            <p id={subtitleId} className="subtitle">
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            className="close"
            aria-label={t("payment.close")}
            onClick={onClose}
            disabled={record.isPending}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>

        <div className="periods">
          <span id={periodsLabelId} className="field-label">
            {paymentPeriodsLabel(subscription, t)}
          </span>
          {/* SVGs, not "+" and "−" glyphs: the font draws the glyphs off their line box centre. */}
          <div className="stepper" role="group" aria-labelledby={periodsLabelId}>
            <button
              type="button"
              className="step"
              aria-label={t("payment.fewerPeriods")}
              disabled={draft.periods <= MIN_PAYMENT_PERIODS}
              onClick={() => changePeriods(draft.periods - 1)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M5 12h14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <output className="count" aria-live="polite">
              {draft.periods}
            </output>
            <button
              type="button"
              className="step"
              aria-label={t("payment.morePeriods")}
              disabled={draft.periods >= MAX_PAYMENT_PERIODS}
              onClick={() => changePeriods(draft.periods + 1)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M12 5v14M5 12h14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        <div className="row">
          <Input
            id={amountId}
            label={t("payment.amount")}
            inputMode="decimal"
            value={amountText}
            onChange={(event) => changeDraft({ amountText: event.target.value })}
            helper={amountHelper}
            error={errors.amount}
          />
          <Input
            id={paidOnId}
            label={t("payment.paidOn")}
            type="date"
            max={today}
            value={draft.paidOn}
            onChange={(event) => changeDraft({ paidOn: event.target.value, start: null })}
            error={paidOnProblem ?? undefined}
          />
        </div>

        {isPreviewLoading ? (
          <div className="coverage" role="status">
            <span className="sr-only">{t("payment.previewLoading")}</span>
            <Skeleton variant="text" width="40%" />
            <Skeleton variant="text" width="70%" />
          </div>
        ) : null}

        {isPreviewMissing ? (
          <p className="coverage" role="status">
            {t("payment.previewMissing")}
          </p>
        ) : null}

        {isCoverageShown && previewData !== null ? (
          <>
            <fieldset className="starts">
              <legend className="field-label">{t("payment.startsLegend")}</legend>
              {previewData.options.map((candidate) => (
                <label
                  key={candidate.start}
                  className={cx("start", !candidate.isAllowed && "start--disabled")}
                >
                  <input
                    type="radio"
                    name="payment-start"
                    value={candidate.start}
                    checked={option.start === candidate.start}
                    disabled={!candidate.isAllowed}
                    onChange={() => changeDraft({ start: candidate.start })}
                  />
                  <span className="start-text">
                    <span className="start-label">
                      {t("payment.startLabel", {
                        start: t(`payment.starts.${candidate.start}`),
                        date: formatLongDate(candidate.coversFrom, language),
                      })}
                    </span>
                    <span className="start-detail">
                      {candidate.isAllowed
                        ? t("payment.coversTo", {
                            date: withDatePreposition("al", candidate.coversTo, { language }),
                          })
                        : t("payment.wouldShorten")}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>

            <div className="coverage" role="status">
              <span className="field-label">{t("payment.paidThrough")}</span>
              <p className="change">
                <s className="old">{formatLongDate(subscription.paidThrough, language)}</s>
                <span className="arrow" aria-hidden="true">
                  →
                </span>
                <span className="sr-only">{t("payment.becomes")}</span>
                <strong className="new">{formatLongDate(option.coversTo, language)}</strong>
              </p>
              <p className="sentence">{coverageSentence(option, t, language)}</p>
            </div>
          </>
        ) : null}

        {isPauseCrossed && activePause !== null ? (
          <p className="pause-warning" role="alert">
            {t("payment.pauseWarning", {
              from: withDatePreposition("dal", activePause.startsOn, { language }),
              to: withDatePreposition("al", activePause.endsOn, { language }),
            })}
          </p>
        ) : null}

        <div className="methods">
          <span id={methodLabelId} className="field-label">
            {t("payment.method")}
          </span>
          <div className="method-list" role="group" aria-labelledby={methodLabelId}>
            {PAYMENT_METHODS.map((method) => (
              <button
                key={method}
                type="button"
                className="method"
                aria-pressed={draft.method === method}
                onClick={() => changeDraft({ method })}
              >
                {t(`payment.methods.${method}`)}
              </button>
            ))}
          </div>
          {errors.method !== undefined && draft.method === null ? (
            <p className="field-error" role="alert">
              {errors.method}
            </p>
          ) : null}
        </div>

        <div className="note">
          <label htmlFor={noteId} className="field-label">
            {t("payment.note")}
          </label>
          <textarea
            id={noteId}
            className="input-base"
            rows={2}
            maxLength={MAX_NOTE_LENGTH}
            placeholder={t("payment.notePlaceholder")}
            value={draft.note}
            onChange={(event) => changeDraft({ note: event.target.value })}
            aria-describedby={noteCountId}
          />
          <span id={noteCountId} className="note-count">
            {`${draft.note.length}/${MAX_NOTE_LENGTH}`}
          </span>
        </div>

        <footer className="footer">
          <Button variant="ghost" size="lg" onClick={onClose} disabled={record.isPending}>
            {t("payment.cancel")}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={record.isPending}
            disabled={!canSubmit}
          >
            {submitLabel}
          </Button>
        </footer>
      </form>
    </dialog>
  );
}
