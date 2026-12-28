import os
from datetime import datetime, timezone
from types import SimpleNamespace
from uuid import uuid4

os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+asyncpg://postgres:postgres@localhost:5432/recallos",
)

from fastapi.testclient import TestClient  # noqa: E402
import pytest  # noqa: E402

from app.api.deps import rate_limiter  # noqa: E402
from app.db import get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Habit, LessonActivity, Memory  # noqa: E402


class FakeScalars:
    def __init__(self, items):
        self._items = items

    def all(self):
        return list(self._items)


class FakeResult:
    def __init__(self, items):
        self._items = items

    def scalars(self):
        return FakeScalars(self._items)


class FakeAsyncSession:
    def __init__(self, memories=None, habits=None, lessons=None):
        self.memories = {m.id: m for m in (memories or [])}
        self.habits = {h.id: h for h in (habits or [])}
        self.lessons = {l.id: l for l in (lessons or [])}

    async def get(self, model, obj_id):
        if model is Memory:
            return self.memories.get(obj_id)
        if model is Habit:
            return self.habits.get(obj_id)
        if model is LessonActivity:
            return self.lessons.get(obj_id)
        return None

    def add(self, obj):
        now = datetime.now(timezone.utc)
        if getattr(obj, "id", None) is None:
            obj.id = uuid4()
        if getattr(obj, "created_at", None) is None:
            obj.created_at = now
        if getattr(obj, "updated_at", None) is None:
            obj.updated_at = now
        if isinstance(obj, Habit):
            if getattr(obj, "streak", None) is None:
                obj.streak = 0
            self.habits[obj.id] = obj
        elif isinstance(obj, LessonActivity):
            if getattr(obj, "completed_dates", None) is None:
                obj.completed_dates = []
            self.lessons[obj.id] = obj

    async def execute(self, stmt):
        sql = str(stmt)
        if "FROM memories" in sql:
            return FakeResult(list(self.memories.values()))
        if "FROM habits" in sql:
            return FakeResult(list(self.habits.values()))
        if "FROM lesson_activities" in sql:
            return FakeResult(list(self.lessons.values()))
        return FakeResult([])

    async def commit(self):
        return None

    async def refresh(self, obj):
        return None


def _make_memory(owner_id: str, content: str):
    now = datetime.now(timezone.utc)
    return SimpleNamespace(
        id=uuid4(),
        content=content,
        source="note",
        tags=["systems"],
        metadata_={"owner_id": owner_id},
        embedding=None,
        created_at=now,
        updated_at=now,
    )


@pytest.fixture(autouse=True)
def _reset_env_and_overrides(monkeypatch):
    rate_limiter.reset()
    monkeypatch.setenv("RECALLOS_API_KEYS", "key-alice:alice,key-bob:bob")
    monkeypatch.delenv("RECALLOS_API_KEY", raising=False)
    monkeypatch.delenv("RECALLOS_OWNER_ID", raising=False)
    monkeypatch.delenv("RECALLOS_TRUST_CLIENT_OWNER_HEADER", raising=False)
    yield
    app.dependency_overrides.clear()


def test_spoofed_owner_header_cannot_access_other_owner_memory():
    alice_mem = _make_memory("alice", "Alice private memory")
    fake_db = FakeAsyncSession(memories=[alice_mem])

    async def _override_db():
        yield fake_db

    app.dependency_overrides[get_db] = _override_db
    client = TestClient(app)

    # Bob tries to spoof X-Owner-Id: alice while authenticating with Bob's key
    res = client.get(
        f"/memories/{alice_mem.id}",
        headers={"X-API-Key": "key-bob", "X-Owner-Id": "alice"},
    )
    assert res.status_code == 404

    # Alice accesses her own memory
    ok_res = client.get(
        f"/memories/{alice_mem.id}",
        headers={"X-API-Key": "key-alice", "X-Owner-Id": "bob"},
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["content"] == "Alice private memory"


def test_search_and_related_pass_server_derived_owner_id(monkeypatch):
    alice_mem = _make_memory("alice", "Fixed pgvector index bug")
    fake_db = FakeAsyncSession(memories=[alice_mem])
    captured_owners: list[str | None] = []

    async def _fake_search_hybrid(db, query, **kwargs):
        captured_owners.append(kwargs.get("owner_id"))
        return []

    async def _fake_related(db, memory_id, **kwargs):
        captured_owners.append(kwargs.get("owner_id"))
        return []

    monkeypatch.setattr("app.api.routes.memories.search_hybrid", _fake_search_hybrid)
    monkeypatch.setattr("app.api.routes.memories.find_related_memories", _fake_related)

    async def _override_db():
        yield fake_db

    app.dependency_overrides[get_db] = _override_db
    client = TestClient(app)

    # Bob's search must receive owner_id="bob" even if X-Owner-Id: alice is sent
    search_res = client.post(
        "/memories/search",
        json={"query": "pgvector", "mode": "hybrid"},
        headers={"X-API-Key": "key-bob", "X-Owner-Id": "alice"},
    )
    assert search_res.status_code == 200
    assert captured_owners[-1] == "bob"

    # Alice's related lookup receives owner_id="alice"
    rel_res = client.get(
        f"/memories/{alice_mem.id}/related",
        headers={"X-API-Key": "key-alice", "X-Owner-Id": "bob"},
    )
    assert rel_res.status_code == 200
    assert captured_owners[-1] == "alice"


def test_export_memories_json_and_markdown():
    alice_mem = _make_memory("alice", "Learned asyncpg pooling")
    fake_db = FakeAsyncSession(memories=[alice_mem])

    async def _override_db():
        yield fake_db

    app.dependency_overrides[get_db] = _override_db
    client = TestClient(app)

    json_res = client.get("/memories/export?format=json", headers={"X-API-Key": "key-alice"})
    assert json_res.status_code == 200
    body = json_res.json()
    assert body["count"] == 1
    assert body["items"][0]["content"] == "Learned asyncpg pooling"

    md_res = client.get("/memories/export?format=markdown", headers={"X-API-Key": "key-alice"})
    assert md_res.status_code == 200
    assert "# RecallOS Memory Export" in md_res.text
    assert "Learned asyncpg pooling" in md_res.text


def test_habits_and_lessons_owner_isolation_and_local_date_validation():
    fake_db = FakeAsyncSession()

    async def _override_db():
        yield fake_db

    app.dependency_overrides[get_db] = _override_db
    client = TestClient(app)

    # Create habit as Alice
    h_res = client.post(
        "/habits",
        json={"title": "Morning reading"},
        headers={"X-API-Key": "key-alice"},
    )
    assert h_res.status_code == 201
    habit_id = h_res.json()["id"]

    # Bob cannot toggle Alice's habit
    bob_toggle = client.post(
        f"/habits/{habit_id}/toggle",
        json={"local_date": "2026-12-28"},
        headers={"X-API-Key": "key-bob"},
    )
    assert bob_toggle.status_code == 404

    # Invalid date format is rejected
    bad_date = client.post(
        f"/habits/{habit_id}/toggle",
        json={"local_date": "12/28/2026"},
        headers={"X-API-Key": "key-alice"},
    )
    assert bad_date.status_code == 422

    # Valid YYYY-MM-DD toggle succeeds
    ok_toggle = client.post(
        f"/habits/{habit_id}/toggle",
        json={"local_date": "2026-12-28"},
        headers={"X-API-Key": "key-alice"},
    )
    assert ok_toggle.status_code == 200
    assert ok_toggle.json()["streak"] == 1
    assert ok_toggle.json()["last_completed_date"] == "2026-12-28"

    # Create and toggle lesson as Alice
    l_res = client.post(
        "/lessons",
        json={"title": "DSA Practice"},
        headers={"X-API-Key": "key-alice"},
    )
    assert l_res.status_code == 201
    lesson_id = l_res.json()["id"]

    l_toggle = client.post(
        f"/lessons/{lesson_id}/toggle",
        json={"local_date": "2026-12-28"},
        headers={"X-API-Key": "key-alice"},
    )
    assert l_toggle.status_code == 200
    assert l_toggle.json()["completed_dates"] == ["2026-12-28"]
