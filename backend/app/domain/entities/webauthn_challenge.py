from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import datetime, timezone

# What the challenge was issued for. A challenge minted for one ceremony must never be
# accepted by the other.
PURPOSE_REGISTER = "register"
PURPOSE_LOGIN = "login"


@dataclass(slots=True)
class WebAuthnChallenge:
    """A passkey challenge the server issued and is waiting to see signed.

    Remembering these server-side is what makes the ceremony safe: the browser only echoes
    the value back, and we accept it once, before it expires, for the purpose (and, for
    registration, the user) it was issued to. Anything else is a forged or replayed value.
    """

    id: uuid.UUID
    challenge: bytes
    purpose: str
    expires_at: datetime
    user_id: uuid.UUID | None = None  # set for registration; login is pre-authentication
    created_at: datetime | None = None

    def is_expired(self, now: datetime | None = None) -> bool:
        return (now or datetime.now(timezone.utc)) >= self.expires_at
