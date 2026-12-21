/**
 * Session guard: every authenticated feature call goes through `ensureSession()` first.
 *
 * It used to silently call `POST /auth/token` to mint an anonymous account whenever no token
 * was stored, and it sent the stored user id so the server would "rotate" the token. That
 * endpoint is now disabled (it allowed taking over any account whose id was known), and the
 * app requires a real sign-in before any feature screen renders. So if there is no token here,
 * the right behavior is to fail the call with a 401-shaped error, not to create an account.
 */

import { getStoredAccessToken } from "./storage.js";

export const SIGNED_OUT_MESSAGE = "You're signed out. Please sign in to continue.";

/** Resolves when a token is available; otherwise rejects with `status: 401`. */
export async function ensureSession() {
  if (getStoredAccessToken()) return;
  const err = new Error(SIGNED_OUT_MESSAGE);
  /** @type {any} */ (err).status = 401;
  throw err;
}
