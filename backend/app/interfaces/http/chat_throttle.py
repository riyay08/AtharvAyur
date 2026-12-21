"""Shared rate-limit dependency for every endpoint that reaches the chat LLM.

Both `POST /api/v1/chat` and the legacy `POST /chat` use it, so the old route can't be
used to dodge the limit.
"""

from __future__ import annotations

import uuid

from fastapi import Depends, Request

from app.interfaces.http import rate_limit
from app.interfaces.http.deps import get_current_user_id


def throttle_chat(request: Request, user_id: uuid.UUID = Depends(get_current_user_id)) -> None:
    """429 before any LLM work if this user (or IP) is sending too fast.

    Depends on `get_current_user_id`, so unauthenticated calls get 401 first and never
    consume an IP's budget."""
    rate_limit.enforce(rate_limit.CHAT_PER_USER_MINUTE, str(user_id))
    rate_limit.enforce(rate_limit.CHAT_PER_USER_HOUR, str(user_id))
    rate_limit.enforce(rate_limit.CHAT_PER_IP, rate_limit.client_ip(request))
