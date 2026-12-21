from __future__ import annotations

import uuid

from sqlalchemy import case, desc, func, or_, select
from sqlalchemy import delete as sa_delete
from sqlalchemy import update as sa_update
from sqlalchemy.ext.asyncio import AsyncSession

from app.domain.entities import ChatMessage
from app.domain.entities import Conversation as ConversationEntity
from app.domain.entities import ConversationOverview, ConversationStatus
from app.domain.errors import NotFoundError
from app.domain.value_objects import ChatRole as DomainChatRole
from app.models.chat_history import ChatHistory as ChatHistoryORM
from app.models.chat_history import ChatRole as OrmChatRole
from app.models.conversation import Conversation as ConversationORM
from app.models.conversation import ConversationStatus as OrmConversationStatus


def _to_entity(row: ConversationORM) -> ConversationEntity:
    return ConversationEntity(
        id=row.id,
        user_id=row.user_id,
        status=ConversationStatus(row.status.value),
        title=row.title,
        created_at=row.created_at,
    )


class SqlAlchemyConversationRepository:
    """Async repository — uses `AsyncSession` (see app/database.py get_async_db)."""

    def __init__(self, session: AsyncSession) -> None:
        self._s = session

    async def add(self, conversation: ConversationEntity) -> ConversationEntity:
        row = ConversationORM(
            id=conversation.id,
            user_id=conversation.user_id,
            status=OrmConversationStatus(conversation.status.value),
            title=conversation.title,
        )
        self._s.add(row)
        await self._s.flush()
        return _to_entity(row)

    async def get_by_id(self, conversation_id: uuid.UUID) -> ConversationEntity | None:
        row = await self._s.get(ConversationORM, conversation_id)
        return _to_entity(row) if row else None

    async def update(self, conversation: ConversationEntity) -> ConversationEntity:
        row = await self._s.get(ConversationORM, conversation.id)
        if row is None:
            raise NotFoundError(f"Conversation {conversation.id} not found")
        row.status = OrmConversationStatus(conversation.status.value)
        row.title = conversation.title
        await self._s.flush()
        return _to_entity(row)

    async def delete(self, conversation_id: uuid.UUID) -> None:
        await self._s.execute(
            sa_delete(ChatHistoryORM).where(ChatHistoryORM.conversation_id == conversation_id)
        )
        await self._s.execute(sa_delete(ConversationORM).where(ConversationORM.id == conversation_id))
        await self._s.flush()

    async def set_title_if_unset(self, conversation_id: uuid.UUID, title: str) -> bool:
        result = await self._s.execute(
            sa_update(ConversationORM)
            .where(
                ConversationORM.id == conversation_id,
                or_(ConversationORM.title.is_(None), ConversationORM.title == ""),
            )
            .values(title=title[:255])
        )
        await self._s.flush()
        return bool(result.rowcount)

    async def list_overviews_for_user(
        self, user_id: uuid.UUID, limit: int = 50
    ) -> list[ConversationOverview]:
        last_at = func.max(ChatHistoryORM.timestamp)
        stmt = (
            select(ConversationORM, last_at.label("last_at"), func.count(ChatHistoryORM.id).label("n"))
            # Inner join: a conversation with no messages never shows up in the sidebar.
            .join(ChatHistoryORM, ChatHistoryORM.conversation_id == ConversationORM.id)
            .where(ConversationORM.user_id == user_id)
            .group_by(ConversationORM.id)
            .order_by(desc(last_at))
            .limit(limit)
        )
        rows = (await self._s.execute(stmt)).all()
        if not rows:
            return []

        ids = [r[0].id for r in rows]
        # First user message per conversation (DISTINCT ON) — fallback label until the AI title exists.
        preview_stmt = (
            select(ChatHistoryORM.conversation_id, ChatHistoryORM.message)
            .where(
                ChatHistoryORM.conversation_id.in_(ids),
                ChatHistoryORM.role == OrmChatRole.USER,
            )
            .distinct(ChatHistoryORM.conversation_id)
            .order_by(ChatHistoryORM.conversation_id, ChatHistoryORM.timestamp.asc())
        )
        previews = {cid: msg for cid, msg in (await self._s.execute(preview_stmt)).all()}

        return [
            ConversationOverview(
                conversation=_to_entity(conv),
                last_message_at=last,
                message_count=int(n),
                preview=(previews.get(conv.id) or "").strip()[:120] or None,
            )
            for conv, last, n in rows
        ]

    async def list_messages(self, conversation_id: uuid.UUID) -> list[ChatMessage]:
        # Select plain columns: the pgvector `embedding` column is large and not needed here.
        stmt = (
            select(
                ChatHistoryORM.id,
                ChatHistoryORM.user_id,
                ChatHistoryORM.role,
                ChatHistoryORM.message,
                ChatHistoryORM.timestamp,
            )
            .where(ChatHistoryORM.conversation_id == conversation_id)
            .order_by(
                ChatHistoryORM.timestamp.asc(),
                case((ChatHistoryORM.role == OrmChatRole.USER, 0), else_=1),
            )
        )
        rows = (await self._s.execute(stmt)).all()
        return [
            ChatMessage(
                id=r.id,
                user_id=r.user_id,
                role=DomainChatRole(r.role.value),
                message=r.message,
                timestamp=r.timestamp,
                conversation_id=conversation_id,
            )
            for r in rows
        ]
