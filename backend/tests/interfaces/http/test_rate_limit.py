from __future__ import annotations

from app.interfaces.http.rate_limit import RateLimiter, Rule

RULE = Rule("t", limit=3, window_seconds=60)


class _Clock:
    def __init__(self) -> None:
        self.now = 1000.0

    def __call__(self) -> float:
        return self.now


def test_allows_up_to_the_limit_then_blocks() -> None:
    limiter = RateLimiter(clock=_Clock())
    assert [limiter.hit(RULE, "a") for _ in range(3)] == [None, None, None]
    assert limiter.hit(RULE, "a") is not None


def test_retry_after_counts_down_to_the_oldest_hit_expiring() -> None:
    clock = _Clock()
    limiter = RateLimiter(clock=clock)
    for _ in range(3):
        limiter.hit(RULE, "a")
    clock.now += 20
    assert limiter.hit(RULE, "a") == 40


def test_window_slides_so_old_hits_stop_counting() -> None:
    clock = _Clock()
    limiter = RateLimiter(clock=clock)
    for _ in range(3):
        limiter.hit(RULE, "a")
    assert limiter.hit(RULE, "a") is not None
    clock.now += 61
    assert limiter.hit(RULE, "a") is None


def test_identities_and_rules_are_independent() -> None:
    limiter = RateLimiter(clock=_Clock())
    for _ in range(3):
        limiter.hit(RULE, "a")
    assert limiter.hit(RULE, "a") is not None
    assert limiter.hit(RULE, "b") is None
    assert limiter.hit(Rule("other", limit=3, window_seconds=60), "a") is None


def test_blocked_attempts_do_not_extend_the_lockout() -> None:
    clock = _Clock()
    limiter = RateLimiter(clock=clock)
    for _ in range(3):
        limiter.hit(RULE, "a")
    for _ in range(50):
        assert limiter.hit(RULE, "a") is not None
    clock.now += 61
    assert limiter.hit(RULE, "a") is None


def test_reset_clears_state() -> None:
    limiter = RateLimiter(clock=_Clock())
    for _ in range(3):
        limiter.hit(RULE, "a")
    limiter.reset()
    assert limiter.hit(RULE, "a") is None
