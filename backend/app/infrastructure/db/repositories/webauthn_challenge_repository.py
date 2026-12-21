from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.domain.entities import WebAuthnChallenge as ChallengeEntity
from app.models.webauthn_challenge import WebAuthnChallenge as ChallengeORM


class SqlAlchemyWebAuthnChallengeRepository:
    def __init__(self, session: Session) -> None:
        self._s = session

    def add(self, challenge: ChallengeEntity) -> ChallengeEntity:
        # Opportunistic cleanup keeps the table small without a scheduled job.
        self._s.execute(delete(ChallengeORM).where(ChallengeORM.expires_at < datetime.now(timezone.utc)))
        row = ChallengeORM(
            id=challenge.id,
            challenge=challenge.challenge,
            purpose=challenge.purpose,
            user_id=challenge.user_id,
            expires_at=challenge.expires_at,
        )
        self._s.add(row)
        self._s.flush()
        return challenge

    def consume(
        self,
        *,
        challenge: bytes,
        purpose: str,
        user_id: uuid.UUID | None,
        now: datetime,
    ) -> bool:
        # One DELETE is the whole check: it only removes a row that matches every condition,
        # so two concurrent finishes can't both succeed with the same challenge.
        user_match = (
            ChallengeORM.user_id.is_(None) if user_id is None else ChallengeORM.user_id == user_id
        )
        result = self._s.execute(
            delete(ChallengeORM).where(
                ChallengeORM.challenge == challenge,
                ChallengeORM.purpose == purpose,
                user_match,
                ChallengeORM.expires_at > now,
            )
        )
        return (result.rowcount or 0) > 0
