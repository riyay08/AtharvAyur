"""Conversation lifecycle use cases (v2.0 — 'Session Persistence').

Scheduling the Janitor background task is an HTTP-framework concern (FastAPI
`BackgroundTasks`), not business logic, so it deliberately does NOT live here —
see `interfaces/http/routers/v1/conversations.py`. This use case only owns the
ownership check + status transition.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass

from app.application.ports.async_unit_of_work import AsyncUnitOfWork
from app.application.ports.repositories import (
    ConversationRepository,
    SessionSummaryRepository,
    UserMemoryRepository,
)
from app.application.use_cases.summarize_session import session_memory_source
from app.domain.entities import (
    ChatMessage,
    Conversation,
    ConversationOverview,
    ConversationStatus,
)
from app.domain.errors import NotFoundError


@dataclass(frozen=True, slots=True)
class EndConversationResult:
    conversation: Conversation
    already_ended: bool
    """True if the conversation was already `ENDED` before this call — the
    caller should treat this as an idempotent no-op and NOT re-trigger the
    Janitor (avoids duplicate `SessionSummary` rows on retried/duplicate calls)."""


@dataclass(frozen=True, slots=True)
class EndConversation:
    conversations: ConversationRepository
    uow: AsyncUnitOfWork

    async def execute(self, *, conversation_id: uuid.UUID, user_id: uuid.UUID) -> EndConversationResult:
        conversation = await self.conversations.get_by_id(conversation_id)
        if conversation is None or conversation.user_id != user_id:
            raise NotFoundError(f"Conversation {conversation_id} not found for this user.")

        if conversation.status is ConversationStatus.ENDED:
            return EndConversationResult(conversation=conversation, already_ended=True)

        conversation.status = ConversationStatus.ENDED
        updated = await self.conversations.update(conversation)
        await self.uow.commit()
        return EndConversationResult(conversation=updated, already_ended=False)


@dataclass(frozen=True, slots=True)
class ListConversations:
    """Sidebar contents: the user's chats (those with messages), most recently active first."""

    conversations: ConversationRepository

    async def execute(self, *, user_id: uuid.UUID, limit: int = 50) -> list[ConversationOverview]:
        return await self.conversations.list_overviews_for_user(user_id, limit=limit)


@dataclass(frozen=True, slots=True)
class GetConversationMessages:
    """Transcript of one conversation, for reopening it exactly where the user left off."""

    conversations: ConversationRepository

    async def execute(
        self, *, conversation_id: uuid.UUID, user_id: uuid.UUID
    ) -> tuple[Conversation, list[ChatMessage]]:
        conversation = await self.conversations.get_by_id(conversation_id)
        # Same 404 for "missing" and "someone else's" so ids can't be probed.
        if conversation is None or conversation.user_id != user_id:
            raise NotFoundError(f"Conversation {conversation_id} not found for this user.")
        return conversation, await self.conversations.list_messages(conversation_id)


@dataclass(frozen=True, slots=True)
class DeleteConversation:
    """Permanently delete one of the user's chats and everything derived from it:
    its messages, its recap, and the long-term facts extracted from it."""

    conversations: ConversationRepository
    summaries: SessionSummaryRepository
    user_memories: UserMemoryRepository
    uow: AsyncUnitOfWork

    async def execute(self, *, conversation_id: uuid.UUID, user_id: uuid.UUID) -> None:
        conversation = await self.conversations.get_by_id(conversation_id)
        # Same 404 for "missing" and "someone else's" so ids can't be probed.
        if conversation is None or conversation.user_id != user_id:
            raise NotFoundError(f"Conversation {conversation_id} not found for this user.")

        await self.user_memories.delete_by_source(
            user_id=user_id, source=session_memory_source(conversation_id)
        )
        await self.summaries.delete_for_conversation(conversation_id)
        await self.conversations.delete(conversation_id)
        await self.uow.commit()
