import { Loader2, Mail, Phone, User as UserIcon, KeyRound } from "lucide-react";
import { useTranslation } from "react-i18next";

import { showAltMethodsDivider } from "../utils/googleSignInEnv.js";
import { isPhoneLoginEnabled } from "../utils/phoneLoginEnv.js";
import { AuthTabsView } from "./AuthTabsView.jsx";
import { GoogleSignInSection } from "./GoogleSignInSection.jsx";

const FIELD =
  "w-full rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-slate-50 placeholder:text-slate-500 outline-none transition focus:border-emerald-300/40 focus:bg-black/60";
const PRIMARY_BTN =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500/90 px-4 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-400";
const SECONDARY_BTN =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-100 transition hover:border-white/25 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50";

export function SignUpView({ vm, googleClientId, onGoogleToken }) {
  const { t } = useTranslation();

  const phoneEnabled = isPhoneLoginEnabled();
  const tabs = [
    { id: "email", label: t("auth.tabs.email") },
    ...(phoneEnabled ? [{ id: "phone", label: t("auth.tabs.phone") }] : []),
  ];

  const showGoogleOrDevHint = showAltMethodsDivider(googleClientId);

  return (
    <div>
      <GoogleSignInSection googleClientId={googleClientId} onGoogleToken={onGoogleToken} />

      {showGoogleOrDevHint ? (
        <div className="mb-6 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.2em] text-slate-500">
          <span className="h-px flex-1 bg-white/10" />
          <span className="max-w-[12rem] text-center normal-case leading-snug tracking-normal text-slate-400">
            {t(phoneEnabled ? "auth.altMethodsSignup" : "auth.altMethodsSignupNoPhone")}
          </span>
          <span className="h-px flex-1 bg-white/10" />
        </div>
      ) : null}

      <AuthTabsView tabs={tabs} activeId={vm.tab} onChange={vm.switchTab} />

      {vm.tab === "email" ? (
        <form className="space-y-3" onSubmit={vm.submitEmail} noValidate>
          <label className="block text-xs font-medium uppercase tracking-wide text-slate-400" htmlFor="signup-name">
            {t("common.displayName")} <span className="text-slate-600">{t("common.optional")}</span>
          </label>
          <div className="relative">
            <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              className={`${FIELD} pl-9`}
              placeholder={t("auth.namePlaceholder")}
              value={vm.displayName}
              onChange={(e) => vm.setDisplayName(e.target.value)}
              disabled={vm.submitting}
            />
          </div>

          <label className="block text-xs font-medium uppercase tracking-wide text-slate-400" htmlFor="signup-email">
            {t("common.email")}
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="signup-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              className={`${FIELD} pl-9`}
              placeholder={t("auth.emailPlaceholder")}
              value={vm.email}
              onChange={(e) => vm.setEmail(e.target.value)}
              disabled={vm.submitting}
            />
          </div>

          <label className="block text-xs font-medium uppercase tracking-wide text-slate-400" htmlFor="signup-password">
            {t("common.password")}
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              id="signup-password"
              type="password"
              autoComplete="new-password"
              className={`${FIELD} pl-9`}
              placeholder={t("auth.passwordHint")}
              value={vm.password}
              onChange={(e) => vm.setPassword(e.target.value)}
              disabled={vm.submitting}
            />
          </div>

          <button type="submit" className={PRIMARY_BTN} disabled={!vm.canSubmitEmail || vm.submitting}>
            {vm.submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {t("auth.createAccount")}
          </button>
        </form>
      ) : null}

      {phoneEnabled && vm.tab === "phone" ? (
        <div className="space-y-3">
          <form className="space-y-3" onSubmit={vm.submitPhoneRequest} noValidate>
            <label className="block text-xs font-medium uppercase tracking-wide text-slate-400" htmlFor="signup-phone">
              {t("common.phoneNumber")}
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                id="signup-phone"
                type="tel"
                autoComplete="tel"
                className={`${FIELD} pl-9`}
                placeholder={t("auth.phonePlaceholder")}
                value={vm.phone}
                onChange={(e) => vm.setPhone(e.target.value)}
                disabled={vm.submitting || vm.otpRequested}
              />
            </div>
            {!vm.otpRequested ? (
              <button type="submit" className={SECONDARY_BTN} disabled={!vm.canSubmitPhoneRequest || vm.submitting}>
                {vm.submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {t("auth.sendOtp")}
              </button>
            ) : null}
          </form>

          {vm.otpRequested ? (
            <form className="space-y-3" onSubmit={vm.submitPhoneVerify} noValidate>
              <label className="block text-xs font-medium uppercase tracking-wide text-slate-400" htmlFor="signup-otp">
                {t("auth.otpLabel")}
              </label>
              <input
                id="signup-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                className={FIELD}
                placeholder={t("auth.otpPlaceholder")}
                value={vm.otp}
                onChange={(e) => vm.setOtp(e.target.value)}
                disabled={vm.submitting}
              />
              <button type="submit" className={PRIMARY_BTN} disabled={!vm.canSubmitPhoneVerify || vm.submitting}>
                {vm.submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {t("auth.verifyOtpSignup")}
              </button>
            </form>
          ) : null}
        </div>
      ) : null}

      {vm.error ? (
        <p role="alert" className="mt-4 rounded-lg border border-rose-400/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
          {vm.error}
        </p>
      ) : null}
      {vm.info ? (
        <p className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
          {vm.info}
        </p>
      ) : null}
    </div>
  );
}
