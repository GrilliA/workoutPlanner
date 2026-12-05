import { Link } from "wouter";
import { BusyRegion } from "@components/busyRegion";
import { PageHeader } from "@components/pageHeader";
import { AlertsTable } from "../alertstable";
import { AnalyticsSkeleton } from "../analyticsskeleton";
import { KpiGrid } from "../kpigrid";
import { PeriodFilter } from "../periodfilter";
import { useCoachAnalytics } from "../api/useCoachAnalytics";
import { WeeklyChart } from "../weeklychart";
import "@pages/coach/style.css";
import "./style.css";

export function AnalyticsPage() {
  const { view, range, isRefreshing, selectRange } = useCoachAnalytics();
  const isEmpty = view !== undefined && view.isEmpty;
  const hasNumbers = view !== undefined && !view.isEmpty;

  return (
    <div className="coach-page page-container page-container--wide analytics-page">
      <PageHeader
        title="Analisi"
        subtitle={
          view === undefined
            ? "Monitoraggio attività e segnali del portafoglio"
            : view.periodLabel
        }
      />

      <PeriodFilter value={range} onChange={selectRange} />

      {view === undefined ? <AnalyticsSkeleton /> : null}

      {isEmpty ? (
        <section className="analytics-page__empty">
          <h2>Nessun cliente collegato</h2>
          <p className="coach-empty">
            Invita il primo atleta per iniziare a monitorare sessioni, attività e segnali
            operativi.
          </p>
          <div className="coach-page__actions">
            <Link
              href="/clients/new"
              className="coach-btn-link coach-btn-link--primary"
            >
              Invita cliente
            </Link>
          </div>
        </section>
      ) : null}

      {hasNumbers ? (
        <BusyRegion busy={isRefreshing} label="Aggiornamento…">
          <KpiGrid items={view.kpis} />
          <WeeklyChart model={view.weeklyChart} />
          <AlertsTable rows={view.alertRows} />
        </BusyRegion>
      ) : null}
    </div>
  );
}
