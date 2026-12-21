/**
 * Phone / SMS-OTP sign-in is hidden by default. Delivery needs a real SMS provider on the
 * backend (it currently only has a stub that never sends anything), and the backend also
 * 404s `/auth/phone/*` unless `AUTH_PHONE_ENABLED=true`.
 *
 * Enable both together once an SMS provider is connected:
 *   frontend build: VITE_ENABLE_PHONE_LOGIN=true
 *   backend .env:   AUTH_PHONE_ENABLED=true
 */
export function isPhoneLoginEnabled() {
  const v = import.meta.env.VITE_ENABLE_PHONE_LOGIN;
  return v === true || v === "true" || v === "1";
}
