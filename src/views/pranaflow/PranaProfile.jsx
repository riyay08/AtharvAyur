import { useTranslation } from "react-i18next";
import {
  Fingerprint,
  Languages,
  LogOut,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react";

import { SUPPORTED_LANGS } from "../../i18n";
import { extractDominantDosha } from "../../models/wellnessDashboard.js";
import { useAuthContext } from "../../viewmodels/AuthContext.js";
import { useWellnessDashboard } from "../../viewmodels/useWellnessDashboard.js";
import { usePasskeyViewModel } from "../../viewmodels/usePasskeyViewModel.js";
import { Glass } from "./PranaGlass.jsx";

/**
 * @param {{ userId?: string | null, onRestartOnboarding?: () => void }} props
 */
export function PranaProfile({ userId, onRestartOnboarding }) {
  const { t, i18n } = useTranslation();
  const auth = useAuthContext();
  const { me } = useWellnessDashboard(userId);
  const passkey = usePasskeyViewModel({ onRegistered: auth.refreshMe, t });

  const user = auth.user;
  const name = user?.display_name || user?.email || user?.phone || "Friend";
  const dominant = me?.health_profile ? extractDominantDosha(me.health_profile) : null;
  const doshaLabel = dominant ? dominant.charAt(0).toUpperCase() + dominant.slice(1) : null;

  const activeLang = (i18n.resolvedLanguage || i18n.language || "en").slice(0, 2);

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-8 py-8 space-y-5">
      <h1 className="font-display text-4xl text-[var(--ivory)]">Profile</h1>

      <Glass className="p-6 flex items-center gap-5">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[var(--deep-taupe)] to-[var(--dark-lava)] flex items-center justify-center flex-shrink-0">
          <User className="w-7 h-7 text-[var(--ivory)]" />
        </div>
        <div className="min-w-0">
          <p className="font-display text-2xl truncate">{name}</p>
          <p className="text-sm text-[var(--ivory)]/50">
            {doshaLabel ? `Primary dosha: ${doshaLabel}` : "Complete your assessment to reveal your dosha"}
          </p>
        </div>
      </Glass>

      {/* Security — inline passkey + logout (replaces legacy drawer) */}
      <Glass className="p-6 space-y-4">
        <h3 className="text-sm uppercase tracking-widest text-[var(--ivory)]/50 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4" /> Security
        </h3>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/6 pb-4">
          <div className="min-w-0">
            <p className="text-sm text-[var(--ivory)]/85 flex items-center gap-2">
              <Fingerprint className="w-4 h-4 text-[var(--bronze)]" /> Passkey
            </p>
            <p className="text-xs text-[var(--ivory)]/45 mt-0.5">
              {user?.has_passkey
                ? "A passkey is registered on your account."
                : "Add a passkey for faster, password-free sign-in."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => passkey.register("This device")}
            disabled={!passkey.supported || passkey.registering}
            className="pf-tile-btn px-4 py-2 rounded-xl text-sm liquid-glass text-[var(--ivory)]/90 hover:bg-white/10 disabled:opacity-60"
          >
            {passkey.registering ? "Registering…" : "Register passkey"}
          </button>
        </div>
        {passkey.error ? <p className="text-xs text-amber-200/90">{passkey.error}</p> : null}
        {passkey.success ? <p className="text-xs text-emerald-200/90">{passkey.success}</p> : null}
        {!passkey.supported ? (
          <p className="text-xs text-[var(--ivory)]/40">Passkeys aren't supported on this browser.</p>
        ) : null}

        <button
          type="button"
          onClick={auth.logOut}
          className="pf-tile-btn flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm border border-white/10 text-[var(--ivory)]/85 hover:bg-white/5"
        >
          <LogOut className="w-4 h-4" /> Log out
        </button>
      </Glass>

      {/* Preferences — language + retake assessment */}
      <Glass className="p-6 space-y-5">
        <h3 className="text-sm uppercase tracking-widest text-[var(--ivory)]/50 flex items-center gap-2">
          <Languages className="w-4 h-4" /> Preferences
        </h3>

        {SUPPORTED_LANGS.length > 1 ? (
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-[var(--ivory)]/75">{t("language.label")}</span>
            <div className="liquid-glass p-1 flex rounded-full" role="group" aria-label={t("language.label")}>
              {SUPPORTED_LANGS.map((lng) => (
                <button
                  key={lng}
                  type="button"
                  onClick={() => i18n.changeLanguage(lng)}
                  aria-pressed={lng === activeLang}
                  className={`px-4 py-1.5 rounded-full text-xs transition-colors ${
                    lng === activeLang ? "bg-[var(--deep-taupe)] text-[#EDEAE5]" : "text-[var(--ivory)]/60"
                  }`}
                >
                  {lng === "hi" ? t("language.hindi") : t("language.english")}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3 border-t border-white/6 pt-4">
          <div className="min-w-0">
            <p className="text-sm text-[var(--ivory)]/85">Dosha assessment</p>
            <p className="text-xs text-[var(--ivory)]/45 mt-0.5">Retake the 35-question quiz to refresh your prakriti.</p>
          </div>
          <button
            type="button"
            onClick={onRestartOnboarding}
            disabled={!onRestartOnboarding}
            className="pf-tile-btn flex items-center gap-2 px-4 py-2 rounded-xl text-sm liquid-glass text-[var(--ivory)]/90 hover:bg-white/10 disabled:opacity-60"
          >
            <RefreshCw className="w-4 h-4 text-[var(--bronze)]" /> Retake
          </button>
        </div>
      </Glass>
    </div>
  );
}
