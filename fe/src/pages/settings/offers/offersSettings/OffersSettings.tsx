import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ApiError, getCoachOffers, updateCoachOffer, useMutation, useQuery, type Offer } from "@api";
import { Skeleton } from "@components/skeleton";
import { toast } from "@components/toast";
import { SettingsTabs } from "../../settingsTabs";
import { OfferForm, OfferTable } from "@features/subscriptions";
import "./style.css";

export function OffersSettings() {
  const { t } = useTranslation("subscriptions");
  // Every write reloads the list, so the order stays the one of the API.
  const [reloadCount, setReloadCount] = useState(0);
  const [editingOffer, setEditingOffer] = useState<Offer | null>(null);

  const { data: offers } = useQuery({
    queryKey: [reloadCount],
    queryFn: ({ signal }) => getCoachOffers({ signal }),
    keepPreviousData: true,
  });

  const reload = () => setReloadCount((count) => count + 1);

  const reportWriteError = (error: ApiError, fallback: string) => {
    toast.error(ApiError.messageFrom(error, fallback));

    if (error.status === 404) {
      setEditingOffer(null);
      reload();
    }
  };

  const toggleArchive = useMutation({
    mutationFn: (offer: Offer) =>
      updateCoachOffer(offer.id, { archived: offer.archivedAt === null }),
    onSuccess: (updated) => {
      const message = updated.archivedAt === null ? t("offers.restored") : t("offers.archived");
      toast.success(message);
      reload();
    },
    onError: (error) => reportWriteError(error, t("offers.archiveFailed")),
  });

  const handleSaved = () => {
    setEditingOffer(null);
    reload();
  };

  const togglingOfferId = toggleArchive.isPending ? toggleArchive.variables?.id : undefined;
  const activeOffers = (offers ?? []).filter((offer) => offer.archivedAt === null);
  const archivedOffers = (offers ?? []).filter((offer) => offer.archivedAt !== null);
  const tableProps = {
    editingOfferId: editingOffer?.id,
    togglingOfferId,
    onEdit: setEditingOffer,
    onToggleArchive: toggleArchive.mutate,
  };

  return (
    <div className="offers-settings page-container">
      <header className="header">
        <p className="eyebrow">{t("offers.eyebrow")}</p>
        <h1 className="title">{t("offers.title")}</h1>
      </header>

      <SettingsTabs activeTab="offers" />

      <section className="offers" aria-labelledby="offers-title">
        <div className="offers-intro">
          <h2 id="offers-title" className="section-title">
            {t("offers.sectionTitle")}
          </h2>
          <p className="note">{t("offers.note")}</p>
        </div>

        {offers === undefined ? (
          <div className="offers-skeleton" role="status">
            <span className="sr-only">{t("offers.loading")}</span>
            <Skeleton height="3rem" />
            <Skeleton height="3rem" />
            <Skeleton height="3rem" />
          </div>
        ) : null}

        {offers !== undefined && offers.length === 0 ? (
          <p className="empty">{t("offers.none")}</p>
        ) : null}

        {activeOffers.length > 0 ? (
          <OfferTable caption={t("offers.activeCaption")} offers={activeOffers} {...tableProps} />
        ) : null}

        {archivedOffers.length > 0 ? (
          <div className="archived">
            <h3 className="archived-title">{t("offers.archivedTitle")}</h3>
            <OfferTable caption={t("offers.archivedCaption")} offers={archivedOffers} {...tableProps} />
          </div>
        ) : null}
      </section>

      <OfferForm
        key={editingOffer?.id ?? "new"}
        offer={editingOffer}
        onSaved={handleSaved}
        onCancel={() => setEditingOffer(null)}
        onWriteError={reportWriteError}
      />
    </div>
  );
}
