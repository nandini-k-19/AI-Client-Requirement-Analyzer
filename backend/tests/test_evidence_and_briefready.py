"""Comprehensive BriefReady evidence-based analysis tests across all 5 required scenarios."""

from app.services.evidence_service import (
    MISSING_EVIDENCE_TEXT,
    TBC_TEXT,
    compute_reanalysis_diff,
    detect_vague_terms,
    enrich_brief_scope,
    find_evidence_in_text,
    infer_question_priority,
)


def test_scenario_1_complete_project_request_evidence():
    text = (
        "Build a restaurant website with Home, Menu, and Table Reservations pages. "
        "Include a simple 3-field contact form and launch by May 15, 2027. "
        "Use color palette #285943."
    )
    ev, clar = find_evidence_in_text("Home, Menu, and Table Reservations pages", text, "confirmed")
    assert "Table Reservations" in ev
    assert clar is None
    # Context-aware check: "simple 3-field contact form" has concrete detail, so NOT flagged as vague!
    vague = detect_vague_terms(text)
    assert all(v["term"] != "simple" for v in vague)


def test_scenario_2_vague_project_request_detection():
    text = "I need a modern, simple, professional, user-friendly, attractive website built quickly ASAP with high quality."
    vague = detect_vague_terms(text)
    terms = {v["term"] for v in vague}
    for expected in {"modern", "simple", "professional", "user-friendly", "attractive", "quickly", "asap", "high quality"}:
        assert expected in terms
    for v in vague:
        assert v["classification"] == "unclear"
        assert v["original_phrase"]
        assert v["reason"]
        assert v["suggested_question"].endswith("?")


def test_scenario_3_missing_deadline_no_assumptions():
    text = "Create a portfolio website showing my design case studies."
    ev, clar = find_evidence_in_text("Project launch deadline", text, "missing")
    assert ev == MISSING_EVIDENCE_TEXT
    assert clar is not None
    assert infer_question_priority("What is the target deadline for launch?", "missing") == "high"

    scope = enrich_brief_scope(
        scope={},
        confirmed_requirements=["Display design case studies"],
        unclear_requirements=[],
        missing_requirements=["Target deadline"],
        website_pages=["Portfolio"],
        clarification_questions=[{"question_text": "What is the launch deadline?", "priority": "high"}],
    )
    assert scope["timeline"] == TBC_TEXT
    assert scope["responsibilities"] == TBC_TEXT
    assert "Target deadline" in scope["missing_decisions"]
    # Unspecified deliverable is NEVER auto-confirmed
    assert scope["deliverables"][0]["confirmed"] is False


def test_scenario_4_missing_features_never_invented():
    scope = enrich_brief_scope(
        scope={},
        confirmed_requirements=[],
        unclear_requirements=["Fast checkout"],
        missing_requirements=["Payment gateway"],
        website_pages=[],
        clarification_questions=[],
    )
    assert scope["acceptance_criteria"] == [TBC_TEXT]
    assert scope["deliverables"][0]["confirmed"] is False
    assert TBC_TEXT in scope["deliverables"][0]["title"]


def test_scenario_5_contradictory_request_reanalysis_diff():
    prev = [
        {"description": "Static brochure website with no login", "status": "confirmed"},
        {"description": "Menu display page", "status": "confirmed"},
    ]
    nxt = [
        {"description": "Static brochure website with no login", "status": "conflicting"},
        {"description": "Menu display page", "status": "confirmed"},
        {"description": "Customer login and saved orders", "status": "unclear"},
    ]
    diff = compute_reanalysis_diff(prev, nxt)
    assert "Menu display page" in diff["previously_confirmed"]
    assert any("Static brochure" in m for m in diff["modified"])
    assert "Customer login and saved orders" in diff["newly_identified"]
    assert "Customer login and saved orders" in diff["newly_missing_or_unclear"]
    assert infer_question_priority("Should the site require customer login or stay static?", "conflicting") == "high"
