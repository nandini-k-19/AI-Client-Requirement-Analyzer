"""Evidence-based requirement verification, context-aware vague term detection,
question prioritization, deliverables enrichment, and re-analysis diffing.

Never fabricates client quotes, dates, budgets, pages, features, or responsibilities.
"""

from __future__ import annotations

import re
from typing import Any

MISSING_EVIDENCE_TEXT = "Not specified in the original request."
TBC_TEXT = "To be confirmed"

# (term, ambiguity explanation, suggested clarification question)
VAGUE_TERM_SPECS: list[tuple[str, str, str]] = [
    (
        "modern",
        "Style preferences vary widely; 'modern' does not define colors, layout, typography, or visual references.",
        "Which visual style, color palette, or reference websites match the look you want?",
    ),
    (
        "simple",
        "Does not specify how many pages, fields, or user steps should be included.",
        "Which exact pages or actions should be included to keep the website simple?",
    ),
    (
        "professional",
        "Subjective tone descriptor; does not clarify brand voice, layout density, or imagery style.",
        "What brand tone or example websites reflect the professional look you expect?",
    ),
    (
        "user-friendly",
        "General usability goal without defining specific user flows, accessibility needs, or device targets.",
        "Which user actions matter most, and do you need mobile-first or accessibility compliance (e.g., WCAG)?",
    ),
    (
        "quickly",
        "Does not specify a measurable load-time target or project delivery timeline.",
        "Are you referring to page loading speed or a target launch date?",
    ),
    (
        "asap",
        "Urgent label with no concrete calendar deadline or launch milestone.",
        "What exact target launch date or milestone deadline do you need?",
    ),
    (
        "attractive",
        "Subjective aesthetic term without visual guidelines or target audience context.",
        "Who is the target audience, and what visual style or sample sites do you find attractive?",
    ),
    (
        "advanced",
        "Does not name the specific capabilities, integrations, or workflows required.",
        "Which specific advanced features or integrations do you expect in scope?",
    ),
    (
        "best",
        "Subjective superlative without measurable criteria or prioritization.",
        "What specific outcome or metric defines success for this project?",
    ),
    (
        "high quality",
        "Does not define measurable quality standards (performance, testing, content, or media resolution).",
        "Which quality standards matter most (e.g., mobile responsiveness, speed score, SEO, or custom photography)?",
    ),
]

# Context cues that indicate a vague adjective is already grounded in concrete detail
_CONCRETE_CUES = re.compile(
    r"(#[0-9a-fA-F]{3,6}\b|\b\d+\s*(?:-|\s)?\s*(?:field|page|step|second|ms|day|week|month|hour|wcag|px|rem|mb|kb)\b|\b20\d{2}\b|\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}\b)",
    re.IGNORECASE,
)


def _extract_phrase_window(text: str, start: int, end: int, radius: int = 38) -> str:
    """Return a clean verbatim substring from text around [start, end]."""
    left = max(0, start - radius)
    right = min(len(text), end + radius)
    # Snap outward to nearest whitespace boundary when not at string edges
    if left > 0:
        ws = text.rfind(" ", 0, left)
        if ws != -1:
            left = ws + 1
    if right < len(text):
        ws = text.find(" ", right)
        if ws != -1:
            right = ws
    return text[left:right].strip(" ,;.")


def detect_vague_terms(original_text: str) -> list[dict[str, str]]:
    """Detect vague words/expressions in context; skip occurrences already grounded in specifics."""
    if not original_text or not original_text.strip():
        return []

    findings: list[dict[str, str]] = []
    seen_terms: set[str] = set()

    for term, why, question in VAGUE_TERM_SPECS:
        pattern = re.compile(rf"\b{re.escape(term)}\b", re.IGNORECASE)
        for match in pattern.finditer(original_text):
            phrase = _extract_phrase_window(original_text, match.start(), match.end(), radius=28)
            # Context-aware check: if the local phrase gives measurable detail (numbers, dates, hex colors),
            # do not blindly flag it as vague.
            if _CONCRETE_CUES.search(phrase):
                continue
            if term in seen_terms:
                continue
            seen_terms.add(term)
            findings.append(
                {
                    "term": term,
                    "original_phrase": phrase,
                    "reason": why,
                    "suggested_question": question,
                    "classification": "unclear",
                }
            )
            break

    return findings


def _tokenize_meaningful(text: str) -> list[str]:
    stop = {
        "the", "and", "for", "with", "that", "this", "from", "have", "need",
        "want", "will", "should", "must", "into", "about", "your", "our",
        "are", "was", "were", "can", "may", "not", "all", "page", "pages",
        "website", "site", "app", "system", "users", "user", "client",
    }
    words = re.findall(r"[a-zA-Z0-9]{3,}", text.lower())
    return [w for w in words if w not in stop]


def find_evidence_in_text(
    requirement_desc: str,
    original_text: str,
    status: str,
    source: str = "ai",
) -> tuple[str, str | None]:
    """Return (evidence_phrase, clarification_needed) strictly without inventing quotes."""
    if status == "missing":
        return (
            MISSING_EVIDENCE_TEXT,
            "Please confirm whether this item is required and provide details.",
        )

    orig_clean = (original_text or "").strip()
    desc_clean = (requirement_desc or "").strip()

    # Exact substring check first
    if orig_clean and desc_clean and desc_clean.lower() in orig_clean.lower():
        idx = orig_clean.lower().find(desc_clean.lower())
        quote = orig_clean[idx : idx + len(desc_clean)]
        clar = "Please clarify exact scope and acceptance criteria." if status == "unclear" else None
        return (quote, clar)

    # Sentence-level verbatim match based on meaningful keyword overlap
    if orig_clean:
        req_tokens = set(_tokenize_meaningful(desc_clean))
        if req_tokens:
            sentences = [s.strip() for s in re.split(r"(?<=[.!?;\n])\s+", orig_clean) if s.strip()]
            best_sentence = ""
            best_score = 0
            for sent in sentences:
                sent_tokens = set(_tokenize_meaningful(sent))
                overlap = len(req_tokens & sent_tokens)
                if overlap > best_score:
                    best_score = overlap
                    best_sentence = sent
            if best_sentence and (best_score >= 2 or (len(req_tokens) == 1 and best_score == 1)):
                clar = (
                    "Mentioned in the request but needs measurable detail or confirmation."
                    if status == "unclear"
                    else None
                )
                return (best_sentence, clar)

    # If explicitly added/confirmed by the user after the original request, report honestly
    if source == "client" and status == "confirmed":
        return (desc_clean, None)

    if status == "unclear":
        return (
            "Referenced broadly in project context; exact wording needs clarification.",
            "Please specify the exact expected behavior, scope, or measurable criteria.",
        )

    return (MISSING_EVIDENCE_TEXT, "Confirm this detail before finalizing the brief.")


def infer_question_priority(question_text: str, category: str = "missing") -> str:
    """Assign high / medium / low priority based on scope impact."""
    t = (question_text or "").lower()
    if category == "conflicting" or re.search(
        r"\b(deadline|timeline|budget|cost|payment|pay online|checkout|security|compliance|hipaa|gdpr|conflict|launch date|required)\b",
        t,
    ):
        return "high"
    if re.search(
        r"\b(login|account|auth|role|admin|dashboard|booking|reservation|order|page|feature|integration|api|database|mobile|responsive|responsibilit)\b",
        t,
    ):
        return "medium"
    return "low"


def build_default_deliverables(
    confirmed_reqs: list[str],
    website_pages: list[str],
) -> list[dict[str, Any]]:
    """Build an editable deliverables checklist strictly without auto-confirming unspecified items."""
    items: list[dict[str, Any]] = []
    seen: set[str] = set()
    for page in website_pages:
        p = str(page).strip()
        if not p or p.lower() in seen:
            continue
        seen.add(p.lower())
        is_confirmed = any(p.lower() in r.lower() for r in confirmed_reqs)
        items.append(
            {
                "id": f"del_{len(items) + 1}",
                "title": f"{p} page",
                "completed": False,
                "confirmed": is_confirmed,
            }
        )
    if not items:
        items.append(
            {
                "id": "del_1",
                "title": f"Core website pages ({TBC_TEXT})",
                "completed": False,
                "confirmed": False,
            }
        )
    return items


def enrich_brief_scope(
    *,
    scope: dict[str, Any] | None,
    confirmed_requirements: list[str],
    unclear_requirements: list[str],
    missing_requirements: list[str],
    website_pages: list[str],
    clarification_questions: list[dict[str, Any]],
) -> dict[str, Any]:
    """Ensure every brief scope contains evidence-based BriefReady sections."""
    out = dict(scope) if isinstance(scope, dict) else {}
    out.setdefault("included", list(confirmed_requirements))
    out.setdefault("excluded", [])
    out["confirmed_requirements"] = list(confirmed_requirements)
    out["unclear_requirements"] = list(unclear_requirements)
    out["missing_decisions"] = list(missing_requirements) if missing_requirements else [TBC_TEXT]

    if not out.get("deliverables"):
        out["deliverables"] = build_default_deliverables(confirmed_requirements, website_pages)
    if not out.get("timeline"):
        out["timeline"] = TBC_TEXT
    if not out.get("responsibilities"):
        out["responsibilities"] = TBC_TEXT
    if not out.get("acceptance_criteria"):
        out["acceptance_criteria"] = (
            [f"Verify implemented scope satisfies: {r}" for r in confirmed_requirements[:10]]
            if confirmed_requirements
            else [TBC_TEXT]
        )
    if clarification_questions:
        out["clarification_questions"] = clarification_questions
    else:
        out.setdefault("clarification_questions", [])
    return out


def compute_reanalysis_diff(
    previous_requirements: list[dict[str, str]],
    new_requirements: list[dict[str, str]],
) -> dict[str, list[str]]:
    """Compare previous vs new requirements lists for transparent re-analysis feedback."""
    prev_map = {r["description"].strip().lower(): r for r in previous_requirements if r.get("description")}
    next_map = {r["description"].strip().lower(): r for r in new_requirements if r.get("description")}

    newly_identified: list[str] = []
    modified: list[str] = []
    previously_confirmed: list[str] = []
    newly_missing_or_unclear: list[str] = []

    for key, prev in prev_map.items():
        if prev.get("status") == "confirmed":
            previously_confirmed.append(prev["description"])
        if key in next_map and next_map[key].get("status") != prev.get("status"):
            modified.append(f"{prev['description']} ({prev.get('status')} -> {next_map[key].get('status')})")

    for key, nxt in next_map.items():
        if key not in prev_map:
            newly_identified.append(nxt["description"])
            if nxt.get("status") in ("missing", "unclear"):
                newly_missing_or_unclear.append(nxt["description"])
        elif nxt.get("status") in ("missing", "unclear") and prev_map[key].get("status") != nxt.get("status"):
            newly_missing_or_unclear.append(nxt["description"])

    return {
        "newly_identified": newly_identified,
        "modified": modified,
        "previously_confirmed": previously_confirmed,
        "newly_missing_or_unclear": newly_missing_or_unclear,
    }


_WORD_NUMBERS = {
    "one": "1", "two": "2", "three": "3", "four": "4", "five": "5",
    "six": "6", "seven": "7", "eight": "8", "ten": "10", "twelve": "12",
}


def detect_contradictions(original_text: str) -> list[dict[str, str]]:
    """Detect contradictory timelines or conflicting scope statements without picking one."""
    if not original_text or not original_text.strip():
        return []

    findings: list[dict[str, str]] = []
    # Timeline contradiction check: e.g. "two weeks" vs "four weeks"
    timeline_re = re.compile(
        r"\b(\d+|one|two|three|four|five|six|seven|eight|ten|twelve)\s+(day|days|week|weeks|month|months)\b",
        re.IGNORECASE,
    )
    matches = []
    for m in timeline_re.finditer(original_text):
        raw_num = m.group(1).lower()
        norm_num = _WORD_NUMBERS.get(raw_num, raw_num)
        unit = m.group(2).lower().rstrip("s")
        matches.append((f"{norm_num} {unit}", m.group(0)))

    distinct_timelines = list(dict.fromkeys(k for k, _ in matches))
    if len(distinct_timelines) >= 2:
        phrases = ", ".join(dict.fromkeys(raw for _, raw in matches))
        findings.append(
            {
                "term": "contradictory timeline",
                "original_phrase": phrases,
                "reason": f"Multiple conflicting delivery timelines detected ({' vs '.join(distinct_timelines)}). BriefReady never silently selects one deadline.",
                "suggested_question": f"Which delivery timeline is final ({' or '.join(distinct_timelines)})?",
                "classification": "unclear",
            }
        )

    # Login contradiction check: e.g. "no login" vs "customer login"
    has_no_login = bool(re.search(r"\b(no|without)\s+(login|account|registration|auth)\b", original_text, re.IGNORECASE))
    has_login = bool(re.search(r"\b(customer|user|student|member)\s+(login|account|registration)\b", original_text, re.IGNORECASE))
    if has_no_login and has_login:
        findings.append(
            {
                "term": "contradictory login requirement",
                "original_phrase": "Mentions both no login and user/customer login.",
                "reason": "The request conflicts on whether accounts/login should be included.",
                "suggested_question": "Should the website include user login/registration or stay completely public?",
                "classification": "unclear",
            }
        )

    return findings


def build_gap_analysis(
    original_text: str,
    category: str,
    existing_requirements: list[dict[str, str]],
) -> list[dict[str, str]]:
    """Identify relevant missing project decisions without assuming every project needs auth/payments."""
    combined = " ".join([original_text or ""] + [r.get("description", "") for r in existing_requirements]).lower()
    is_commerce = bool(re.search(r"\b(shop|shopping|e-?commerce|store|cart|checkout|payment|buy|sell|product)\b", combined + " " + (category or "").lower()))

    checks: list[tuple[str, str, str, str, str, str]] = [
        ("Pages", r"\b(\d+|five|home|menu|about|contact|catalog|dashboard|page|pages|landing)\b", "Exact website pages & sitemap", "Defines navigation structure and effort.", "high", "Which exact pages should be included in the website?"),
        ("Features", r"\b(search|cart|payment|login|registration|booking|reservation|form|dashboard|chat|filter|review|order|track)\b", "Specific interactive features", "Prevents scope creep and hidden build effort.", "high", "Which interactive features must be included in version 1?"),
        ("Deadline", r"\b(\d{4}|january|february|march|april|may|june|july|august|september|october|november|december|week|weeks|month|months|day|days|deadline|launch by)\b", "Target launch deadline", "Guides sprint schedule and milestone planning.", "high", "What is your target launch date or deadline?"),
        ("Budget", r"\b(\$|usd|inr|eur|budget|cost|price|pricing|quote)\b", "Project budget range", "Determines scope boundaries and tooling choices.", "high", "What is your approximate budget range for this project?"),
        ("Content responsibilities", r"\b(copywriting|content|photos|images|logo|brand assets|we will provide|client provides)\b", "Who provides text, logos & media", "Avoids launch delays waiting on content.", "medium", "Who will provide the written content, logo, and images?"),
        ("Design references", r"\b(#[0-9a-f]{3,6}|figma|reference|brand guide|palette|wireframe)\b", "Concrete design references or brand guide", "Removes ambiguity around subjective words like 'modern' or 'attractive'.", "medium", "Do you have reference websites, a logo, or a preferred color palette?"),
        ("Technical stack", r"\b(react|next|vue|angular|html|wordpress|shopify|fastapi|django|node|mysql|postgres|sqlite|mongodb)\b", "Preferred framework or CMS", "Affects maintainability and developer handoff.", "medium", "Do you have a preferred technology stack or platform?"),
        ("Hosting & Deployment", r"\b(host|hosting|deploy|deployment|domain|vercel|railway|render|aws|netlify)\b", "Hosting, domain & deployment ownership", "Clarifies launch setup and ongoing costs.", "medium", "Where will the website be hosted, and who owns the domain?"),
        ("Maintenance", r"\b(maintenance|support|update|sla|post-launch|backup)\b", "Post-launch maintenance & support", "Sets clear expectations after delivery.", "low", "Will you need ongoing maintenance or updates after launch?"),
        ("Responsibilities", r"\b(responsible|owner|developer will|client will|team will|handoff)\b", "Clear role & approval responsibilities", "Prevents delays during reviews and sign-off.", "medium", "Who will review and approve each milestone?"),
        ("Acceptance criteria", r"\b(acceptance|criteria|success metric|sign-off|kpi|test case)\b", "Measurable acceptance criteria", "Defines when each deliverable is officially complete.", "high", "How will you decide that each feature is ready to approve?"),
    ]

    if is_commerce:
        checks.append(
            ("Payment provider", r"\b(stripe|razorpay|paypal|square|upi|cashfree|payu|phonepe)\b", "Specific payment gateway provider", "Payment integration cannot be built without choosing a provider.", "high", "Which payment provider should we integrate (e.g., Stripe, Razorpay, PayPal)?")
        )
        checks.append(
            ("User roles & Auth", r"\b(login|register|registration|account|admin|guest checkout|role)\b", "Customer accounts & guest checkout rules", "Determines security, data model, and checkout UX.", "medium", "Should shoppers check out as guests, create accounts, or both?")
        )

    gaps: list[dict[str, str]] = []
    for area, pattern, missing_info, why, priority, question in checks:
        if not re.search(pattern, combined, re.IGNORECASE):
            gaps.append(
                {
                    "area": area,
                    "missing_information": missing_info,
                    "why_it_matters": why,
                    "priority": priority,
                    "suggested_question": question,
                }
            )
    return gaps


def build_quality_report(
    requirements: list[dict[str, str]],
    vague_terms: list[dict[str, str]],
    open_questions: list[dict[str, object]],
) -> dict[str, object]:
    """Compute honest, transparent analysis quality metrics (never a fake correctness score)."""
    total = len(requirements)
    confirmed = sum(1 for r in requirements if r.get("status") == "confirmed")
    unclear = sum(1 for r in requirements if r.get("status") == "unclear")
    missing = sum(1 for r in requirements if r.get("status") == "missing")
    with_evidence = sum(
        1
        for r in requirements
        if r.get("status") != "missing"
        and r.get("evidence_phrase")
        and r.get("evidence_phrase") != MISSING_EVIDENCE_TEXT
    )
    evidence_denominator = max(1, confirmed + unclear)
    coverage_pct = round((with_evidence / evidence_denominator) * 100) if (confirmed + unclear) > 0 else 0
    critical_qs = sum(1 for q in open_questions if str(q.get("priority", "")).lower() == "high")

    return {
        "total_requirements": total,
        "confirmed_count": confirmed,
        "unclear_count": unclear,
        "missing_count": missing,
        "vague_term_count": len(vague_terms),
        "evidence_coverage_pct": coverage_pct,
        "unresolved_critical_questions": critical_qs,
        "needs_human_confirmation": unclear + missing,
        "note": "Evidence coverage measures quote grounding only — it is not proof of factual correctness. Always confirm AI suggestions with the client.",
    }
