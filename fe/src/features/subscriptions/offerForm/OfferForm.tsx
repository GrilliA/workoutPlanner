import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { pickSupportedLanguage } from "@shared/i18n";
import {
  createCoachOffer,
  updateCoachOffer,
  useMutation,
  type ApiError,
  type Offer,
  type OfferPatch,
} from "@api";
import { Button } from "@components/button";
import { Input } from "@components/input";
import { Select } from "@components/select";
import { toast } from "@components/toast";
import {
  EMPTY_OFFER_DRAFT,
  draftFromOffer,
  offerChanges,
  validateOfferDraft,
  type OfferDraft,
  type OfferDraftErrors,
} from "../mappers/offerDraft";
import "./style.css";


type OfferFormProps = {
  /** The offer being edited, or null for a new one. */
  offer: Offer | null;
  onSaved: () => void;
  onCancel: () => void;
  onWriteError: (error: ApiError, fallback: string) => void;
};

export function OfferForm({ offer, onSaved, onCancel, onWriteError }: OfferFormProps) {
  const { t, i18n } = useTranslation("subscriptions");
  const language = pickSupportedLanguage([i18n.language]);
  const isEditing = offer !== null;
  const [draft, setDraft] = useState<OfferDraft>(() =>
    offer === null ? EMPTY_OFFER_DRAFT : draftFromOffer(offer, language),
  );
  const [errors, setErrors] = useState<OfferDraftErrors>({});

  const create = useMutation({
    mutationFn: createCoachOffer,
    onSuccess: () => {
      toast.success(t("offerForm.added"));
      setDraft(EMPTY_OFFER_DRAFT);
      onSaved();
    },
    onError: (error) => onWriteError(error, t("offerForm.addFailed")),
  });

  const update = useMutation({
    mutationFn: (variables: { offerId: number; patch: OfferPatch }) =>
      updateCoachOffer(variables.offerId, variables.patch),
    onSuccess: () => {
      toast.success(t("offerForm.updated"));
      onSaved();
    },
    onError: (error) => onWriteError(error, t("offerForm.saveFailed")),
  });

  const isSaving = create.isPending || update.isPending;

  const changeDraft = (changes: Partial<OfferDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = validateOfferDraft(draft, t);

    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setErrors({});

    if (offer === null) {
      create.mutate(result.value);
      return;
    }

    const patch = offerChanges(offer, result.value);
    const hasChanges = Object.keys(patch).length > 0;

    if (!hasChanges) {
      onCancel();
      return;
    }

    update.mutate({ offerId: offer.id, patch });
  };

  const title = isEditing ? t("offerForm.editTitle") : t("offerForm.newTitle");
  const submitLabel = isEditing ? t("offerForm.save") : t("offerForm.add");
  const periodUnitOptions = [
    { value: "month", label: t("offerForm.months") },
    { value: "week", label: t("offerForm.weeks") },
  ];
  const renewalOptions = [
    { value: "recurring", label: t("billing.recurring") },
    { value: "once", label: t("billing.oneOff") },
  ];

  return (
    <section className="offer-form" aria-labelledby="offer-form-title">
      <h2 id="offer-form-title" className="title">
        {title}
      </h2>
      {isEditing ? <p className="editing">{offer.name}</p> : null}

      <form className="fields" noValidate onSubmit={handleSubmit}>
        <div className="field-name">
          <Input
            id="offer-name"
            label={t("offerForm.name")}
            value={draft.name}
            onChange={(event) => changeDraft({ name: event.target.value })}
            placeholder={t("offerForm.namePlaceholder")}
            maxLength={100}
            error={errors.name}
            autoFocus={isEditing}
          />
        </div>

        <Input
          id="offer-price"
          label={t("offerForm.price")}
          inputMode="decimal"
          value={draft.priceText}
          onChange={(event) => changeDraft({ priceText: event.target.value })}
          placeholder="0"
          error={errors.price}
        />

        <div className="duration">
          <Input
            id="offer-period-count"
            label={t("offerForm.duration")}
            type="number"
            inputMode="numeric"
            min={1}
            max={52}
            step={1}
            value={draft.periodCountText}
            onChange={(event) => changeDraft({ periodCountText: event.target.value })}
            error={errors.periodCount}
          />
          <Select
            id="offer-period-unit"
            label={t("offerForm.unit")}
            value={draft.periodUnit}
            options={periodUnitOptions}
            onChange={(value) => changeDraft({ periodUnit: value === "week" ? "week" : "month" })}
          />
        </div>

        <Select
          id="offer-renewal"
          label={t("offerForm.renewal")}
          value={draft.isRecurring ? "recurring" : "once"}
          options={renewalOptions}
          onChange={(value) => changeDraft({ isRecurring: value === "recurring" })}
        />

        <div className="actions">
          {isEditing ? (
            <Button variant="ghost" onClick={onCancel} disabled={isSaving}>
              {t("offerForm.cancel")}
            </Button>
          ) : null}
          <Button type="submit" variant="primary" loading={isSaving}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </section>
  );
}
