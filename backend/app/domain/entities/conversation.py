from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import datetime
from enum import Enum


class ConversationStatus(str, Enum):
    ACTIVE = "active"
    ENDED = "ended"


@dataclass(slots=True)
class Conversation:
    """A bounded chat session ('folder'). Messages link to it via `conversation_id`."""

    id: uuid.UUID
    user_id: uuid.UUID
    status: ConversationStatus = ConversationStatus.ACTIVE
    title: str | None = None
    created_at: datetime | None = None


@dataclass(frozen=True, slots=True)
class ConversationOverview:
    """Read model for the chat sidebar: a conversation plus a bit of activity metadata."""

    conversation: Conversation
    last_message_at: datetime | None
    message_count: int
    preview: str | None
    """Start of the first user message — the sidebar's fallback label while the AI title is pending."""
