"""Give a conversation a short AI-written title for the chat sidebar.

Runs in the background after a turn (see `infrastructure/background/title_worker.py`), so the
user never waits on it. It is a cheap no-op once a title exists, which lets the chat endpoint
schedule it on every turn and have a failed attempt retried on the next one.
"""

from __future__ import annotations

import logging
import re
import uuid
from dataclasses import dataclass

from app.application.ports.llm_gateway import LLMGateway
from app.application.ports.repositories import ChatRepository, ConversationRepository
from app.domain.errors import NotFoundError
from app.domain.services.context_blocks import build_conversation_transcript

logger = logging.getLogger(__name__)

_MAX_TITLE_CHARS = 60
_MAX_MESSAGES = 6
_MAX_CHARS_PER_MESSAGE = 500


def clean_title(raw: str) -> str:
    """Normalize LLM output into a one-line sidebar label ('' if nothing usable)."""
    line = (raw or "").strip().splitlines()[0] if (raw or "").strip() else ""
    line = re.sub(r"^(title\s*[:\-]\s*)", "", line, flags=re.IGNORECASE)
    line = line.strip().strip("\"'`*#").strip().rstrip(".!?:;,")
    line = re.sub(r"\s+", " ", line)
    if len(line) > _MAX_TITLE_CHARS:
        line = line[:_MAX_TITLE_CHARS].rsplit(" ", 1)[0].rstrip(" ,;:-")
    return line


@dataclass(frozen=True, slots=True)
class GenerateConversationTitle:
    chat_repo: ChatRepository
    conversations: ConversationRepository
    llm: LLMGateway

    async def execute(self, conversation_id: uuid.UUID) -> str | None:
        """Returns the new title, or None when nothing was (or needed to be) written."""
        conversation = await self.conversations.get_by_id(conversation_id)
        if conversation is None:
            raise NotFoundError(f"Conversation {conversation_id} not found.")
        if conversation.title:
            return None

        messages = self.chat_repo.list_for_conversation(conversation_id)[:_MAX_MESSAGES]
        if not any(m.role.value == "assistant" for m in messages):
            return None  # wait for the first full exchange

        trimmed = [_truncate(m) for m in messages]
        transcript = build_conversation_transcript(trimmed)
        title = clean_title(self.llm.generate_conversation_title(transcript=transcript))
        if not title:
            return None

        written = await self.conversations.set_title_if_unset(conversation_id, title)
        return title if written else None


def _truncate(message):
    if len(message.message) <= _MAX_CHARS_PER_MESSAGE:
        return message
    from dataclasses import replace

    return replace(message, message=message.message[:_MAX_CHARS_PER_MESSAGE] + "…")
