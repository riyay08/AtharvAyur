"""HTTP-level checks for the Phase 0 auth lockdown.

Real FastAPI app + router wiring; use cases / token service are swapped for
in-memory fakes through `dependency_overrides`, like the v1 router tests.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

import pytest
from fastapi.testclient import TestClient

from app.application.dtos import AuthSessionView, RequestPhoneOtpOutput
from app.application.use_cases.auth import IssueAccessToken
from app.config import settings
from app.domain.entities import User
from app.domain.errors import AuthenticationError
from app.interfaces.http import rate_limit
from app.interfaces.http.deps import (
    get_token_service,
    make_issue_access_token,
    make_login_with_email,
    make_request_phone_otp,
    make_signin_with_google,
    make_signup_with_email,
    make_verify_phone_otp,
)
from app.main import create_app
from tests.fakes import (
    FakeAuditLogRepository,
    FakeTokenService,
    FakeUnitOfWork,
    FakeUserRepository,
)


@pytest.fixture(autouse=True)
def _isolate(monkeypatch: pytest.MonkeyPatch):
    rate_limit.limiter.reset()
    monkeypatch.setattr(settings, "rate_limit_enabled", True)
    monkeypatch.setattr(settings, "auth_phone_enabled", False)
    monkeypatch.setattr(settings, "auth_allow_anonymous_sessions", False)
    yield
    rate_limit.limiter.reset()


def _app():
    app = create_app()
    app.dependency_overrides[get_token_service] = lambda: FakeTokenService()
    return app


def _session_view(user_id: uuid.UUID | None = None) -> AuthSessionView:
    return AuthSessionView(
        user_id=user_id or uuid.uuid4(),
        access_token="fake-token",
        token_type="bearer",
        email="a@example.com",
        phone=None,
        display_name=None,
        primary_provider="password",
        email_verified=False,
        phone_verified=False,
        has_password=True,
        has_passkey=False,
    )


class _Boom:
    """Use-case stand-in that fails the test if the route ever reaches it."""

    def execute(self, *_a, **_k):
        raise AssertionError("use case must not run")


class _Spy:
    def __init__(self, result) -> None:
        self.result = result
        self.cmds: list = []

    def execute(self, cmd):
        self.cmds.append(cmd)
        return self.result


# ---------------------------------------------------------------- /auth/token


def test_anonymous_token_endpoint_is_disabled_by_default() -> None:
    app = _app()
    app.dependency_overrides[make_issue_access_token] = lambda: _Boom()
    res = TestClient(app).post("/auth/token", json={})
    assert res.status_code == 403
    assert "disabled" in res.json()["detail"].lower()


def test_token_endpoint_cannot_mint_a_token_for_a_chosen_user(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Regression for the Critical finding: knowing a UUID must not yield a JWT."""

    monkeypatch.setattr(settings, "auth_allow_anonymous_sessions", True)
    victim = User.new()
    users = FakeUserRepository([victim])
    tokens = FakeTokenService()
    app = _app()
    app.dependency_overrides[make_issue_access_token] = lambda: IssueAccessToken(
        users=users, audit=FakeAuditLogRepository(), tokens=tokens, uow=FakeUnitOfWork()
    )

    res = TestClient(app).post("/auth/token", json={"user_id": str(victim.id)})

    assert res.status_code == 200
    body = res.json()
    assert body["user_id"] != str(victim.id)
    assert str(victim.id) not in body["access_token"]
    assert victim.id not in tokens.issued


def test_token_endpoint_is_rate_limited(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "auth_allow_anonymous_sessions", True)
    app = _app()
    app.dependency_overrides[make_issue_access_token] = lambda: IssueAccessToken(
        users=FakeUserRepository(),
        audit=FakeAuditLogRepository(),
        tokens=FakeTokenService(),
        uow=FakeUnitOfWork(),
    )
    client = TestClient(app)
    codes = [client.post("/auth/token", json={}).status_code for _ in range(12)]
    assert codes[: rate_limit.ANON_TOKEN_PER_IP.limit] == [200] * rate_limit.ANON_TOKEN_PER_IP.limit
    assert codes[-1] == 429


# ---------------------------------------------------------------- phone auth


def test_phone_endpoints_404_while_phone_login_is_disabled() -> None:
    app = _app()
    app.dependency_overrides[make_request_phone_otp] = lambda: _Boom()
    app.dependency_overrides[make_verify_phone_otp] = lambda: _Boom()
    client = TestClient(app)

    req = client.post("/auth/phone/request-otp", json={"phone": "+15555550123"})
    ver = client.post("/auth/phone/verify-otp", json={"phone": "+15555550123", "code": "123456"})

    assert req.status_code == 404
    assert ver.status_code == 404
    assert "dev_code" not in req.text


def test_phone_request_works_when_explicitly_enabled(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "auth_phone_enabled", True)
    app = _app()
    spy = _Spy(
        RequestPhoneOtpOutput(
            phone="+15555550123", expires_at=datetime.now(timezone.utc), dev_code=None
        )
    )
    app.dependency_overrides[make_request_phone_otp] = lambda: spy

    res = TestClient(app).post("/auth/phone/request-otp", json={"phone": "+15555550123"})

    assert res.status_code == 200
    assert res.json()["dev_code"] is None
    assert len(spy.cmds) == 1


def test_phone_otp_requests_are_throttled_per_phone(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "auth_phone_enabled", True)
    app = _app()
    app.dependency_overrides[make_request_phone_otp] = lambda: _Spy(
        RequestPhoneOtpOutput(
            phone="+15555550123", expires_at=datetime.now(timezone.utc), dev_code=None
        )
    )
    client = TestClient(app)
    limit = rate_limit.PHONE_REQUEST_PER_PHONE.limit

    codes = [
        client.post("/auth/phone/request-otp", json={"phone": "+15555550123"}).status_code
        for _ in range(limit + 1)
    ]

    assert codes == [200] * limit + [429]


# ---------------------------------------------------------------- login throttle


class _FailingLogin:
    def execute(self, _cmd):
        raise AuthenticationError("Email or password is incorrect.")


def test_login_is_throttled_per_account_with_retry_after() -> None:
    app = _app()
    app.dependency_overrides[make_login_with_email] = lambda: _FailingLogin()
    client = TestClient(app)
    limit = rate_limit.LOGIN_PER_ACCOUNT.limit
    body = {"email": "victim@example.com", "password": "guess"}

    codes = [client.post("/auth/login/email", json=body).status_code for _ in range(limit)]
    blocked = client.post("/auth/login/email", json=body)

    assert codes == [401] * limit
    assert blocked.status_code == 429
    assert int(blocked.headers["Retry-After"]) > 0

    # Case-insensitive: can't dodge the per-account limit by changing the email's case.
    assert (
        client.post(
            "/auth/login/email", json={"email": "VICTIM@example.com", "password": "x"}
        ).status_code
        == 429
    )
    # A different account from the same IP is still allowed.
    assert (
        client.post(
            "/auth/login/email", json={"email": "other@example.com", "password": "x"}
        ).status_code
        == 401
    )


def test_login_is_throttled_per_ip_across_accounts() -> None:
    app = _app()
    app.dependency_overrides[make_login_with_email] = lambda: _FailingLogin()
    client = TestClient(app)
    limit = rate_limit.LOGIN_PER_IP.limit

    codes = [
        client.post(
            "/auth/login/email", json={"email": f"user{i}@example.com", "password": "x"}
        ).status_code
        for i in range(limit + 1)
    ]

    assert codes == [401] * limit + [429]


def test_signup_is_throttled_per_ip() -> None:
    app = _app()
    app.dependency_overrides[make_signup_with_email] = lambda: _Spy(_session_view())
    client = TestClient(app)
    limit = rate_limit.SIGNUP_PER_IP.limit

    codes = [
        client.post(
            "/auth/signup/email",
            json={"email": f"new{i}@example.com", "password": "long-enough-pw"},
        ).status_code
        for i in range(limit + 1)
    ]

    assert codes == [200] * limit + [429]


def test_rate_limiting_can_be_switched_off(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "rate_limit_enabled", False)
    app = _app()
    app.dependency_overrides[make_login_with_email] = lambda: _FailingLogin()
    client = TestClient(app)
    codes = {
        client.post(
            "/auth/login/email", json={"email": "a@example.com", "password": "x"}
        ).status_code
        for _ in range(rate_limit.LOGIN_PER_ACCOUNT.limit + 5)
    }
    assert codes == {401}


# ---------------------------------------------------------------- anonymous-account claims


def test_signup_ignores_anonymous_user_id_without_a_matching_token() -> None:
    anon_id = uuid.uuid4()
    spy = _Spy(_session_view())
    app = _app()
    app.dependency_overrides[make_signup_with_email] = lambda: spy
    client = TestClient(app)
    payload = {
        "email": "a@example.com",
        "password": "long-enough-pw",
        "anonymous_user_id": str(anon_id),
    }

    assert client.post("/auth/signup/email", json=payload).status_code == 200
    assert spy.cmds[-1].anonymous_user_id is None  # no token at all

    other = {"Authorization": f"Bearer fake-token-for-{uuid.uuid4()}"}
    assert client.post("/auth/signup/email", json=payload, headers=other).status_code == 200
    assert spy.cmds[-1].anonymous_user_id is None  # token for someone else

    garbage = {"Authorization": "Bearer not-a-real-token"}
    assert client.post("/auth/signup/email", json=payload, headers=garbage).status_code == 200
    assert spy.cmds[-1].anonymous_user_id is None  # invalid token is not an error


def test_signup_honours_anonymous_user_id_with_a_matching_token() -> None:
    anon_id = uuid.uuid4()
    spy = _Spy(_session_view())
    app = _app()
    app.dependency_overrides[make_signup_with_email] = lambda: spy

    res = TestClient(app).post(
        "/auth/signup/email",
        json={
            "email": "a@example.com",
            "password": "long-enough-pw",
            "anonymous_user_id": str(anon_id),
        },
        headers={"Authorization": f"Bearer fake-token-for-{anon_id}"},
    )

    assert res.status_code == 200
    assert spy.cmds[-1].anonymous_user_id == anon_id


def test_google_signin_ignores_unproven_anonymous_user_id() -> None:
    spy = _Spy(_session_view())
    app = _app()
    app.dependency_overrides[make_signin_with_google] = lambda: spy

    res = TestClient(app).post(
        "/auth/google",
        json={"id_token": "x" * 20, "anonymous_user_id": str(uuid.uuid4())},
    )

    assert res.status_code == 200
    assert spy.cmds[-1].anonymous_user_id is None
