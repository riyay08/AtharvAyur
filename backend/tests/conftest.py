"""Shared pytest fixtures — adds `backend/` to sys.path so `app.*` imports work."""

from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))


import pytest  # noqa: E402


@pytest.fixture(autouse=True)
def _no_real_title_worker(monkeypatch):
    """`POST /api/v1/chat` schedules a background title job that opens real DB/LLM
    sessions. HTTP tests must never run it; tests that care re-patch and assert on it."""
    from unittest.mock import AsyncMock

    monkeypatch.setattr(
        "app.interfaces.http.routers.v1.chat.run_title_generation", AsyncMock(), raising=True
    )
