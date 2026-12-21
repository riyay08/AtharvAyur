import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { useCheckInAnalyticsViewModel } from "../../viewmodels/useCheckInAnalyticsViewModel.js";
import { Glass } from "./PranaGlass.jsx";

const TOOLTIP_STYLE = {
  background: "#1F211C",
  border: "1px solid rgba(111,98,81,0.35)",
  borderRadius: 8,
};

/**
 * @param {{ userId?: string | null }} props
 */
export function PranaAnalytics({ userId }) {
  const vm = useCheckInAnalyticsViewModel({ userId: userId ?? null });
  const data = vm.series;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl text-[var(--ivory)]">Progress Analytics</h1>
        <span className="text-xs text-[var(--ivory)]/50">
          {vm.availableDays > 0
            ? `Showing your last ${vm.availableDays} logged day${vm.availableDays === 1 ? "" : "s"}`
            : "Log a few days to see your trends"}
        </span>
      </div>

      {vm.error ? <p role="status" className="text-sm text-amber-200/90">{vm.error}</p> : null}

      {vm.loading ? (
        <p className="text-sm text-[var(--ivory)]/45">Loading your trends…</p>
      ) : vm.availableDays === 0 ? (
        <Glass className="p-8 text-center">
          <p className="text-sm text-[var(--ivory)]/70">
            No check-ins logged yet this week. Head to the Daily Pulse to start tracking — your
            real trends will appear here.
          </p>
        </Glass>
      ) : (
        <>
          <Glass className="p-5">
            <h3 className="text-sm uppercase tracking-widest text-[var(--ivory)]/50 mb-4">Sleep &amp; Energy vs. Baseline</h3>
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(219,212,204,0.08)" />
                  <XAxis dataKey="date" stroke="rgba(237,234,229,0.45)" fontSize={11} />
                  <YAxis stroke="rgba(237,234,229,0.45)" fontSize={11} domain={[0, 100]} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Line type="monotone" dataKey="sleep" name="Sleep" stroke="#DBD4CC" strokeWidth={2} dot connectNulls={false} />
                  <Line type="monotone" dataKey="energy" name="Energy" stroke="#6F6251" strokeWidth={2} dot connectNulls={false} />
                  <Line type="monotone" dataKey="baseline" name="Baseline" stroke="#EDEAE5" strokeDasharray="4 4" strokeWidth={1.5} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Glass>

          <Glass className="p-5">
            <h3 className="text-sm uppercase tracking-widest text-[var(--ivory)]/50 mb-4">Digestion Score</h3>
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <ComposedChart data={data}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(219,212,204,0.08)" />
                  <XAxis dataKey="date" stroke="rgba(237,234,229,0.45)" fontSize={11} />
                  <YAxis stroke="rgba(237,234,229,0.45)" fontSize={11} domain={[0, 100]} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="digestion" name="Digestion" fill="#474237" radius={[4, 4, 0, 0]} />
                  <Line type="monotone" dataKey="baseline" name="Baseline" stroke="#DBD4CC" strokeDasharray="4 4" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </Glass>
        </>
      )}
    </div>
  );
}
