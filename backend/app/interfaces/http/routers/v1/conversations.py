"""Conversation lifecycle endpoints — the API side of 'Session Persistence'."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, BackgroundTasks, Depends, Response, status

from app.application.use_cases.conversations import (
    DeleteConversation,
    EndConversation,
    GetConversationMessages,
    ListConversations,
)
from app.domain.services.reply_style import style_reply
from app.infrastructure.background.summary_worker import run_janitor
from app.interfaces.http.deps import (
    get_current_user_id,
    make_delete_conversation,
    make_end_conversation,
    make_get_conversation_messages,
    make_list_conversations,
)
from app.interfaces.http.schemas.conversation import (
    ConversationListItem,
    ConversationListResponse,
    ConversationMessageOut,
    ConversationMessagesResponse,
    EndConversationResponse,
)

router = APIRouter(prefix="/api/v1", tags=["conversations"])


@router.get(
    "/conversations",
    response_model=ConversationListResponse,
    summary="List the caller's chats for the sidebar (most recently active first).",
)
async def list_conversations(
    user_id: uuid.UUID = Depends(get_current_user_id),
    uc: ListConversations = Depends(make_list_conversations),
) -> ConversationListResponse:
    overviews = await uc.execute(user_id=user_id)
    return ConversationListResponse(
        conversations=[
            ConversationListItem(
                id=o.conversation.id,
                title=o.conversation.title,
                preview=o.preview,
                status=o.conversation.status.value,
                created_at=o.conversation.created_at,
                last_message_at=o.last_message_at,
                message_count=o.message_count,
            )
            for o in overviews
        ]
    )


@router.get(
    "/conversations/{conversation_id}/messages",
    response_model=ConversationMessagesResponse,
    summary="Full transcript of one chat, so the user can pick up where they left off.",
)
async def get_conversation_messages(
    conversation_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_current_user_id),
    uc: GetConversationMessages = Depends(make_get_conversation_messages),
) -> ConversationMessagesResponse:
    conversation, messages = await uc.execute(conversation_id=conversation_id, user_id=user_id)
    return ConversationMessagesResponse(
        conversation_id=conversation.id,
        title=conversation.title,
        status=conversation.status.value,
        messages=[
            ConversationMessageOut(
                id=m.id,
                role=m.role.value,
                # Chats saved before reply styling existed may hold Markdown / a boilerplate opener.
                text=style_reply(m.message) if m.role.value == "assistant" else m.message,
                timestamp=m.timestamp,
            )
            for m in messages
        ],
    )


@router.delete(
    "/conversations/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Permanently delete a chat, its messages, its recap and facts learned from it.",
)
async def delete_conversation(
    conversation_id: uuid.UUID,
    user_id: uuid.UUID = Depends(get_current_user_id),
    uc: DeleteConversation = Depends(make_delete_conversation),
) -> Response:
    await uc.execute(conversation_id=conversation_id, user_id=user_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/conversations/{conversation_id}/end",
    response_model=EndConversationResponse,
    status_code=status.HTTP_202_ACCEPTED,
    summary="End a conversation and schedule the Janitor summarization worker.",
)
async def end_conversation(
    conversation_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    user_id: uuid.UUID = Depends(get_current_user_id),
    uc: EndConversation = Depends(make_end_conversation),
) -> EndConversationResponse:
    """Marks the conversation `ENDED` and kicks off summarization in the background.

    The response returns immediately (202) — summarization + title generation
    happen asynchronously via `run_janitor`. Calling this twice on an already-
    ended conversation is a no-op (no duplicate Janitor run, no duplicate
    `SessionSummary` row); `summary_pending` tells the caller whether a new
    summarization run was actually scheduled.
    """
    result = await uc.execute(conversation_id=conversation_id, user_id=user_id)

    if not result.already_ended:
        background_tasks.add_task(run_janitor, conversation_id)

    return EndConversationResponse(
        conversation_id=conversation_id,
        status=result.conversation.status.value,
        summary_pending=not result.already_ended,
    )
