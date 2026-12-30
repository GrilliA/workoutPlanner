import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { Button } from "@components/button";
import "./style.css";

type SubscriptionEmptyProps = {
  clientName: string;
  /** false once the price list loaded with no active offer; true while unknown. */
  hasActiveOffers: boolean;
  onCreate: () => void;
};

export function SubscriptionEmpty({ clientName, hasActiveOffers, onCreate }: SubscriptionEmptyProps) {
  const { t } = useTranslation("subscriptions");

  return (
    <section className="subscription-empty" aria-labelledby="subscription-empty-title">
      <h2 id="subscription-empty-title" className="title">
        {t("empty.title")}
      </h2>
      <p className="message">{t("empty.message", { clientName })}</p>
      {hasActiveOffers ? (
        <Button variant="primary" onClick={onCreate}>
          {t("empty.create")}
        </Button>
      ) : (
        <Link href="/settings/offers" className="offers-link">
          {t("empty.createOfferFirst")}
        </Link>
      )}
    </section>
  );
}
