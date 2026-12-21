"""The production boot guard must refuse unsafe settings and stay quiet when safe."""

from __future__ import annotations

import pytest

from app.config import Settings
from app.startup_checks import InsecureConfigurationError, collect_problems, enforce

STRONG_SECRET = "a3f1c9d2e8b74a6f9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b"


def _settings(**overrides) -> Settings:
    base = dict(
        app_env="production",
        jwt_secret_key=STRONG_SECRET,
        auth_expose_dev_otp=False,
        auth_phone_enabled=False,
        auth_allow_anonymous_sessions=False,
        database_url="postgresql+psycopg2://holistica:Zk3pQ9vL2mX7@db:5432/holistica_health",
        cors_origins="https://atharvayur.ai,https://www.atharvayur.ai",
        webauthn_rp_id="atharvayur.ai",
        webauthn_origin="https://atharvayur.ai",
        _env_file=None,
    )
    base.update(overrides)
    return Settings(**base)


def test_safe_production_settings_pass() -> None:
    errors, warnings = collect_problems(_settings())
    assert errors == []
    assert warnings == []
    enforce(_settings())  # does not raise


@pytest.mark.parametrize(
    "secret",
    ["", "change-me", "change-me-in-env", "CHANGE-ME-IN-ENV", "short-secret", "x" * 31],
)
def test_weak_jwt_secret_blocks_production_boot(secret: str) -> None:
    with pytest.raises(InsecureConfigurationError, match="JWT_SECRET_KEY"):
        enforce(_settings(jwt_secret_key=secret))


def test_32_char_secret_is_accepted() -> None:
    enforce(_settings(jwt_secret_key="k" * 32))


def test_exposed_dev_otp_blocks_production_boot() -> None:
    with pytest.raises(InsecureConfigurationError, match="AUTH_EXPOSE_DEV_OTP"):
        enforce(_settings(auth_expose_dev_otp=True))


def test_phone_login_blocks_production_boot_while_sms_is_stubbed() -> None:
    with pytest.raises(InsecureConfigurationError, match="AUTH_PHONE_ENABLED"):
        enforce(_settings(auth_phone_enabled=True))


def test_anonymous_sessions_block_production_boot() -> None:
    with pytest.raises(InsecureConfigurationError, match="AUTH_ALLOW_ANONYMOUS_SESSIONS"):
        enforce(_settings(auth_allow_anonymous_sessions=True))


def test_default_database_credentials_block_production_boot() -> None:
    with pytest.raises(InsecureConfigurationError, match="holistica/holistica"):
        enforce(
            _settings(
                database_url="postgresql+psycopg2://holistica:holistica@db:5432/holistica_health"
            )
        )


@pytest.mark.parametrize("origins", ["", "*", "https://atharvayur.ai,*"])
def test_missing_or_wildcard_cors_blocks_production_boot(origins: str) -> None:
    with pytest.raises(InsecureConfigurationError, match="CORS_ORIGINS"):
        enforce(_settings(cors_origins=origins))


def test_all_problems_are_reported_together() -> None:
    with pytest.raises(InsecureConfigurationError) as exc:
        enforce(_settings(jwt_secret_key="change-me", auth_expose_dev_otp=True))
    assert "JWT_SECRET_KEY" in str(exc.value)
    assert "AUTH_EXPOSE_DEV_OTP" in str(exc.value)


def test_localhost_origins_only_warn() -> None:
    errors, warnings = collect_problems(
        _settings(cors_origins="https://atharvayur.ai,http://localhost:5173")
    )
    assert errors == []
    assert any("localhost" in w for w in warnings)


def test_localhost_webauthn_only_warns() -> None:
    errors, warnings = collect_problems(
        _settings(webauthn_rp_id="localhost", webauthn_origin="http://localhost:5173")
    )
    assert errors == []
    assert any("WEBAUTHN" in w for w in warnings)


def test_development_never_raises_even_with_default_settings() -> None:
    enforce(
        _settings(
            app_env="development",
            jwt_secret_key="change-me-in-env",
            auth_expose_dev_otp=True,
        )
    )


def test_unsafe_defaults_are_off_by_default() -> None:
    s = Settings(_env_file=None)
    assert s.auth_expose_dev_otp is False
    assert s.auth_phone_enabled is False
    assert s.auth_allow_anonymous_sessions is False
    assert s.rate_limit_enabled is True
    assert s.app_env == "development"
    assert s.is_production is False


@pytest.mark.parametrize("value", ["production", "PRODUCTION", " prod "])
def test_is_production_is_case_and_whitespace_insensitive(value: str) -> None:
    assert _settings(app_env=value).is_production is True
