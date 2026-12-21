"""HTTP tests for the sidebar endpoints: GET /api/v1/conversations and
GET /api/v1/conversations/{id}/messages, plus title scheduling on chat turns."""

from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.application.use_cases.conversations import (
    DeleteConversation,
    GetConversationMessages,
    ListConversations,
)
from app.domain.entities import ChatMessage, Conversation, ConversationStatus
from app.domain.value_objects import ChatRole
from app.interfaces.http.deps import (
    get_current_user_id,
    make_delete_conversation,
    make_get_conversation_messages,
    make_list_conversations,
)
from app.main import create_app
from tests.fakes import (
    FakeAsyncUnitOfWork,
    FakeChatRepository,
    FakeConversationRepository,
    FakeSessionSummaryRepository,
    FakeUserMemoryRepository,
)
from tests.interfaces.http.routers.v1.test_chat import _client as _chat_client

T0 = datetime(2026, 12, 1, 9, 0, tzinfo=timezone.utc)


def _seed(user_id: uuid.UUID):
    chat = FakeChatRepository()
    titled = Conversation(id=uuid.uuid4(), user_id=user_id, title="Better Sleep Routine",
                          status=ConversationStatus.ENDED)
    untitled = Conversation(id=uuid.uuid4(), user_id=user_id)
    for conv, base, q in ((titled, 0, "How can I sleep better?"), (untitled, 120, "Is ginger tea ok?")):
        for i, (role, text) in enumerate(((ChatRole.USER, q), (ChatRole.ASSISTANT, "Sure, here is some guidance."))):
            chat.add(ChatMessage(id=uuid.uuid4(), user_id=user_id, role=role, message=text,
                                 timestamp=T0 + timedelta(minutes=base), conversation_id=conv.id))
    return FakeConversationRepository([titled, untitled], chat_repo=chat), titled, untitled


def _client(user_id: uuid.UUID | None, repo: FakeConversationRepository) -> TestClient:
    app = create_app()
    if user_id is not None:
        app.dependency_overrides[get_current_user_id] = lambda: user_id
    app.dependency_overrides[make_list_conversations] = lambda: ListConversations(conversations=repo)
    app.dependency_overrides[make_get_conversation_messages] = lambda: GetConversationMessages(
        conversations=repo
    )
    app.dependency_overrides[make_delete_conversation] = lambda: DeleteConversation(
        conversations=repo,
        summaries=FakeSessionSummaryRepository(),
        user_memories=FakeUserMemoryRepository(),
        uow=FakeAsyncUnitOfWork(),
    )
    return TestClient(app)


def test_history_endpoints_require_authentication() -> None:
    client = _client(None, FakeConversationRepository())
    assert client.get("/api/v1/conversations").status_code == 401
    assert client.get(f"/api/v1/conversations/{uuid.uuid4()}/messages").status_code == 401
    assert client.delete(f"/api/v1/conversations/{uuid.uuid4()}").status_code == 401


def test_list_returns_chats_newest_first_with_title_or_preview() -> None:
    user_id = uuid.uuid4()
    repo, titled, untitled = _seed(user_id)

    response = _client(user_id, repo).get("/api/v1/conversations")

    assert response.status_code == 200
    items = response.json()["conversations"]
    assert [i["id"] for i in items] == [str(untitled.id), str(titled.id)]
    assert items[0]["title"] is None and items[0]["preview"] == "Is ginger tea ok?"
    assert items[1]["title"] == "Better Sleep Routine" and items[1]["status"] == "ended"
    assert items[1]["message_count"] == 2


def test_list_never_includes_other_users_chats() -> None:
    repo, _, _ = _seed(uuid.uuid4())
    response = _client(uuid.uuid4(), repo).get("/api/v1/conversations")
    assert response.json() == {"conversations": []}


def test_messages_returns_transcript_for_reopening_a_chat() -> None:
    user_id = uuid.uuid4()
    repo, titled, _ = _seed(user_id)

    response = _client(user_id, repo).get(f"/api/v1/conversations/{titled.id}/messages")

    assert response.status_code == 200
    body = response.json()
    assert body["title"] == "Better Sleep Routine"
    assert [(m["role"], m["text"]) for m in body["messages"]] == [
        ("user", "How can I sleep better?"),
        ("assistant", "Sure, here is some guidance."),
    ]


def test_messages_404s_for_someone_elses_chat_and_unknown_ids() -> None:
    repo, titled, _ = _seed(uuid.uuid4())
    client = _client(uuid.uuid4(), repo)
    assert client.get(f"/api/v1/conversations/{titled.id}/messages").status_code == 404
    assert client.get(f"/api/v1/conversations/{uuid.uuid4()}/messages").status_code == 404


def test_chat_turn_schedules_title_generation_for_its_conversation() -> None:
    client = _chat_client(user_id=uuid.uuid4())
    with patch("app.interfaces.http.routers.v1.chat.run_title_generation", new_callable=AsyncMock) as titler:
        response = client.post("/api/v1/chat", json={"message": "Any sleep tips?"})

    assert response.status_code == 200
    titler.assert_awaited_once_with(uuid.UUID(response.json()["conversation_id"]))


def test_safety_blocked_turn_is_not_sent_for_titling() -> None:
    client = _chat_client(user_id=uuid.uuid4())
    with patch("app.interfaces.http.routers.v1.chat.run_title_generation", new_callable=AsyncMock) as titler:
        response = client.post("/api/v1/chat", json={"message": "I have chest pain right now"})

    assert response.json()["blocked"] is True
    titler.assert_not_called()


def test_delete_removes_the_chat_from_the_list_and_returns_204() -> None:
    user_id = uuid.uuid4()
    repo, titled, untitled = _seed(user_id)
    client = _client(user_id, repo)

    response = client.delete(f"/api/v1/conversations/{titled.id}")

    assert response.status_code == 204 and response.content == b""
    remaining = client.get("/api/v1/conversations").json()["conversations"]
    assert [c["id"] for c in remaining] == [str(untitled.id)]
    assert client.get(f"/api/v1/conversations/{titled.id}/messages").status_code == 404


def test_delete_404s_for_someone_elses_chat_and_leaves_it_intact() -> None:
    owner = uuid.uuid4()
    repo, titled, _ = _seed(owner)

    response = _client(uuid.uuid4(), repo).delete(f"/api/v1/conversations/{titled.id}")

    assert response.status_code == 404
    assert len(_client(owner, repo).get("/api/v1/conversations").json()["conversations"]) == 2
