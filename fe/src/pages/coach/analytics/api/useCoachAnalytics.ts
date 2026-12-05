import { useState } from "react";
import { ApiError, getCoachAnalyticsOverview, useQuery, type StatsRange } from "@api";
import { toast } from "@components/toast";
import { rangeFilterState, type RangeRequest } from "@utils/rangeRequest";
import { mapCoachAnalytics } from "../mappers/mapCoachAnalytics";

const LOAD_ERROR = "Impossibile caricare le analisi";

/**
 * The page read of Analisi and its period. The first failed read shows the page error;
 * a failed period change keeps the numbers on screen, puts the filter back on their period
 * and toasts (same rule as Business).
 */
export function useCoachAnalytics() {
  const [requested, setRequested] = useState<RangeRequest<StatsRange>>({ range: "4w", id: 0 });
  const [failedRequestId, setFailedRequestId] = useState<number | null>(null);

  const { data } = useQuery({
    queryKey: [requested.id],
    queryFn: async ({ signal }) => {
      const overview = await getCoachAnalyticsOverview(requested.range, { signal });
      return { view: mapCoachAnalytics(overview), loaded: { range: overview.range, id: requested.id } };
    },
    keepPreviousData: true,
    throwOnError: (_error, current) => current === undefined,
    onError: (error) => {
      setFailedRequestId(requested.id);
      toast.error(ApiError.messageFrom(error, LOAD_ERROR));
    },
  });

  const { selectedRange, isRefreshing } = rangeFilterState({
    requested,
    loaded: data?.loaded,
    failedRequestId,
  });

  const selectRange = (range: StatsRange) => {
    if (range === selectedRange) {
      return;
    }

    setRequested((current) => ({ range, id: current.id + 1 }));
  };

  return { view: data?.view, range: selectedRange, isRefreshing, selectRange };
}
