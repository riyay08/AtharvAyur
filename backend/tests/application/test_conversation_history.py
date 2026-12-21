"""Sidebar history: listing chats, reopening one, titling it, and resuming an ended one."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone

import pytest

from app.application.use_cases.conversations import (
    DeleteConversation,
    GetConversationMessages,
    ListConversations,
)
from app.application.use_cases.summarize_session import session_memory_source
from app.application.use_cases.title_conversation import GenerateConversationTitle, clean_title
from app.domain.entities import ChatMessage, Conversation, ConversationStatus, SessionSummary
from app.domain.errors import NotFoundError
from app.domain.value_objects import ChatRole
from tests.fakes import (
    FakeAsyncUnitOfWork,
    FakeChatRepository,
    FakeConversationRepository,
    FakeLLMGateway,
    FakeSessionSummaryRepository,
    FakeUserMemoryRepository,
)

T0 = datetime(2026, 12, 1, 9, 0, tzinfo=timezone.utc)


def _msg(chat: FakeChatRepository, conv: Conversation, role: ChatRole, text: str, minutes: int) -> None:
    chat.add(
        ChatMessage(
            id=uuid.uuid4(), user_id=conv.user_id, role=role, message=text,
            timestamp=T0 + timedelta(minutes=minutes), conversation_id=conv.id,
        )
    )


def _exchange(chat: FakeChatRepository, conv: Conversation, user_text: str, minutes: int) -> None:
    _msg(chat, conv, ChatRole.USER, user_text, minutes)
    _msg(chat, conv, ChatRole.ASSISTANT, "Here is some gentle guidance.", minutes)


# ----------------------------------------------------------------- listing


@pytest.mark.asyncio
async def test_list_conversations_orders_by_latest_activity_and_hides_empty_chats() -> None:
    user_id = uuid.uuid4()
    older = Conversation(id=uuid.uuid4(), user_id=user_id, title="Older chat")
    newer = Conversation(id=uuid.uuid4(), user_id=user_id)
    empty = Conversation(id=uuid.uuid4(), user_id=user_id)
    someone_else = Conversation(id=uuid.uuid4(), user_id=uuid.uuid4())
    chat = FakeChatRepository()
    _exchange(chat, older, "How do I sleep better?", 0)
    _exchange(chat, newer, "What should I eat for lunch?", 60)
    _exchange(chat, someone_else, "private", 90)
    repo = FakeConversationRepository([older, newer, empty, someone_else], chat_repo=chat)

    result = await ListConversations(conversations=repo).execute(user_id=user_id)

    assert [o.conversation.id for o in result] == [newer.id, older.id]
    assert result[0].conversation.title is None
    assert result[0].preview == "What should I eat for lunch?"
    assert result[1].message_count == 2


# ----------------------------------------------------------------- reopening


@pytest.mark.asyncio
async def test_get_messages_returns_transcript_in_order() -> None:
    user_id = uuid.uuid4()
    conv = Conversation(id=uuid.uuid4(), user_id=user_id, title="Sleep")
    chat = FakeChatRepository()
    _exchange(chat, conv, "first question", 0)
    _exchange(chat, conv, "second question", 5)
    repo = FakeConversationRepository([conv], chat_repo=chat)

    got, messages = await GetConversationMessages(conversations=repo).execute(
        conversation_id=conv.id, user_id=user_id
    )

    assert got.id == conv.id
    assert [m.role.value for m in messages] == ["user", "assistant", "user", "assistant"]
    assert messages[2].message == "second question"


@pytest.mark.asyncio
async def test_get_messages_404s_for_other_users_and_unknown_ids() -> None:
    conv = Conversation(id=uuid.uuid4(), user_id=uuid.uuid4())
    uc = GetConversationMessages(conversations=FakeConversationRepository([conv]))

    with pytest.raises(NotFoundError):
        await uc.execute(conversation_id=conv.id, user_id=uuid.uuid4())
    with pytest.raises(NotFoundError):
        await uc.execute(conversation_id=uuid.uuid4(), user_id=conv.user_id)


# ----------------------------------------------------------------- titling


@pytest.mark.asyncio
async def test_title_is_generated_after_first_exchange_and_cleaned() -> None:
    conv = Conversation(id=uuid.uuid4(), user_id=uuid.uuid4())
    chat = FakeChatRepository()
    _exchange(chat, conv, "I keep waking at 3am", 0)
    repo = FakeConversationRepository([conv], chat_repo=chat)
    llm = FakeLLMGateway(conversation_title='"Waking Up At 3am."')

    title = await GenerateConversationTitle(chat_repo=chat, conversations=repo, llm=llm).execute(conv.id)

    assert title == "Waking Up At 3am"
    assert conv.title == "Waking Up At 3am"
    assert llm.last_title_transcript is not None and "waking at 3am" in llm.last_title_transcript


@pytest.mark.asyncio
async def test_title_waits_for_an_assistant_reply() -> None:
    conv = Conversation(id=uuid.uuid4(), user_id=uuid.uuid4())
    chat = FakeChatRepository()
    _msg(chat, conv, ChatRole.USER, "hello", 0)
    llm = FakeLLMGateway()

    out = await GenerateConversationTitle(
        chat_repo=chat, conversations=FakeConversationRepository([conv]), llm=llm
    ).execute(conv.id)

    assert out is None and conv.title is None
    assert "generate_conversation_title" not in llm.calls


@pytest.mark.asyncio
async def test_title_is_never_regenerated_once_set() -> None:
    conv = Conversation(id=uuid.uuid4(), user_id=uuid.uuid4(), title="Existing Title")
    chat = FakeChatRepository()
    _exchange(chat, conv, "hello", 0)
    llm = FakeLLMGateway()

    out = await GenerateConversationTitle(
        chat_repo=chat, conversations=FakeConversationRepository([conv]), llm=llm
    ).execute(conv.id)

    assert out is None and conv.title == "Existing Title"
    assert llm.calls == []  # no LLM spend on every later turn


@pytest.mark.asyncio
async def test_empty_llm_title_leaves_conversation_untitled_for_a_later_retry() -> None:
    conv = Conversation(id=uuid.uuid4(), user_id=uuid.uuid4())
    chat = FakeChatRepository()
    _exchange(chat, conv, "hello", 0)

    out = await GenerateConversationTitle(
        chat_repo=chat,
        conversations=FakeConversationRepository([conv]),
        llm=FakeLLMGateway(conversation_title="  "),
    ).execute(conv.id)

    assert out is None and conv.title is None


def test_clean_title_handles_common_llm_noise() -> None:
    assert clean_title('"Better Sleep Routine"') == "Better Sleep Routine"
    assert clean_title("Title: Managing Acidity.") == "Managing Acidity"
    assert clean_title("**Ashwagandha Safety**\nA second line") == "Ashwagandha Safety"
    assert clean_title("") == ""
    assert len(clean_title("word " * 40)) <= 60


# ----------------------------------------------------------------- deleting


async def _delete_setup(user_id: uuid.UUID):
    keep = Conversation(id=uuid.uuid4(), user_id=user_id, title="Keep me")
    doomed = Conversation(id=uuid.uuid4(), user_id=user_id, title="Delete me")
    chat = FakeChatRepository()
    _exchange(chat, keep, "keep this", 0)
    _exchange(chat, doomed, "delete this", 10)
    conversations = FakeConversationRepository([keep, doomed], chat_repo=chat)
    summaries = FakeSessionSummaryRepository(
        [
            SessionSummary(id=uuid.uuid4(), conversation_id=keep.id, summary_text="keep recap"),
            SessionSummary(id=uuid.uuid4(), conversation_id=doomed.id, summary_text="doomed recap"),
        ]
    )
    memories = FakeUserMemoryRepository()
    await memories.add_fact(user_id=user_id, fact_text="From kept chat", embedding=None,
                            source=session_memory_source(keep.id))
    await memories.add_fact(user_id=user_id, fact_text="From doomed chat", embedding=None,
                            source=session_memory_source(doomed.id))
    await memories.add_fact(user_id=user_id, fact_text="Told us directly", embedding=None, source=None)
    uow = FakeAsyncUnitOfWork()
    uc = DeleteConversation(conversations=conversations, summaries=summaries, user_memories=memories, uow=uow)
    return uc, keep, doomed, chat, conversations, summaries, memories, uow


@pytest.mark.asyncio
async def test_delete_removes_the_chat_its_messages_recap_and_facts_learned_from_it() -> None:
    user_id = uuid.uuid4()
    uc, keep, doomed, chat, conversations, summaries, memories, uow = await _delete_setup(user_id)

    await uc.execute(conversation_id=doomed.id, user_id=user_id)

    assert await conversations.get_by_id(doomed.id) is None
    assert [m.conversation_id for m in chat.messages] == [keep.id, keep.id]  # no orphaned messages
    assert [s.summary_text for s in summaries.summaries] == ["keep recap"]
    assert sorted(f.fact_text for f in memories.facts) == ["From kept chat", "Told us directly"]
    assert uow.commits == 1


@pytest.mark.asyncio
async def test_delete_refuses_other_users_chats_and_changes_nothing() -> None:
    user_id = uuid.uuid4()
    uc, _keep, doomed, chat, conversations, summaries, memories, uow = await _delete_setup(user_id)

    with pytest.raises(NotFoundError):
        await uc.execute(conversation_id=doomed.id, user_id=uuid.uuid4())
    with pytest.raises(NotFoundError):
        await uc.execute(conversation_id=uuid.uuid4(), user_id=user_id)

    assert await conversations.get_by_id(doomed.id) is not None
    assert len(chat.messages) == 4 and len(summaries.summaries) == 2 and len(memories.facts) == 3
    assert uow.commits == 0
