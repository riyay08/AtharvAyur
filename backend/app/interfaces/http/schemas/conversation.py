from __future__ import annotations

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel


class EndConversationResponse(BaseModel):
    conversation_id: UUID
    status: str
    summary_pending: bool
    """True if a Janitor summarization run was just scheduled for this call."""


class ConversationListItem(BaseModel):
    id: UUID
    title: str | None
    """AI-written label. None until it has been generated; show `preview` meanwhile."""
    preview: str | None
    status: str
    created_at: datetime | None
    last_message_at: datetime | None
    message_count: int


class ConversationListResponse(BaseModel):
    conversations: list[ConversationListItem]


class ConversationMessageOut(BaseModel):
    id: UUID
    role: Literal["user", "assistant"]
    text: str
    timestamp: datetime | None


class ConversationMessagesResponse(BaseModel):
    conversation_id: UUID
    title: str | None
    status: str
    messages: list[ConversationMessageOut]
