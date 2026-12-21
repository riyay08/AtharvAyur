import { Activity, Calendar, Droplets, Moon, Sparkles } from "lucide-react";

import { extractDominantDosha } from "../../models/wellnessDashboard.js";
import {
  biometricPulse,
  deriveInsight,
  doshaPercents,
  extractDoshaScores,
} from "../../models/pranaMetrics.js";
import {
  dayIndexForToday,
  isEnvelope,
  pillarTasks,
  resolveTodayDay,
} from "../../models/planShape.js";
import { useAuthContext } from "../../viewmodels/AuthContext.js";
import { useWellnessDashboard } from "../../viewmodels/useWellnessDashboard.js";
import { DoshaCompass } from "./DoshaCompass.jsx";
import { PanelGlass } from "./PranaGlass.jsx";

function ProgressBar({ value, color }) {
  return (
    <div className="w-full h-1.5 rounded-full bg-white/8 overflow-hidden">
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${value}%`, background: color }} />
    </div>
  );
}

/** Flatten today's plan into a simple schedule list. */
function todaysScheduleFrom(plan) {
  if (!plan || !isEnvelope(plan.tasks)) return [];
  const idx = plan.start_date ? dayIndexForToday(String(plan.start_date)) : null;
  const { day } = resolveTodayDay(plan.tasks, idx);
  if (!day?.pillars) return [];
  const rows = [];
  for (const pillar of Object.keys(day.pillars)) {
    for (const task of pillarTasks(day, pillar)) {
      rows.push({ id: `${pillar}-${task.id}`, title: task.task, type: pillar, done: task.completed });
    }
  }
  return rows;
}

/**
 * @param {{ userId?: string | null }} props
 */
export function PranaDashboard({ userId }) {
  const { me, loading } = useWellnessDashboard(userId);
  const auth = useAuthContext();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";
  const name = auth.user?.display_name || "friend";

  const dominant = me?.health_profile ? extractDominantDosha(me.health_profile) : null;
  const rawScores = me?.health_profile ? extractDoshaScores(me.health_profile) : null;
  const dosha = rawScores ? doshaPercents(rawScores) : { vata: 34, pitta: 33, kapha: 33 };

  const latest = me?.latest_checkin ?? null;
  const insight = deriveInsight(dominant, latest);
  const pulse = biometricPulse(latest);
  const schedule = todaysScheduleFrom(me?.active_weekly_plan);

  const biometrics = [
    { icon: Moon, label: "Sleep Quality", value: pulse.sleep, color: "linear-gradient(90deg,#474237,#DBD4CC)" },
    { icon: Droplets, label: "Hydration", value: pulse.hydration, color: "linear-gradient(90deg,#1F211C,#6F6251)" },
    { icon: Activity, label: "Activity", value: pulse.activity, color: "linear-gradient(90deg,#474237,#6F6251)" },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-8 space-y-6">
      <div>
        <h1 className="font-display text-4xl md:text-5xl text-[var(--ivory)]">
          {greeting}, {name}
        </h1>
        <div className="mt-3 inline-flex items-start gap-2 px-3 py-2 rounded-full liquid-glass liquid-glass-glow text-xs max-w-xl">
          <Sparkles className="w-3.5 h-3.5 text-[var(--bronze)] mt-0.5 flex-shrink-0" />
          <span className="text-[var(--ivory)]/85">
            {loading ? "Reading today's balance…" : insight}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <PanelGlass className="lg:col-span-2 min-h-[380px]" innerClassName="p-6 flex flex-col min-h-[380px]">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-display text-2xl text-[var(--bronze)]">Real-Time Dosha Balance</h2>
            <span className="text-[10px] uppercase tracking-widest text-[var(--ivory)]/40">
              {rawScores ? "from your assessment" : "complete your assessment"}
            </span>
          </div>
          <div className="flex-1 rounded-xl bg-black/25 flex items-center justify-center">
            <DoshaCompass {...dosha} />
          </div>
        </PanelGlass>

        <div className="flex flex-col gap-5">
          <PanelGlass innerClassName="p-5">
            <h3 className="text-sm uppercase tracking-widest text-[var(--ivory)]/50 mb-4">Biometric Pulse</h3>
            <div className="space-y-4">
              {biometrics.map((b) => (
                <div key={b.label}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="flex items-center gap-2 text-sm text-[var(--ivory)]/85">
                      <b.icon className="w-4 h-4 text-[var(--bronze)]" /> {b.label}
                    </span>
                    <span className="text-sm text-[var(--ivory)]/60">{b.value}%</span>
                  </div>
                  <ProgressBar value={b.value} color={b.color} />
                </div>
              ))}
            </div>
            {!latest ? (
              <p className="mt-4 text-xs text-[var(--ivory)]/45">Log today's Daily Pulse to populate these.</p>
            ) : null}
          </PanelGlass>

          <PanelGlass innerClassName="p-5 flex flex-col flex-1">
            <h3 className="text-sm uppercase tracking-widest text-[var(--ivory)]/50 mb-3 flex items-center gap-2">
              <Calendar className="w-4 h-4" /> Today's Schedule
            </h3>
            <div className="space-y-2 max-h-56 overflow-y-auto pf-scrollbar pr-1">
              {schedule.length === 0 ? (
                <p className="text-sm text-[var(--ivory)]/45">
                  No plan yet — generate your weekly regimen to see today's therapies here.
                </p>
              ) : (
                schedule.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-black/20">
                    <div className="w-8 h-8 rounded-full bg-black/25 flex items-center justify-center flex-shrink-0">
                      <Activity className="w-4 h-4 text-[var(--bronze)]" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-sm truncate ${s.done ? "line-through text-[var(--ivory)]/40" : "text-[var(--ivory)]/90"}`}>
                        {s.title}
                      </p>
                      <p className="text-xs text-[var(--ivory)]/45">{s.type}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </PanelGlass>
        </div>
      </div>
    </div>
  );
}
