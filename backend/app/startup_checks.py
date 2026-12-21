"""Fail-closed configuration checks, run once from `create_app()`.

In production (`APP_ENV=production`) the API refuses to start when a setting
would leave authentication or data unprotected. In development the same
problems are only logged so local setup stays frictionless.
"""

from __future__ import annotations

import logging

from app.config import Settings

logger = logging.getLogger(__name__)

# Values that have shipped as defaults/examples in this repo — never acceptable
# in production regardless of length.
_KNOWN_WEAK_JWT_SECRETS = frozenset(
    {"", "change-me", "change-me-in-env", "changeme", "secret", "your-secret-key"}
)
_MIN_JWT_SECRET_LEN = 32
_DEFAULT_DB_CREDENTIALS = "holistica:holistica@"


class InsecureConfigurationError(RuntimeError):
    """Raised at boot when production settings are unsafe."""


def collect_problems(s: Settings) -> tuple[list[str], list[str]]:
    """Return `(errors, warnings)`. Errors are fatal in production."""

    errors: list[str] = []
    warnings: list[str] = []

    secret = (s.jwt_secret_key or "").strip()
    if secret.lower() in _KNOWN_WEAK_JWT_SECRETS or len(secret) < _MIN_JWT_SECRET_LEN:
        errors.append(
            "JWT_SECRET_KEY is missing, a known placeholder, or shorter than "
            f"{_MIN_JWT_SECRET_LEN} characters. Generate one with: openssl rand -hex 32"
        )

    if s.auth_expose_dev_otp:
        errors.append(
            "AUTH_EXPOSE_DEV_OTP=true returns login codes in API responses. Set it to false."
        )

    if s.auth_phone_enabled:
        errors.append(
            "AUTH_PHONE_ENABLED=true but the only SMS sender is the stub that never delivers "
            "messages. Leave phone sign-in off until a real SMS provider is wired in."
        )

    if s.auth_allow_anonymous_sessions:
        errors.append(
            "AUTH_ALLOW_ANONYMOUS_SESSIONS=true lets anyone mint accounts via POST /auth/token. "
            "Set it to false."
        )

    if _DEFAULT_DB_CREDENTIALS in (s.database_url or ""):
        errors.append(
            "DATABASE_URL uses the default holistica/holistica credentials. "
            "Set HOLISTICA_DB_PASSWORD to a strong value."
        )

    origins = [o.strip() for o in (s.cors_origins or "").split(",") if o.strip()]
    if not origins or "*" in origins:
        errors.append(
            "CORS_ORIGINS must list the exact frontend origins (no wildcard, not empty)."
        )
    elif any("localhost" in o or "127.0.0.1" in o for o in origins):
        warnings.append(
            "CORS_ORIGINS still includes a localhost origin; remove it from the production env."
        )

    if s.webauthn_rp_id == "localhost" or "localhost" in s.webauthn_origin:
        warnings.append(
            "WEBAUTHN_RP_ID / WEBAUTHN_ORIGIN are still localhost defaults; "
            "passkeys will not work until they match the real site domain."
        )

    return errors, warnings


def enforce(s: Settings) -> None:
    """Raise in production on unsafe config; log the same problems elsewhere."""

    errors, warnings = collect_problems(s)

    for w in warnings:
        logger.warning("config: %s", w)

    if not errors:
        return

    if s.is_production:
        details = "\n".join(f"  - {e}" for e in errors)
        raise InsecureConfigurationError(
            f"Refusing to start with APP_ENV=production and unsafe settings:\n{details}"
        )

    logger.warning(
        "config: %d setting(s) would block a production start (APP_ENV=production): %s",
        len(errors),
        " | ".join(errors),
    )
