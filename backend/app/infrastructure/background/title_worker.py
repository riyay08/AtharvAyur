"""Background worker that titles a conversation for the chat sidebar.

Scheduled via FastAPI `BackgroundTasks` after a chat turn, so it runs after the HTTP
response has gone out. Same shape as the Janitor: opens its own DB sessions, logs and
swallows every failure (there is no request left to report to). A failed attempt is simply
retried after the user's next message, because the use case is a no-op once a title exists.
"""

from __future__ import annotations

import logging
import uuid

from app.application.use_cases.title_conversation import GenerateConversationTitle
from app.database import get_async_session_factory, get_session_factory
from app.infrastructure.db.repositories.chat_repository import SqlAlchemyChatRepository
from app.infrastructure.db.repositories.conversation_repository import (
    SqlAlchemyConversationRepository,
)
from app.infrastructure.llm.factory import make_llm_gateway

logger = logging.getLogger(__name__)


async def run_title_generation(conversation_id: uuid.UUID) -> None:
    try:
        llm = make_llm_gateway()
    except Exception:
        logger.exception("Titler: LLM gateway unavailable, skipping conversation %s", conversation_id)
        return

    sync_session = get_session_factory()()
    try:
        async with get_async_session_factory()() as async_session:
            use_case = GenerateConversationTitle(
                chat_repo=SqlAlchemyChatRepository(sync_session),
                conversations=SqlAlchemyConversationRepository(async_session),
                llm=llm,
            )
            try:
                title = await use_case.execute(conversation_id)
            except Exception:
                logger.exception("Titler: failed for conversation %s", conversation_id)
                return
            if title is None:
                return
            await async_session.commit()
            logger.info("Titler: conversation %s titled %r", conversation_id, title)
    finally:
        sync_session.close()
