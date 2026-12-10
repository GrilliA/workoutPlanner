import { useTranslation } from "react-i18next";
import { pickSupportedLanguage } from "@shared/i18n";
import type { Offer } from "@api";
import { formatDuration, formatRenewalKind } from "@utils/billingPeriod";
import { formatEuros } from "@utils/money";
import "./style.css";

type OfferTableProps = {
  caption: string;
  offers: Offer[];
  editingOfferId: number | undefined;
  /** The offer whose archive toggle is in flight; every toggle waits for it. */
  togglingOfferId: number | undefined;
  onEdit: (offer: Offer) => void;
  onToggleArchive: (offer: Offer) => void;
};

export function OfferTable({
  caption,
  offers,
  editingOfferId,
  togglingOfferId,
  onEdit,
  onToggleArchive,
}: OfferTableProps) {
  const { t, i18n } = useTranslation("subscriptions");
  const language = pickSupportedLanguage([i18n.language]);
  const isArchiving = togglingOfferId !== undefined;

  return (
    <div className="offer-table">
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t("offerTable.offer")}</th>
            <th scope="col">{t("offerTable.price")}</th>
            <th scope="col">{t("offerTable.duration")}</th>
            <th scope="col">{t("offerTable.renewal")}</th>
            <th scope="col">
              <span className="sr-only">{t("offerTable.actions")}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {offers.map((offer) => {
            const isArchived = offer.archivedAt !== null;
            const toggleLabel = isArchived ? t("offerTable.restore") : t("offerTable.archive");
            const isToggling = togglingOfferId === offer.id;

            return (
              <tr key={offer.id}>
                <th scope="row" className="name">
                  {offer.name}
                </th>
                <td data-label={t("offerTable.price")} className="number">
                  {formatEuros(offer.priceCents, language)}
                </td>
                <td data-label={t("offerTable.duration")}>{formatDuration(offer, t)}</td>
                <td data-label={t("offerTable.renewal")}>{formatRenewalKind(offer.isRecurring, t)}</td>
                <td className="actions">
                  <button
                    type="button"
                    className="action"
                    onClick={() => onEdit(offer)}
                    disabled={editingOfferId === offer.id}
                    aria-label={t("offerTable.editNamed", { name: offer.name })}
                  >
                    {t("offerTable.edit")}
                  </button>
                  <button
                    type="button"
                    className="action"
                    onClick={() => onToggleArchive(offer)}
                    disabled={isArchiving}
                    aria-busy={isToggling || undefined}
                    aria-label={t("offerTable.toggleNamed", { action: toggleLabel, name: offer.name })}
                  >
                    {isToggling ? t("offerTable.toggling", { action: toggleLabel }) : toggleLabel}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
