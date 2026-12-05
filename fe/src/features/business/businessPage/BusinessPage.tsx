import { Link } from "wouter";
import { BusyRegion } from "@components/busyRegion";
import { PageHeader } from "@components/pageHeader";
import { SegmentedFilter } from "@pages/coach/segmentedFilter";
import { useCoachBusiness } from "../api/useCoachBusiness";
import { BUSINESS_RANGE_OPTIONS } from "../mappers/business";
import { BusinessSkeleton } from "../businessSkeleton";
import { CollectedChart } from "../collectedChart";
import { KpiTiles } from "../kpiTiles";
import { LostCard } from "../lostCard";
import { RenewalsCard } from "../renewalsCard";
import "@pages/coach/style.css";
import "./style.css";

export function BusinessPage() {
  const { view, range, isRefreshing, selectRange } = useCoachBusiness();
  const isEmpty = view !== undefined && view.isEmpty;
  const hasNumbers = view !== undefined && !view.isEmpty;

  return (
    <div className="business-page coach-page page-container page-container--wide">
      <PageHeader title="Business" subtitle="Entrate, incassi e clienti dal registro pagamenti" />

      {view === undefined ? <BusinessSkeleton /> : null}

      {isEmpty ? (
        <section className="coach-dashboard__empty">
          <h2>Ancora nessun abbonamento</h2>
          <p className="coach-empty">
            I numeri arrivano dal registro: crea l&apos;abbonamento di un cliente e segna i suoi
            pagamenti.
          </p>
          <div className="coach-dashboard__actions">
            <Link href="/clients" className="coach-btn-link coach-btn-link--primary">
              Vai ai clienti
            </Link>
            <Link href="/settings/offers" className="coach-link">
              Prepara il listino
            </Link>
          </div>
        </section>
      ) : null}

      {hasNumbers ? (
        <>
          <SegmentedFilter
            label="Periodo"
            options={BUSINESS_RANGE_OPTIONS}
            value={range}
            onChange={selectRange}
          />
          <BusyRegion busy={isRefreshing} label="Aggiornamento…">
            <KpiTiles items={view.kpis} />
            <CollectedChart model={view.chart} />
            <div className="cards">
              <RenewalsCard summary={view.renewals} />
              <LostCard summary={view.lost} />
            </div>
          </BusyRegion>
        </>
      ) : null}
    </div>
  );
}
