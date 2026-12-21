import { useCallback, useEffect, useMemo, useState } from "react";

import { localYmd } from "../models/checkinModel.js";
import { checkinWeekToSeries } from "../models/pranaMetrics.js";
import { getCheckInWeek as getCheckInWeekApi } from "../services/checkinService.js";

/**
 * ViewModel for the Progress Analytics panel.
 *
 * Wraps the existing `getCheckInWeek` service (7 days is all the backend
 * currently stores) and maps it into recharts-ready series from REAL logged
 * data — no random values. The wider ranges (30/90/180) are surfaced by the
 * view but honestly labelled as limited to available data.
 *
 * @param {{ userId: string | null, getCheckInWeek?: typeof getCheckInWeekApi }} params
 */
export function useCheckInAnalyticsViewModel({
  userId,
  getCheckInWeek = getCheckInWeekApi,
}) {
  const [weekData, setWeekData] = useState(/** @type {any} */ (null));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(/** @type {string | null} */ (null));

  const load = useCallback(async () => {
    if (!userId) {
      setWeekData(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setWeekData(await getCheckInWeek(localYmd()));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load analytics.");
      setWeekData(null);
    } finally {
      setLoading(false);
    }
  }, [userId, getCheckInWeek]);

  useEffect(() => {
    load();
  }, [load]);

  const series = useMemo(() => checkinWeekToSeries(weekData?.days), [weekData]);
  const availableDays = useMemo(
    () => series.filter((p) => p.sleep != null).length,
    [series]
  );

  return { series, availableDays, loading, error, refetch: load };
}
