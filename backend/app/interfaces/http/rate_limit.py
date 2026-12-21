"""Small in-process sliding-window rate limiter for abuse-prone endpoints.

Scope: the single-instance private-beta deploy. State lives in this process, so
limits are per API worker and reset on restart. Swap `RateLimiter` for a Redis
backed implementation before running more than one replica.

Client IP comes from `request.client.host`. Behind the Caddy/ALB proxy uvicorn
rewrites that from `X-Forwarded-For` *only* for peers listed in the
`FORWARDED_ALLOW_IPS` env var (set in docker-compose.aws.yml), so a client
cannot spoof it by sending the header directly.
"""

from __future__ import annotations

import math
import threading
import time
from collections import defaultdict, deque
from collections.abc import Callable
from dataclasses import dataclass

from fastapi import HTTPException, Request, status

from app.config import settings

_PURGE_EVERY = 1024  # opportunistic cleanup of idle keys, in `hit` calls


@dataclass(frozen=True, slots=True)
class Rule:
    """Allow at most `limit` hits per `window_seconds` for one key."""

    name: str
    limit: int
    window_seconds: int
    message: str | None = None  # user-facing 429 text; falls back to the generic one


class RateLimiter:
    def __init__(self, clock: Callable[[], float] = time.monotonic) -> None:
        self._clock = clock
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()
        self._calls = 0

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()
            self._calls = 0

    def hit(self, rule: Rule, identity: str) -> int | None:
        """Record one attempt. Returns `None` if allowed, else seconds until retry."""

        now = self._clock()
        key = f"{rule.name}:{identity}"
        cutoff = now - rule.window_seconds
        with self._lock:
            self._calls += 1
            if self._calls % _PURGE_EVERY == 0:
                self._purge(now)

            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= rule.limit:
                return max(1, math.ceil(bucket[0] + rule.window_seconds - now))

            bucket.append(now)
            return None

    def _purge(self, now: float) -> None:
        # Keys are namespaced by rule, but the longest window we use is 1h.
        stale_before = now - 3600
        for key in [k for k, q in self._hits.items() if not q or q[-1] <= stale_before]:
            del self._hits[key]


limiter = RateLimiter()


def _too_many(retry_after: int, message: str | None = None) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        detail=message or "Too many attempts. Please wait a bit and try again.",
        headers={"Retry-After": str(retry_after)},
    )


def client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def enforce(rule: Rule, identity: str) -> None:
    """Raise 429 if `identity` exceeded `rule`. No-op when limiting is disabled."""

    if not settings.rate_limit_enabled:
        return
    retry_after = limiter.hit(rule, identity)
    if retry_after is not None:
        raise _too_many(retry_after, rule.message)


def limit_by_ip(rule: Rule) -> Callable[[Request], None]:
    """FastAPI dependency factory: throttle an endpoint per client IP."""

    def _dependency(request: Request) -> None:
        enforce(rule, client_ip(request))

    return _dependency


# --- Rules (tuned for a small private beta; loosen deliberately, not casually) ---
LOGIN_PER_IP = Rule("login-ip", limit=20, window_seconds=600)
LOGIN_PER_ACCOUNT = Rule("login-account", limit=8, window_seconds=900)
SIGNUP_PER_IP = Rule("signup-ip", limit=5, window_seconds=3600)
GOOGLE_PER_IP = Rule("google-ip", limit=30, window_seconds=600)
PASSKEY_PER_IP = Rule("passkey-ip", limit=30, window_seconds=600)
PHONE_REQUEST_PER_IP = Rule("phone-request-ip", limit=5, window_seconds=600)
PHONE_REQUEST_PER_PHONE = Rule("phone-request-phone", limit=3, window_seconds=600)
PHONE_VERIFY_PER_IP = Rule("phone-verify-ip", limit=20, window_seconds=600)
ANON_TOKEN_PER_IP = Rule("anon-token-ip", limit=10, window_seconds=3600)

# Chat calls the (paid, quota-limited) LLM, so it is throttled per user *and* per IP: the
# per-user rules stop one account looping a script, the per-IP rule stops a script that
# mints many accounts. Normal conversation is well under these.
_CHAT_MESSAGE = "You're sending messages very quickly. Please wait a moment and try again."
CHAT_PER_USER_MINUTE = Rule("chat-user-min", limit=12, window_seconds=60, message=_CHAT_MESSAGE)
CHAT_PER_USER_HOUR = Rule("chat-user-hour", limit=150, window_seconds=3600, message=_CHAT_MESSAGE)
CHAT_PER_IP = Rule("chat-ip", limit=100, window_seconds=600, message=_CHAT_MESSAGE)
