"""Exact Section 20 functional test suite for BriefReady (Tests 1–4 + ZIP/HTML/CSS/JS exports)."""

from io import BytesIO
import zipfile
from types import SimpleNamespace

from app.services.evidence_service import (
    MISSING_EVIDENCE_TEXT,
    build_gap_analysis,
    build_quality_report,
    detect_contradictions,
    detect_vague_terms,
    find_evidence_in_text,
)
from app.services.website_generator_service import build_starter_website_zip


def test_1_modern_education_website_quickly():
    req_text = "Build a modern education website quickly."
    vague = detect_vague_terms(req_text)
    terms = {v["term"] for v in vague}
    assert "modern" in terms
    assert "quickly" in terms

    ev_missing, _ = find_evidence_in_text("Required pages", req_text, "missing")
    assert ev_missing == MISSING_EVIDENCE_TEXT

    gaps = build_gap_analysis(req_text, "Education / LMS Website", [])
    areas = {g["area"] for g in gaps}
    assert "Pages" in areas
    assert "Features" in areas
    assert "Deadline" in areas


def test_2_five_page_education_website_with_deadline():
    req_text = (
        "Create a five-page education website with student registration, login and a contact form. "
        "Deliver it by January 20, 2027."
    )
    for phrase in ["five-page education website", "student registration", "contact form", "January 20, 2027"]:
        ev, clar = find_evidence_in_text(phrase, req_text, "confirmed")
        assert phrase.lower() in ev.lower()
        assert clar is None

    # No contradictory timeline
    assert detect_contradictions(req_text) == []
    # Design references & content still flagged as missing gaps
    gaps = build_gap_analysis(req_text, "Education / LMS Website", [])
    areas = {g["area"] for g in gaps}
    assert "Deadline" not in areas
    assert "Design references" in areas
    assert "Content responsibilities" in areas


def test_3_online_shopping_website_attractive_missing_provider():
    req_text = "Develop an online shopping website with product search, cart and payment integration. Make it attractive."
    vague = detect_vague_terms(req_text)
    assert any(v["term"] == "attractive" and v["classification"] == "unclear" for v in vague)

    gaps = build_gap_analysis(req_text, "E-commerce Website", [])
    areas = {g["area"] for g in gaps}
    assert "Payment provider" in areas
    assert any(g["area"] == "Payment provider" and g["priority"] == "high" for g in gaps)

    report = build_quality_report(
        requirements=[
            {"description": "product search", "status": "confirmed", "evidence_phrase": "product search"},
            {"description": "attractive design", "status": "unclear", "evidence_phrase": "Make it attractive"},
            {"description": "payment provider", "status": "missing", "evidence_phrase": MISSING_EVIDENCE_TEXT},
        ],
        vague_terms=vague,
        open_questions=[{"priority": "high"}],
    )
    assert report["total_requirements"] == 3
    assert report["evidence_coverage_pct"] == 100
    assert report["unresolved_critical_questions"] == 1


def test_4_contradictory_timeline_detected():
    req_text = "Build a website with delivery in two weeks. Actually, deliver it in four weeks."
    conflicts = detect_contradictions(req_text)
    assert len(conflicts) == 1
    assert conflicts[0]["term"] == "contradictory timeline"
    assert "two weeks" in conflicts[0]["original_phrase"]
    assert "four weeks" in conflicts[0]["original_phrase"]
    assert conflicts[0]["classification"] == "unclear"


def test_starter_website_zip_contains_complete_bundle():
    project = SimpleNamespace(
        title="EduPortal",
        category="Education / LMS Website",
        original_description="Five-page education website.",
    )
    brief = SimpleNamespace(
        title="EduPortal",
        overview="Student registration and courses.",
        problem_statement="Easy access to classes.",
        website_pages=["Home", "Courses", "Register", "Contact"],
        functional_requirements=["Student registration"],
        objectives=["Simplify enrollment"],
        user_roles=["Student"],
        technical_requirements=["HTML", "CSS", "JS"],
        version_number=1,
    )
    zip_bytes = build_starter_website_zip(project, brief, [])
    with zipfile.ZipFile(BytesIO(zip_bytes), "r") as zf:
        names = set(zf.namelist())
        assert "website/index.html" in names
        assert "website/styles.css" in names
        assert "website/script.js" in names
        assert "website/README.md" in names
        html = zf.read("website/index.html").decode("utf-8")
        assert "EduPortal" in html
