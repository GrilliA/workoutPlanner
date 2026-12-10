import { useTranslation } from "react-i18next";
import { pickSupportedLanguage } from "@shared/i18n";
import type { Offer, Payment, SubscriptionDetail } from "@api";
import { formatEveryPeriod, formatRenewalSchedule } from "@utils/billingPeriod";
import { formatEuros } from "@utils/money";
import { formatLongDate } from "@utils/romeCalendar";
import {
  formatDaysLeft,
  formatMonthCount,
  formatOfferName,
  formatSubscriptionStatus,
  monthsSince,
  totalPaidCents,
} from "../mappers/subscriptionSummary";
import "./style.css";

type SubscriptionCardProps = {
  detail: SubscriptionDetail;
  /** undefined when the price list did not load. */
  offers: Offer[] | undefined;
  /** undefined when the payments did not load: the total is left out. */
  payments: Payment[] | undefined;
  today: string;
  onEdit: () => void;
};

export function SubscriptionCard({ detail, offers, payments, today, onEdit }: SubscriptionCardProps) {
  const { t, i18n } = useTranslation("subscriptions");
  const language = pickSupportedLanguage([i18n.language]);
  const { subscription, state } = detail;
  const listOffer = offers?.find((offer) => offer.id === subscription.offerId);
  const agreedPrice = t("card.agreedPriceValue", {
    price: formatEuros(subscription.agreedPriceCents, language),
    every: formatEveryPeriod(subscription, t),
  });
  const clientMonths = formatMonthCount(monthsSince(subscription.startedOn, today), t);
  const totalPaid = payments === undefined ? null : formatEuros(totalPaidCents(payments), language);
  const clientSince =
    totalPaid === null
      ? clientMonths
      : t("card.clientSinceWithTotal", { months: clientMonths, total: totalPaid });

  return (
    <section className="subscription-card" aria-labelledby="subscription-card-title">
      <div className="head">
        <h2 id="subscription-card-title" className="title">
          {t("card.title")}
        </h2>
        <button type="button" className="edit" onClick={onEdit}>
          {t("card.edit")}
        </button>
      </div>

      <div className="paid-through">
        <span className="label">{t("card.paidThrough")}</span>
        <span className="date">{formatLongDate(subscription.paidThrough, language)}</span>
        <span className="days-left">{formatDaysLeft(state.daysLeft, t)}</span>
        <span className={`status status--${state.status}`}>{formatSubscriptionStatus(state, t, language)}</span>
      </div>

      <dl className="terms">
        <div className="term">
          <dt>{t("card.offer")}</dt>
          <dd>{formatOfferName(subscription.offerId, offers, t)}</dd>
        </div>
        <div className="term">
          <dt>{t("card.agreedPrice")}</dt>
          <dd className="number">{agreedPrice}</dd>
          {listOffer !== undefined ? (
            <dd className="secondary">
              {t("card.listPrice", { price: formatEuros(listOffer.priceCents, language) })}
            </dd>
          ) : null}
        </div>
        <div className="term">
          <dt>{t("card.renewal")}</dt>
          <dd>{formatRenewalSchedule(subscription, t)}</dd>
        </div>
        <div className="term">
          <dt>{t("card.clientSince")}</dt>
          <dd>{formatLongDate(subscription.startedOn, language)}</dd>
          <dd className="secondary">{clientSince}</dd>
        </div>
      </dl>
    </section>
  );
}
