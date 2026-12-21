from __future__ import annotations

from app.application.dtos import IssueTokenInput
from app.application.use_cases.auth import IssueAccessToken
from app.domain.entities import User
from tests.fakes import (
    FakeAuditLogRepository,
    FakeTokenService,
    FakeUnitOfWork,
    FakeUserRepository,
)


def _make_uc(existing: User | None = None) -> tuple[IssueAccessToken, FakeUserRepository, FakeAuditLogRepository, FakeTokenService, FakeUnitOfWork]:
    users = FakeUserRepository([existing] if existing else [])
    audit = FakeAuditLogRepository()
    tokens = FakeTokenService()
    uow = FakeUnitOfWork()
    uc = IssueAccessToken(users=users, audit=audit, tokens=tokens, uow=uow)
    return uc, users, audit, tokens, uow


def test_issue_token_creates_a_new_anonymous_user() -> None:
    uc, users, audit, tokens, uow = _make_uc()
    out = uc.execute(IssueTokenInput())
    assert out.token_type == "bearer"
    assert out.access_token.startswith("fake-token-for-")
    created = users.get_by_id(out.user_id)
    assert created is not None
    assert created.is_anonymous
    assert any(a == "auth.user_created" for _, a in audit.records)
    assert any(a == "auth.token_issued" for _, a in audit.records)
    assert uow.commits == 1


def test_issue_token_never_returns_a_token_for_an_existing_user() -> None:
    """Regression: POST /auth/token used to mint a JWT for any client-supplied
    user_id (account takeover). It must only ever create a fresh account."""

    existing = User.new()
    uc, users, _, tokens, _ = _make_uc(existing)

    out = uc.execute(IssueTokenInput())
    out_again = uc.execute()

    assert out.user_id != existing.id
    assert out_again.user_id != existing.id
    assert out.user_id != out_again.user_id
    assert existing.id.hex not in out.access_token
    assert existing.id.hex not in out_again.access_token


def test_issue_token_input_cannot_name_a_user() -> None:
    assert not hasattr(IssueTokenInput(), "user_id")
