/**
 * Pure helpers for the PranaFlow hub. No React, no I/O.
 *
 * These translate the real backend shapes (GET /profile/me, GET /checkin/week)
 * into the display values the PranaFlow views expect, and map the PranaFlow
 * energy slider back onto the backend `energy_state` enum. Keeping this logic
 * here means the views stay dumb and the existing ViewModels stay untouched.
 */

import { normalizeYmd } from "./checkinModel.js";

/* ----------------------------- Dosha balance ------------------------------ */

/**
 * Pull the raw per-dosha counts stored at
 * `health_profile.conditions.prakriti_quiz.dosha_distribution`.
 *
 * @param {unknown} healthProfile - API health_profile object or null
 * @returns {{ vata: number, pitta: number, kapha: number } | null}
 */
export function extractDoshaScores(healthProfile) {
  const c = /** @type {any} */ (healthProfile)?.conditions;
  if (!c || typeof c !== "object" || Array.isArray(c)) return null;
  const dist = c.prakriti_quiz?.dosha_distribution;
  if (!dist || typeof dist !== "object") return null;
  const vata = Number(dist.vata);
  const pitta = Number(dist.pitta);
  const kapha = Number(dist.kapha);
  if (![vata, pitta, kapha].every((n) => Number.isFinite(n))) return null;
  if (vata + pitta + kapha <= 0) return null;
  return { vata, pitta, kapha };
}

/**
 * Normalize raw dosha counts into integer percentages that sum to ~100.
 * @param {{ vata: number, pitta: number, kapha: number }} scores
 */
export function doshaPercents({ vata, pitta, kapha }) {
  const total = vata + pitta + kapha;
  if (total <= 0) return { vata: 34, pitta: 33, kapha: 33 };
  const v = Math.round((vata / total) * 100);
  const p = Math.round((pitta / total) * 100);
  return { vata: v, pitta: p, kapha: Math.max(0, 100 - v - p) };
}

/* ------------------------------ Energy <-> enum --------------------------- */

/** Slider position (0..100) → backend energy_state enum. */
export function energySliderToEnum(value) {
  const n = Number(value);
  if (n < 34) return "wired";
  if (n < 67) return "grounded";
  return "sluggish";
}

/** Backend energy_state enum → slider position (0..100) for prefill. */
export function energyEnumToSlider(state) {
  if (state === "wired") return 17;
  if (state === "sluggish") return 83;
  return 50; // grounded / default
}

/** Human label for the current slider position. */
export function energySliderLabel(value) {
  const state = energySliderToEnum(value);
  return state.charAt(0).toUpperCase() + state.slice(1);
}

/* ----------------------------- Biometric pulse ---------------------------- */

const SLEEP_SCORE = { heavy: 40, restless: 60, refreshed: 90 };
const ENERGY_SCORE = { sluggish: 35, grounded: 70, wired: 85 };
const DIGESTION_SCORE = { bloated: 40, acidic: 55, calm: 90 };

/** @param {string | undefined} v */
export function sleepScore(v) {
  return SLEEP_SCORE[/** @type {keyof typeof SLEEP_SCORE} */ (v)] ?? null;
}
/** @param {string | undefined} v */
export function energyScore(v) {
  return ENERGY_SCORE[/** @type {keyof typeof ENERGY_SCORE} */ (v)] ?? null;
}
/** @param {string | undefined} v */
export function digestionScore(v) {
  return DIGESTION_SCORE[/** @type {keyof typeof DIGESTION_SCORE} */ (v)] ?? null;
}

/**
 * Dashboard "Biometric Pulse" values (0..100) from the latest check-in.
 * @param {any} latestCheckin
 * @returns {{ sleep: number, hydration: number, activity: number }}
 */
export function biometricPulse(latestCheckin) {
  if (!latestCheckin) return { sleep: 0, hydration: 0, activity: 0 };
  const sleep = sleepScore(latestCheckin.sleep_quality) ?? 0;
  const glasses = Number(latestCheckin.water_glasses);
  const hydration = Number.isFinite(glasses)
    ? Math.max(0, Math.min(100, Math.round((glasses / 8) * 100)))
    : 0;
  const movementMap = { rest: 25, light: 60, sweat: 95 };
  const activity =
    movementMap[/** @type {keyof typeof movementMap} */ (latestCheckin.movement)] ?? 0;
  return { sleep, hydration, activity };
}

/* -------------------------------- Insight --------------------------------- */

/**
 * Derive a warm, non-medical one-liner locally (no LLM call) from the
 * dominant dosha and the latest check-in. Deterministic and cost-free.
 *
 * @param {'vata'|'pitta'|'kapha'|null} dominantDosha
 * @param {any} latestCheckin
 */
export function deriveInsight(dominantDosha, latestCheckin) {
  const sleep = latestCheckin?.sleep_quality;
  const digestion = latestCheckin?.digestion;
  const energy = latestCheckin?.energy_state;

  if (digestion === "acidic" || digestion === "bloated") {
    return "Your digestion is running warm — favor cooling, well-cooked meals and go easy on spice for a few days.";
  }
  if (sleep === "restless" || sleep === "heavy") {
    return "Sleep has been uneven lately — a warm Abhyanga massage before bed helps settle Vata and deepen rest.";
  }
  if (energy === "wired") {
    return "Your energy is a little wired today — slow, grounding movement and warm food can bring you back to center.";
  }
  if (energy === "sluggish") {
    return "Energy is on the lower side — a brisk morning walk and lighter, warmer meals can gently rekindle your fire.";
  }
  if (dominantDosha === "pitta") {
    return "Your Pitta constitution runs warm — keep cool, stay hydrated, and let the midday meal be your largest.";
  }
  if (dominantDosha === "vata") {
    return "Your Vata constitution loves rhythm — steady routines, warmth, and moisture keep you grounded and calm.";
  }
  if (dominantDosha === "kapha") {
    return "Your Kapha constitution thrives on movement — favor light, warm, and stimulating foods to stay bright.";
  }
  return "You're in balance today — keep your rhythms steady and check in again tomorrow to track how you feel.";
}

/* ------------------------------- Analytics -------------------------------- */

/**
 * Map GET /checkin/week `days` into a recharts-ready series using REAL logged
 * data only (no random). Missing days become null points so the lines gap
 * honestly instead of inventing numbers.
 *
 * @param {Array<{ check_in_date?: string, record?: any }> | null | undefined} days
 */
export function checkinWeekToSeries(days) {
  if (!Array.isArray(days)) return [];
  return days.map((slot) => {
    const rec = slot?.record ?? null;
    const ymd = normalizeYmd(slot?.check_in_date);
    const [y, m, d] = ymd.split("-").map(Number);
    const label =
      Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)
        ? new Date(y, m - 1, d).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
          })
        : ymd;
    return {
      date: label,
      sleep: rec ? sleepScore(rec.sleep_quality) : null,
      energy: rec ? energyScore(rec.energy_state) : null,
      digestion: rec ? digestionScore(rec.digestion) : null,
      baseline: 62,
    };
  });
}
