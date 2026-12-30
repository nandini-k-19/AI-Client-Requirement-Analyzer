"""Comprehensive test suite for the unified DevBrief FastAPI backend."""

from collections.abc import Generator
import json
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import inspect
from sqlalchemy.orm import Session, sessionmaker

from app.ai import GeminiAIClient, get_ai_client
from app.database import Base, build_engine, get_db, init_db
from app.main import create_app
from app.utils.config import Settings, get_settings

MOCK_ANALYSIS = {
    "intent": "Build a modern restaurant website with menu viewing and table reservations.",
    "summary": "Core menu and booking intent detected; ordering, payments, and hours are missing.",
    "requirements": [
        {
            "description": "Display a modern restaurant website with menu browsing.",
            "requirement_type": "Functional",
            "status": "confirmed",
        },
        {
            "description": "Online food ordering and delivery/pickup flow not specified.",
            "requirement_type": "Functional",
            "status": "missing",
        },
        {
            "description": "Payment gateway support not specified.",
            "requirement_type": "Functional",
            "status": "missing",
        },
        {
            "description": "Table reservation confirmation workflow is unclear.",
            "requirement_type": "Business Rule",
            "status": "unclear",
        },
    ],
    "clarification_questions": [
        {
            "question_key": "food_ordering",
            "question_text": "Do you need online food ordering with checkout?",
            "category": "missing",
            "is_required": True,
        },
        {
            "question_key": "table_reservations",
            "question_text": "Should table bookings be instant or approved by restaurant staff?",
            "category": "unclear",
            "is_required": True,
        },
    ],
    "recommended_features": [
        {
            "name": "Interactive Menu",
            "description": "Browse dishes by category and dietary tags.",
            "reason": "Essential for restaurant websites.",
            "priority": "high",
        },
        {
            "name": "Table Reservation System",
            "description": "Allow guests to book tables with date, time, and party size.",
            "reason": "Directly supports dine-in guests.",
            "priority": "high",
        },
        {
            "name": "Online Food Ordering",
            "description": "Cart and pickup/delivery order placement.",
            "reason": "Increases restaurant revenue.",
            "priority": "medium",
        },
    ],
}

MOCK_BRIEF = {
    "title": "Spice Garden Restaurant",
    "overview": "A modern responsive website for Spice Garden featuring menu discovery, table reservations, and contact details.",
    "problem_statement": "Customers currently call to view the menu and book tables, causing missed bookings.",
    "objectives": [
        "Present the restaurant menu cleanly on mobile and desktop",
        "Enable digital table reservation requests",
    ],
    "functional_requirements": [
        "Interactive Menu with category filters",
        "Table Reservation System with staff confirmation",
    ],
    "non_functional_requirements": ["Mobile responsive", "HTTPS security", "Fast page loads"],
    "user_roles": ["Guest", "Restaurant Staff Admin"],
    "website_pages": ["Home", "Menu", "Reservations", "Contact", "Admin Dashboard"],
    "ui_ux_requirements": ["Warm restaurant palette", "Prominent Book a Table CTA"],
    "technical_requirements": ["React (Vite) + Tailwind CSS", "FastAPI REST API", "MySQL 8.0"],
    "scope": {
        "included": ["Interactive Menu", "Table Reservation System"],
        "excluded": ["Online Food Ordering"],
        "open_questions": [],
    },
}


def _gemini_envelope(payload: dict) -> dict:
    return {
        "candidates": [
            {"content": {"parts": [{"text": json.dumps(payload)}]}}
        ]
    }


@pytest.fixture()
def test_settings() -> Settings:
    return Settings(
        app_env="test",
        database_url="sqlite:///:memory:",
        jwt_secret_key="unit-test-secret-key-at-least-32-chars-long",
        gemini_api_key="test-gemini-key",
        gemini_model="gemini-2.0-flash",
        ai_max_retries=1,
    )


@pytest.fixture()
def db_session(tmp_path: Path) -> Generator[tuple[Session, object], None, None]:
    eng = build_engine(f"sqlite:///{tmp_path / 'unified_test.db'}")
    init_db(eng)
    TestingSession = sessionmaker(bind=eng, autoflush=False, autocommit=False, expire_on_commit=False)
    session = TestingSession()
    try:
        yield session, eng
    finally:
        session.close()
        eng.dispose()


def _make_client(
    session: Session,
    settings: Settings,
    monkeypatch: pytest.MonkeyPatch,
    ai_handler=None,
) -> TestClient:
    monkeypatch.setattr("app.main.init_db", lambda: None)
    monkeypatch.setattr("app.main.check_db_connection", lambda: (True, "ok"))

    def handler(request: httpx.Request) -> httpx.Response:
        if ai_handler is not None:
            return ai_handler(request)
        body = request.content.decode("utf-8")
        if "creating a developer-ready Project Brief" in body:
            return httpx.Response(200, json=_gemini_envelope(MOCK_BRIEF))
        return httpx.Response(200, json=_gemini_envelope(MOCK_ANALYSIS))

    ai_client = GeminiAIClient(settings=settings, transport=httpx.MockTransport(handler))
    app = create_app()
    app.dependency_overrides[get_db] = lambda: (yield session)
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_ai_client] = lambda: ai_client
    return TestClient(app)


def test_all_nine_tables_created(db_session) -> None:
    _, eng = db_session
    expected = {
        "users",
        "projects",
        "requirements",
        "clarification_questions",
        "client_answers",
        "feature_recommendations",
        "project_briefs",
        "demo_approvals",
        "project_revisions",
    }
    assert set(inspect(eng).get_table_names()) == expected
    assert set(Base.metadata.tables.keys()) == expected


def test_full_restaurant_e2e_workflow_and_roles(
    db_session, test_settings: Settings, monkeypatch: pytest.MonkeyPatch
) -> None:
    session, _ = db_session
    with _make_client(session, test_settings, monkeypatch) as client:
        # 1. Register client & developer
        c_reg = client.post(
            "/auth/register",
            json={
                "name": "Asha Client",
                "email": "asha@restaurant.com",
                "password": "StrongPassword@123",
                "role": "client",
            },
        )
        assert c_reg.status_code == 201
        c_headers = {"Authorization": f"Bearer {c_reg.json()['access_token']}"}

        d_reg = client.post(
            "/auth/register",
            json={
                "name": "Vamshi Dev",
                "email": "vamshi@devbrief.com",
                "password": "StrongPassword@123",
                "role": "developer",
            },
        )
        assert d_reg.status_code == 201
        d_headers = {"Authorization": f"Bearer {d_reg.json()['access_token']}"}

        # Developer cannot create projects
        assert (
            client.post(
                "/projects",
                headers=d_headers,
                json={
                    "title": "Blocked",
                    "category": "Restaurant Website",
                    "original_description": "Developer attempting to create project.",
                },
            ).status_code
            == 403
        )

        # 2. Client creates restaurant project with incomplete description
        proj = client.post(
            "/projects",
            headers=c_headers,
            json={
                "title": "Spice Garden Restaurant",
                "category": "Restaurant Website",
                "original_description": "I need a modern website for my restaurant.",
            },
        )
        assert proj.status_code == 201
        project_id = proj.json()["id"]

        # Developer cannot view unapproved project
        assert client.get(f"/projects/{project_id}", headers=d_headers).status_code == 403

        # 3. Screen 1: add requirement, run AI analysis, answer questions, confirm
        assert (
            client.post(
                f"/projects/{project_id}/requirements",
                headers=c_headers,
                json={
                    "description": "Show our restaurant menu clearly.",
                    "requirement_type": "Functional",
                    "status": "confirmed",
                },
            ).status_code
            == 201
        )
        analysis = client.post(f"/projects/{project_id}/analyze", headers=c_headers)
        assert analysis.status_code == 200
        a_body = analysis.json()
        assert len(a_body["confirmed"]) >= 1
        assert len(a_body["missing"]) == 2
        assert len(a_body["unclear"]) == 1

        questions = client.get(f"/projects/{project_id}/questions", headers=c_headers).json()
        assert len(questions) == 2

        ans_res = client.post(
            f"/projects/{project_id}/answers",
            headers=c_headers,
            json={
                "answers": [
                    {
                        "question_id": q["id"],
                        "answer_text": f"Confirmed answer for {q['question_key']}",
                    }
                    for q in questions
                ]
            },
        )
        assert ans_res.status_code == 200
        assert all(q["status"] == "answered" for q in ans_res.json())

        # Re-running analyze never duplicates answered questions
        client.post(f"/projects/{project_id}/analyze", headers=c_headers)
        questions_after = client.get(f"/projects/{project_id}/questions", headers=c_headers).json()
        assert len(questions_after) == 2

        # Generating brief before confirming requirements fails with 409
        assert (
            client.post(f"/projects/{project_id}/brief/generate", headers=c_headers).status_code
            == 409
        )

        assert client.post(f"/projects/{project_id}/confirm", headers=c_headers).status_code == 200

        # 4. Screen 2: accept/reject AI features + add custom feature
        feats = client.get(f"/projects/{project_id}/features", headers=c_headers).json()
        f_map = {f["name"]: f["id"] for f in feats}
        assert (
            client.put(
                f"/projects/{project_id}/features/{f_map['Interactive Menu']}",
                headers=c_headers,
                json={"selection": "yes"},
            ).status_code
            == 200
        )
        assert (
            client.put(
                f"/projects/{project_id}/features/{f_map['Online Food Ordering']}",
                headers=c_headers,
                json={"selection": "no"},
            ).status_code
            == 200
        )
        custom = client.post(
            f"/projects/{project_id}/features",
            headers=c_headers,
            json={
                "name": "Chef Story Section",
                "description": "Highlight our chef's background and kitchen story.",
                "priority": "low",
            },
        )
        assert custom.status_code == 201
        assert custom.json()["selection"] == "yes"

        # 5. Screen 3: generate brief, edit, export PDF
        brief = client.post(f"/projects/{project_id}/brief/generate", headers=c_headers)
        assert brief.status_code == 201
        assert brief.json()["version_number"] == 1

        edited_payload = {**MOCK_BRIEF, "overview": "Updated modern restaurant website overview."}
        edited = client.put(
            f"/projects/{project_id}/brief",
            headers=c_headers,
            json=edited_payload,
        )
        assert edited.status_code == 200
        assert edited.json()["version_number"] == 2

        pdf = client.get(f"/projects/{project_id}/brief/pdf", headers=c_headers)
        assert pdf.status_code == 200
        assert pdf.headers["content-type"] == "application/pdf"
        assert pdf.content.startswith(b"%PDF")

        # 6. Demo preview, request changes, then approve
        demo = client.get(f"/projects/{project_id}/demo", headers=c_headers)
        assert demo.status_code == 200
        assert "Menu" in demo.json()["nav_items"]
        assert "Reservations" in demo.json()["nav_items"]

        chg = client.post(
            f"/projects/{project_id}/demo/request-changes",
            headers=c_headers,
            json={"feedback": "Please add weekend brunch hours."},
        )
        assert chg.status_code == 200
        assert chg.json()["demo_status"] == "changes_requested"

        appr = client.post(
            f"/projects/{project_id}/demo/approval",
            headers=c_headers,
            json={"comment": "Looks great now!"},
        )
        assert appr.status_code == 200
        assert appr.json()["demo_status"] == "approved"

        # Developer can now view approved project (read-only)
        assert client.get(f"/projects/{project_id}", headers=d_headers).status_code == 200
        assert client.get(f"/projects/{project_id}/brief", headers=d_headers).status_code == 200
        assert (
            client.put(
                f"/projects/{project_id}",
                headers=d_headers,
                json={"title": "Dev cannot edit"},
            ).status_code
            == 403
        )


def test_unauthorized_and_ai_failures(
    db_session, test_settings: Settings, monkeypatch: pytest.MonkeyPatch
) -> None:
    session, _ = db_session

    # 1. Missing API key returns clear 503
    no_key_settings = Settings(
        app_env="test",
        database_url="sqlite:///:memory:",
        jwt_secret_key="unit-test-secret-key-at-least-32-chars-long",
        gemini_api_key="",
    )
    with _make_client(session, no_key_settings, monkeypatch) as client:
        assert client.get("/projects").status_code == 401
        tok = client.post(
            "/auth/register",
            json={
                "name": "Owner",
                "email": "owner@example.com",
                "password": "StrongPassword@123",
                "role": "client",
            },
        ).json()["access_token"]
        h = {"Authorization": f"Bearer {tok}"}
        pid = client.post(
            "/projects",
            headers=h,
            json={
                "title": "AI Error Test",
                "category": "Restaurant Website",
                "original_description": "Testing missing Gemini key behavior.",
            },
        ).json()["id"]
        res = client.post(f"/projects/{pid}/analyze", headers=h)
        assert res.status_code == 503
        assert res.json()["error"]["code"] == "AI_NOT_CONFIGURED"

    # 2. Invalid JSON from Gemini returns 502 after retry
    with _make_client(
        session,
        test_settings,
        monkeypatch,
        ai_handler=lambda _req: httpx.Response(
            200,
            json={"candidates": [{"content": {"parts": [{"text": "not valid json"}]}}]},
        ),
    ) as client:
        tok = client.post(
            "/auth/login",
            json={"email": "owner@example.com", "password": "StrongPassword@123"},
        ).json()["access_token"]
        h = {"Authorization": f"Bearer {tok}"}
        pids = client.get("/projects", headers=h).json()
        res = client.post(f"/projects/{pids[0]['id']}/analyze", headers=h)
        assert res.status_code == 502
        assert res.json()["error"]["code"] == "AI_INVALID_RESPONSE"


def test_requirement_edit_delete_project_rename_and_password_reset(
    db_session, test_settings: Settings, monkeypatch: pytest.MonkeyPatch
) -> None:
    from datetime import datetime, timedelta, timezone
    from app.models import User
    from app.utils.security import generate_reset_token

    session, _ = db_session
    with _make_client(session, test_settings, monkeypatch) as client:
        reg = client.post(
            "/auth/register",
            json={
                "name": "Asha Client",
                "email": "editflow@example.com",
                "password": "StrongPassword@123",
                "role": "client",
            },
        ).json()
        h = {"Authorization": f"Bearer {reg['access_token']}"}

        # Create & rename project + category
        pid = client.post(
            "/projects",
            headers=h,
            json={
                "title": "Old Name",
                "category": "Restaurant Website",
                "original_description": "Need a modern website for my cafe.",
            },
        ).json()["id"]
        renamed = client.put(
            f"/projects/{pid}",
            headers=h,
            json={"title": "Fresh Bistro", "category": "Other Website"},
        )
        assert renamed.status_code == 200
        assert renamed.json()["title"] == "Fresh Bistro"
        assert renamed.json()["category"] == "Other Website"
        assert renamed.json()["original_description"] == "Need a modern website for my cafe."

        # Add, edit, and delete individual requirement
        req_id = client.post(
            f"/projects/{pid}/requirements",
            headers=h,
            json={"description": "Initial requirement text", "status": "unclear"},
        ).json()["id"]
        upd = client.put(
            f"/projects/{pid}/requirements/{req_id}",
            headers=h,
            json={"description": "Updated confirmed requirement", "status": "confirmed"},
        )
        assert upd.status_code == 200
        assert upd.json()["description"] == "Updated confirmed requirement"
        assert upd.json()["status"] == "confirmed"

        dele = client.delete(f"/projects/{pid}/requirements/{req_id}", headers=h)
        assert dele.status_code == 204
        assert client.get(f"/projects/{pid}/analysis", headers=h).json()["confirmed"] == []

        # Forgot/reset password flow (anti-enumeration + hashed token expiry + single-use)
        r1 = client.post("/auth/forgot-password", json={"email": "editflow@example.com"})
        r2 = client.post("/auth/forgot-password", json={"email": "nobody@example.com"})
        assert r1.status_code == 200 and r2.status_code == 200
        assert r1.json()["message"] == r2.json()["message"]

        raw_token, token_hash = generate_reset_token()
        user = session.query(User).filter_by(email="editflow@example.com").one()
        user.reset_token_hash = token_hash
        user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(minutes=15)
        session.commit()

        reset_ok = client.post(
            "/auth/reset-password",
            json={"token": raw_token, "new_password": "BrandNewPassword@456"},
        )
        assert reset_ok.status_code == 200
        # Token cannot be reused
        assert (
            client.post(
                "/auth/reset-password",
                json={"token": raw_token, "new_password": "AnotherPassword@789"},
            ).status_code
            == 400
        )
        # Login succeeds with new password
        assert (
            client.post(
                "/auth/login",
                json={"email": "editflow@example.com", "password": "BrandNewPassword@456"},
            ).status_code
            == 200
        )


def test_dynamic_feature_management_chat_and_cross_screen_sync(
    db_session, test_settings: Settings, monkeypatch: pytest.MonkeyPatch
) -> None:
    session, _ = db_session

    mock_more_features = {
        "recommended_features": [
            {
                "name": "Interactive Menu",  # Duplicate — must be skipped!
                "description": "Duplicate menu item.",
                "reason": "Already exists.",
                "priority": "high",
            },
            {
                "name": "Loyalty Points Program",
                "description": "Reward repeat diners with points and coupons.",
                "reason": "Drives repeat visits.",
                "priority": "medium",
            },
        ]
    }
    mock_chat = {
        "reply": "I suggest adding online payment tracking as an unclear requirement pending client confirmation.",
        "proposed_actions": [
            {
                "action_type": "add_requirement",
                "label": "Add unclear requirement: Online payment tracking",
                "target_id": None,
                "payload": {
                    "description": "Confirm whether online payment tracking is required.",
                    "requirement_type": "Functional",
                    "status": "unclear",
                },
            }
        ],
    }

    def dynamic_ai_handler(request: httpx.Request) -> httpx.Response:
        body = request.content.decode("utf-8")
        if "Suggest 3 to 5 NEW website features" in body:
            return httpx.Response(200, json=_gemini_envelope(mock_more_features))
        if "DevBrief's dynamic AI project assistant" in body:
            return httpx.Response(200, json=_gemini_envelope(mock_chat))
        if "creating a developer-ready Project Brief" in body:
            return httpx.Response(200, json=_gemini_envelope(MOCK_BRIEF))
        return httpx.Response(200, json=_gemini_envelope(MOCK_ANALYSIS))

    with _make_client(session, test_settings, monkeypatch, ai_handler=dynamic_ai_handler) as client:
        reg = client.post(
            "/auth/register",
            json={
                "name": "Sync Owner",
                "email": "syncowner@example.com",
                "password": "StrongPassword@123",
                "role": "client",
            },
        ).json()
        h = {"Authorization": f"Bearer {reg['access_token']}"}

        # Create project, analyze, confirm, generate brief v1, and approve demo
        pid = client.post(
            "/projects",
            headers=h,
            json={
                "title": "Spice Garden Dynamic",
                "category": "Restaurant Website",
                "original_description": "I need a modern website for my restaurant.",
            },
        ).json()["id"]
        client.post(f"/projects/{pid}/analyze", headers=h)
        client.post(f"/projects/{pid}/confirm", headers=h)

        feats = client.get(f"/projects/{pid}/features", headers=h).json()
        menu_feat = next(f for f in feats if f["name"] == "Interactive Menu")
        order_feat = next(f for f in feats if f["name"] == "Online Food Ordering")
        assert (
            client.put(
                f"/projects/{pid}/features/{menu_feat['id']}",
                headers=h,
                json={"selection": "yes"},
            ).status_code
            == 200
        )

        # Generate brief v1 & approve
        b1 = client.post(f"/projects/{pid}/brief/generate", headers=h)
        assert b1.status_code == 201 and b1.json()["version_number"] == 1
        assert (
            client.post(f"/projects/{pid}/demo/approval", headers=h, json={"comment": "Ship v1"}).status_code
            == 200
        )

        # Recommend more features: skips duplicate, preserves YES choice on Interactive Menu
        rec = client.post(
            f"/projects/{pid}/features/recommend",
            headers=h,
            json={"focus": "retention"},
        )
        assert rec.status_code == 200
        names = [f["name"] for f in rec.json()]
        assert names.count("Interactive Menu") == 1
        assert "Loyalty Points Program" in names
        assert next(f for f in rec.json() if f["name"] == "Interactive Menu")["selection"] == "yes"

        # Chat proposes action WITHOUT mutating requirements DB automatically
        reqs_before = client.get(f"/projects/{pid}/analysis", headers=h).json()["unclear"]
        chat_res = client.post(
            f"/projects/{pid}/chat",
            headers=h,
            json={"message": "What about payment tracking?", "screen": "screen2", "history": []},
        )
        assert chat_res.status_code == 200
        assert len(chat_res.json()["proposed_actions"]) == 1
        reqs_after = client.get(f"/projects/{pid}/analysis", headers=h).json()["unclear"]
        assert len(reqs_after) == len(reqs_before)

        # Editing feature priority & description + deleting unwanted feature resets approval
        upd = client.put(
            f"/projects/{pid}/features/{menu_feat['id']}",
            headers=h,
            json={"description": "Interactive filterable menu with allergens.", "priority": "high"},
        )
        assert upd.status_code == 200
        assert upd.json()["priority"] == "high"
        assert client.delete(f"/projects/{pid}/features/{order_feat['id']}", headers=h).status_code == 204

        # Adding a requirement after feature edits triggers BOTH features_affected & brief_outdated
        client.post(
            f"/projects/{pid}/requirements",
            headers=h,
            json={"description": "Support vegetarian filter tags.", "status": "confirmed"},
        )
        sync = client.get(f"/projects/{pid}/sync-status", headers=h).json()
        assert sync["features_affected"] is True
        assert sync["brief_outdated"] is True
        assert sync["demo_outdated"] is True
        assert sync["approval_was_reset"] is True
        assert sync["is_approved"] is False
        assert "Overview" in sync["outdated_sections"]
        assert "Website Pages" in sync["outdated_sections"]

        # Update Documentation & Demo -> creates v2, clears brief_outdated, preserves original_description
        b2 = client.post(f"/projects/{pid}/sync-update", headers=h)
        assert b2.status_code == 200
        assert b2.json()["version_number"] == 2
        sync_after = client.get(f"/projects/{pid}/sync-status", headers=h).json()
        assert sync_after["brief_outdated"] is False
        assert sync_after["latest_brief_version"] == 2
        assert sync_after["is_approved"] is False
        proj_final = client.get(f"/projects/{pid}", headers=h).json()
        assert proj_final["original_description"] == "I need a modern website for my restaurant."
