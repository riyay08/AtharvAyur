import { Activity, Bed, Check, Droplets, Flame, Zap } from "lucide-react";

import { dayLabel, normalizeYmd } from "../../models/checkinModel.js";
import { energyEnumToSlider, energySliderLabel, energySliderToEnum } from "../../models/pranaMetrics.js";
import { useDailyCheckInViewModel } from "../../viewmodels/useDailyCheckInViewModel.js";
import { useDailyTipViewModel } from "../../viewmodels/useDailyTipViewModel.js";
import { Glass, PF_BACKGROUNDS } from "./PranaGlass.jsx";

const SLEEP_OPTIONS = [
  { value: "heavy", label: "Heavy" },
  { value: "restless", label: "Restless" },
  { value: "refreshed", label: "Refreshed" },
];
const DIGESTION_OPTIONS = [
  { value: "bloated", label: "Bloated" },
  { value: "acidic", label: "Acidic" },
  { value: "calm", label: "Calm" },
];
const MOVEMENT_OPTIONS = [
  { value: "rest", label: "Rest" },
  { value: "light", label: "Light" },
  { value: "sweat", label: "Sweat" },
];

function ToggleGroup({ options, value, onChange }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`pf-tile-btn py-2.5 rounded-xl text-sm border ${
            value === opt.value
              ? "border-[var(--bronze)] bg-white/10 text-[var(--ivory)]"
              : "border-white/8 text-[var(--ivory)]/55 hover:bg-white/5"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/**
 * @param {{
 *   userId?: string | null,
 *   latitude?: number | null,
 *   longitude?: number | null,
 *   geoStatus?: string,
 * }} props
 */
export function PranaDailyPulse({ userId, latitude, longitude, geoStatus }) {
  const vm = useDailyCheckInViewModel({ userId: userId ?? null });
  const tip = useDailyTipViewModel({
    userId: userId ?? null,
    latitude,
    longitude,
    geoStatus: geoStatus ?? "pending",
  });

  const energy = energyEnumToSlider(vm.energyState);
  const logged = vm.message === "Saved.";
  const saving = vm.status === "loading";

  const tipText =
    tip.data?.tip_description ||
    tip.data?.tip_title ||
    "Sip warm water with a pinch of ginger before meals to kindle agni, your digestive fire.";

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-4xl text-[var(--ivory)]">The Daily Pulse</h1>
        <p className="text-sm text-[var(--ivory)]/50 mt-1">Under 15 seconds — tap a day, tap your state, done.</p>
      </div>

      {/* history picker — real 7-day window from GET /checkin/week */}
      <Glass className="p-4">
        {vm.weekLoading ? (
          <p className="text-sm text-[var(--ivory)]/45 py-3 text-center">Loading your week…</p>
        ) : (
          <div className="grid grid-cols-7 gap-2">
            {vm.stripDays.map((slot) => {
              const ymd = normalizeYmd(slot.check_in_date);
              const isSel = ymd === vm.selectedDate;
              const { weekday, dayNum } = dayLabel(ymd);
              return (
                <button
                  key={ymd}
                  type="button"
                  onClick={() => vm.selectDay(ymd)}
                  className={`pf-tile-btn flex flex-col items-center py-3 rounded-xl border ${
                    isSel ? "border-[var(--bronze)] bg-white/10" : "border-white/8 hover:bg-white/5"
                  }`}
                >
                  <span className="text-[10px] uppercase text-[var(--ivory)]/45">{weekday}</span>
                  <span className="text-lg font-display">{dayNum}</span>
                  {slot.record ? <span className="mt-1 w-1 h-1 rounded-full bg-[var(--bronze)]" /> : null}
                </button>
              );
            })}
          </div>
        )}
      </Glass>

      <Glass className="p-6 grid md:grid-cols-2 gap-6">
        <div>
          <h4 className="text-xs uppercase tracking-widest text-[var(--ivory)]/50 mb-2 flex items-center gap-2">
            <Bed className="w-3.5 h-3.5" /> Sleep
          </h4>
          <ToggleGroup options={SLEEP_OPTIONS} value={vm.sleepQuality} onChange={vm.setSleepQuality} />
        </div>
        <div>
          <h4 className="text-xs uppercase tracking-widest text-[var(--ivory)]/50 mb-2 flex items-center gap-2">
            <Flame className="w-3.5 h-3.5" /> Digestion
          </h4>
          <ToggleGroup options={DIGESTION_OPTIONS} value={vm.digestion} onChange={vm.setDigestion} />
        </div>

        <div className="md:col-span-2">
          <h4 className="text-xs uppercase tracking-widest text-[var(--ivory)]/50 mb-2 flex items-center gap-2">
            <Zap className="w-3.5 h-3.5" /> Energy — {energySliderLabel(energy)}
          </h4>
          <input
            type="range"
            min={0}
            max={100}
            value={energy}
            onChange={(e) => vm.setEnergyState(energySliderToEnum(Number(e.target.value)))}
            className="pf-range"
            aria-label="Energy state"
          />
          <div className="flex justify-between text-[11px] text-[var(--ivory)]/40 mt-1">
            <span>Wired</span><span>Grounded</span><span>Sluggish</span>
          </div>
        </div>

        <div>
          <h4 className="text-xs uppercase tracking-widest text-[var(--ivory)]/50 mb-2 flex items-center gap-2">
            <Activity className="w-3.5 h-3.5" /> Movement
          </h4>
          <ToggleGroup options={MOVEMENT_OPTIONS} value={vm.movement} onChange={vm.setMovement} />
        </div>

        <div>
          <h4 className="text-xs uppercase tracking-widest text-[var(--ivory)]/50 mb-2 flex items-center gap-2">
            <Droplets className="w-3.5 h-3.5" /> Hydration — {vm.water}/10 glasses
          </h4>
          <div className="flex gap-1.5 flex-wrap">
            {Array.from({ length: 10 }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => vm.setWater(i + 1 === vm.water ? i : i + 1)}
                className="w-7 h-7 rounded-full flex items-center justify-center transition-colors"
                style={{
                  background: i < vm.water ? "linear-gradient(160deg,#6F6251,#474237)" : "rgba(237,234,229,0.06)",
                }}
                aria-label={`${i + 1} glasses`}
              >
                <Droplets className={`w-3.5 h-3.5 ${i < vm.water ? "text-white" : "text-white/30"}`} />
              </button>
            ))}
          </div>
        </div>
      </Glass>

      {vm.message && !logged ? (
        <p role="status" className="text-sm text-amber-200/90">{vm.message}</p>
      ) : null}

      <div className="grid md:grid-cols-2 gap-5">
        <button
          type="button"
          onClick={vm.submit}
          disabled={saving || !userId}
          className="pf-log-btn py-4 rounded-2xl text-[var(--ivory)] font-medium tracking-wide w-full min-h-[56px]"
        >
          <span className="pf-log-btn__bg" style={{ background: PF_BACKGROUNDS.logBtn }} aria-hidden="true" />
          <span className="pf-log-btn__scrim" aria-hidden="true" />
          <span className="pf-log-btn__label flex items-center justify-center gap-2">
            {saving ? (
              "Saving…"
            ) : logged ? (
              <>
                <Check className="w-4 h-4" /> Logged
              </>
            ) : (
              "Log check-in"
            )}
          </span>
        </button>
        <div className="pf-tip-block min-h-[56px]">
          <div className="pf-tip-block__bg" style={{ background: PF_BACKGROUNDS.tip }} aria-hidden="true" />
          <div className="pf-tip-block__scrim" aria-hidden="true" />
          <div className="pf-tip-block__content">
            <p className="text-[10px] uppercase tracking-widest text-[var(--timberwolf)] mb-1">
              {tip.data?.tip_title ? tip.data.tip_title : "Ayurvedic Tip of the Day"}
            </p>
            <p className="text-sm text-[var(--ivory)]/90 font-display italic">
              {tip.loading ? "Reading your local conditions…" : tipText}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
