import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { pickSupportedLanguage } from "@shared/i18n";
import {
  saveCoachClientSubscription,
  useMutation,
  type ApiError,
  type Offer,
  type Pause,
  type Payment,
  type Subscription,
  type SubscriptionDetail,
  type SubscriptionInput,
} from "@api";
import { Button } from "@components/button";
import { Input } from "@components/input";
import { Select } from "@components/select";
import { toast } from "@components/toast";
import {
  doesChangeAdvanceRevision,
  draftFromSubscription,
  draftPaidThrough,
  draftPriceText,
  draftWithOffer,
  hasUndoableChange,
  newSubscriptionDraft,
  offerChoices,
  subscriptionChanges,
  subscriptionInputForCreation,
  validateSubscriptionDraft,
  type SubscriptionDraft,
  type SubscriptionDraftErrors,
} from "../mappers/subscriptionDraft";
import { offerLabel } from "../mappers/subscriptionSummary";
import "./style.css";

type SubscriptionFormProps = {
  athleteId: number;
  /** undefined while the price list loads or after it failed. */
  offers: Offer[] | undefined;
  /** The stored subscription when editing, null when creating. */
  saved: Subscription | null;
  payments: Payment[] | undefined;
  activePause: Pause | null;
  today: string;
  onSaved: (detail: SubscriptionDetail) => void;
  onCancel: () => void;
  onWriteError: (error: ApiError, fallback: string) => void;
};

export function SubscriptionForm({
  athleteId,
  offers,
  saved,
  payments,
  activePause,
  today,
  onSaved,
  onCancel,
  onWriteError,
}: SubscriptionFormProps) {
  const { t, i18n } = useTranslation("subscriptions");
  const language = pickSupportedLanguage([i18n.language]);
  const isEditing = saved !== null;
  const [draft, setDraft] = useState<SubscriptionDraft>(() =>
    saved === null ? newSubscriptionDraft(today) : draftFromSubscription(saved, language),
  );
  const [errors, setErrors] = useState<SubscriptionDraftErrors>({});

  const save = useMutation({
    mutationFn: (input: SubscriptionInput) => saveCoachClientSubscription(athleteId, input),
    onSuccess: (detail) => {
      toast.success(isEditing ? t("subscriptionForm.updated") : t("subscriptionForm.created"));
      onSaved(detail);
    },
    onError: (error) => onWriteError(error, t("subscriptionForm.saveFailed")),
  });

  const offerList = offers ?? [];
  const offerOptions = offerChoices(offerList, saved?.offerId ?? null).map((offer) => ({
    value: String(offer.id),
    label: offerLabel(offer, t),
  }));
  const validation = validateSubscriptionDraft(draft, offerList, saved, t);
  const pendingChanges = saved !== null && validation.ok ? subscriptionChanges(saved, validation.value) : {};
  const isRevisionWarningShown =
    saved !== null &&
    doesChangeAdvanceRevision(saved, pendingChanges, offerList) &&
    hasUndoableChange(payments, activePause);

  const changeDraft = (changes: Partial<SubscriptionDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});

    if (saved === null) {
      save.mutate(subscriptionInputForCreation(validation.value));
      return;
    }

    const hasChanges = Object.keys(pendingChanges).length > 0;

    if (!hasChanges) {
      onCancel();
      return;
    }

    save.mutate(pendingChanges);
  };

  const title = isEditing ? t("subscriptionForm.editTitle") : t("subscriptionForm.newTitle");
  const submitLabel = isEditing ? t("subscriptionForm.save") : t("subscriptionForm.create");
  const offerPlaceholder =
    offers === undefined
      ? t("subscriptionForm.offersUnavailable")
      : t("subscriptionForm.offerPlaceholder");

  return (
    <section className="subscription-form" aria-labelledby="subscription-form-title">
      <h2 id="subscription-form-title" className="title">
        {title}
      </h2>

      <form className="fields" noValidate onSubmit={handleSubmit}>
        <Select
          id="subscription-offer"
          label={t("subscriptionForm.offer")}
          value={draft.offerId}
          options={offerOptions}
          placeholder={offerPlaceholder}
          onChange={(offerId) => setDraft((current) => draftWithOffer(current, offerId))}
          required={!isEditing}
          error={errors.offerId}
        />

        <Input
          id="subscription-price"
          label={t("subscriptionForm.agreedPrice")}
          inputMode="decimal"
          value={draftPriceText(draft, offerList, language)}
          onChange={(event) => changeDraft({ priceText: event.target.value })}
          error={errors.price}
        />

        <Input
          id="subscription-started-on"
          label={t("subscriptionForm.startedOn")}
          type="date"
          value={draft.startedOn}
          onChange={(event) => changeDraft({ startedOn: event.target.value })}
          error={errors.startedOn}
        />

        {isEditing ? (
          <Input
            id="subscription-paid-through"
            label={t("subscriptionForm.paidThrough")}
            type="date"
            value={saved.paidThrough}
            readOnly
            helper={t("subscriptionForm.paidThroughFixedHelper")}
            error={errors.paidThrough}
          />
        ) : (
          <Input
            id="subscription-paid-through"
            label={t("subscriptionForm.paidThrough")}
            type="date"
            min={draft.startedOn}
            value={draftPaidThrough(draft)}
            onChange={(event) => changeDraft({ paidThrough: event.target.value })}
            helper={t("subscriptionForm.paidThroughHelper")}
            error={errors.paidThrough}
          />
        )}

        {isRevisionWarningShown ? (
          <p className="warning" role="alert">
            {t("subscriptionForm.revisionWarning")}
          </p>
        ) : null}

        <div className="actions">
          <Button variant="ghost" onClick={onCancel} disabled={save.isPending}>
            {t("subscriptionForm.cancel")}
          </Button>
          <Button type="submit" variant="primary" loading={save.isPending}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </section>
  );
}
