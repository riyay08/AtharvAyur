import { useMemo, useState } from "react";
import { Check, ChevronDown, Leaf, Loader2 } from "lucide-react";

import { isEnvelope, pillarTasks, resolveTodayDay } from "../../models/planShape.js";
import { putPlanTask } from "../../services/planService.js";
import { useWeeklyPlanViewModel } from "../../viewmodels/useWeeklyPlanViewModel.js";
import { Glass } from "./PranaGlass.jsx";

function RegimenRow({ item, busy, onToggle, expanded, onExpand }) {
  return (
    <Glass className="overflow-hidden">
      <div className="flex items-center gap-4 p-4">
        <button
          type="button"
          onClick={onToggle}
          disabled={busy}
          className={`w-6 h-6 rounded-full border flex-shrink-0 flex items-center justify-center ${
            item.done ? "bg-[var(--bronze)] border-[var(--bronze)]" : "border-white/25"
          }`}
          aria-pressed={item.done}
          aria-label={item.done ? "Mark not done" : "Mark done"}
        >
          {busy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EDEAE5]" />
          ) : item.done ? (
            <Check className="w-3.5 h-3.5 text-[#EDEAE5]" />
          ) : null}
        </button>
        <div className="min-w-0 flex-1">
          <p className={`text-sm ${item.done ? "line-through text-[var(--ivory)]/40" : "text-[var(--ivory)]/90"}`}>
            {item.title}
          </p>
          <p className="text-xs text-[var(--ivory)]/45">{item.pillar}</p>
        </div>
        {item.reason ? (
          <button type="button" onClick={onExpand} className="p-2 rounded-lg hover:bg-white/5 flex-shrink-0">
            <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`} />
          </button>
        ) : null}
      </div>
      {expanded && item.reason ? (
        <div className="pf-slide-down px-4 pb-4 pl-14">
          <p className="text-sm text-[var(--ivory)]/70 leading-relaxed border-t border-white/8 pt-3">{item.reason}</p>
        </div>
      ) : null}
    </Glass>
  );
}

/**
 * @param {{ userId?: string | null }} props
 */
export function PranaRegimen({ userId }) {
  const vm = useWeeklyPlanViewModel({ userId: userId ?? null });
  const [expanded, setExpanded] = useState(/** @type {string | null} */ (null));
  const [busyKey, setBusyKey] = useState(/** @type {string | null} */ (null));

  const { rows, dayIndex } = useMemo(() => {
    const plan = vm.plan;
    if (!plan || !isEnvelope(plan.tasks)) return { rows: [], dayIndex: null };
    const { day, dayIndex: di } = resolveTodayDay(plan.tasks, vm.weekDayIndex);
    if (!day?.pillars) return { rows: [], dayIndex: di };
    const out = [];
    for (const pillar of Object.keys(day.pillars)) {
      for (const task of pillarTasks(day, pillar)) {
        out.push({
          key: `${pillar}-${task.id}`,
          pillar,
          taskId: task.id,
          title: task.task,
          reason: task.context_reason,
          done: Boolean(task.completed),
        });
      }
    }
    return { rows: out, dayIndex: di };
  }, [vm.plan, vm.weekDayIndex]);

  async function toggle(row) {
    if (!userId || dayIndex == null || !vm.plan?.id || busyKey) return;
    setBusyKey(row.key);
    try {
      const updated = await putPlanTask({
        plan_id: vm.plan.id,
        day_index: dayIndex,
        pillar: /** @type {any} */ (row.pillar),
        task_id: row.taskId,
        completed: !row.done,
      });
      vm.setPlan(updated);
    } catch (e) {
      vm.setError(e instanceof Error ? e.message : "Could not update task.");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-[var(--ivory)]">My Regimen</h1>
          <p className="text-sm text-[var(--ivory)]/50">Today's therapies and practices, in order.</p>
        </div>
        <button
          type="button"
          onClick={vm.generate}
          disabled={vm.genLoading || !userId}
          className="pf-tile-btn flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm liquid-glass text-[var(--ivory)]/90 hover:bg-white/10 disabled:opacity-60"
        >
          {vm.genLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Leaf className="w-4 h-4 text-[var(--bronze)]" />}
          {vm.plan ? "Regenerate plan" : "Generate plan"}
        </button>
      </div>

      {vm.error ? <p role="status" className="text-sm text-amber-200/90">{vm.error}</p> : null}

      {vm.loading ? (
        <p className="text-sm text-[var(--ivory)]/45">Loading your regimen…</p>
      ) : rows.length === 0 ? (
        <Glass className="p-6 text-center">
          <p className="text-sm text-[var(--ivory)]/70">
            No plan for today yet. Tap <span className="text-[var(--bronze)]">Generate plan</span> to build your weekly regimen.
          </p>
        </Glass>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <RegimenRow
              key={row.key}
              item={row}
              busy={busyKey === row.key}
              onToggle={() => toggle(row)}
              expanded={expanded === row.key}
              onExpand={() => setExpanded(expanded === row.key ? null : row.key)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
