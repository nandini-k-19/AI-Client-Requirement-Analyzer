"""PDF export service using ReportLab to generate downloadable project brief PDFs."""

from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import ListFlowable, ListItem, Paragraph, SimpleDocTemplate, Spacer

from app.models import Project, ProjectBrief


def build_brief_pdf_bytes(project: Project, brief: ProjectBrief) -> bytes:
    """Render a clean, formatted developer-ready PDF from a ProjectBrief record."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=0.7 * inch,
        rightMargin=0.7 * inch,
        topMargin=0.7 * inch,
        bottomMargin=0.7 * inch,
        title=f"DevBrief - {brief.title}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "DevBriefTitle",
        parent=styles["Heading1"],
        fontSize=20,
        textColor=colors.HexColor("#1E3A8A"),
        spaceAfter=6,
    )
    meta_style = ParagraphStyle(
        "DevBriefMeta",
        parent=styles["Normal"],
        fontSize=9,
        textColor=colors.HexColor("#475569"),
        spaceAfter=14,
    )
    heading_style = ParagraphStyle(
        "DevBriefSection",
        parent=styles["Heading2"],
        fontSize=12,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=12,
        spaceAfter=5,
    )
    body_style = ParagraphStyle(
        "DevBriefBody",
        parent=styles["Normal"],
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#1E293B"),
    )

    story = [
        Paragraph(escape(brief.title), title_style),
        Paragraph(
            escape(
                f"Category: {project.category}  |  Brief Version: v{brief.version_number}  |  "
                f"Status: {project.status.replace('_', ' ').title()}"
            ),
            meta_style,
        ),
        Paragraph("Original Client Request (Preserved)", heading_style),
        Paragraph(escape(project.original_description), body_style),
        Paragraph("Project Overview", heading_style),
        Paragraph(escape(brief.overview), body_style),
        Paragraph("Problem Statement", heading_style),
        Paragraph(escape(brief.problem_statement), body_style),
    ]

    list_sections = [
        ("Objectives", brief.objectives),
        ("Functional Requirements", brief.functional_requirements),
        ("Non-Functional Requirements", brief.non_functional_requirements),
        ("User Roles", brief.user_roles),
        ("Website Pages", brief.website_pages),
        ("UI/UX Requirements", brief.ui_ux_requirements),
        ("Technical Requirements", brief.technical_requirements),
    ]

    for heading, items in list_sections:
        story.append(Paragraph(heading, heading_style))
        if items:
            flow_items = [
                ListItem(Paragraph(escape(str(item)), body_style), leftIndent=12)
                for item in items
            ]
            story.append(ListFlowable(flow_items, bulletType="bullet", start="•"))
        else:
            story.append(Paragraph("To be confirmed.", body_style))

    # Evidence-based Scope, Deliverables Checklist, Timeline, Responsibilities, Acceptance Criteria
    scope = brief.scope if isinstance(brief.scope, dict) else {}
    for key, label in [
        ("confirmed_requirements", "Confirmed Requirements"),
        ("unclear_requirements", "Unclear Requirements"),
        ("missing_decisions", "Missing Decisions"),
        ("acceptance_criteria", "Acceptance Criteria"),
        ("included", "Scope — Included"),
        ("excluded", "Scope — Excluded"),
        ("open_questions", "Open Questions / Unresolved"),
    ]:
        vals = scope.get(key)
        if isinstance(vals, list) and vals:
            story.append(Paragraph(label, heading_style))
            story.append(
                ListFlowable(
                    [ListItem(Paragraph(escape(str(v)), body_style), leftIndent=12) for v in vals],
                    bulletType="bullet",
                )
            )

    deliverables = scope.get("deliverables")
    if isinstance(deliverables, list) and deliverables:
        story.append(Paragraph("Deliverables Checklist", heading_style))
        del_items = []
        for d in deliverables:
            if isinstance(d, dict):
                mark = "[x]" if d.get("completed") else "[ ]"
                status_tag = "Confirmed" if d.get("confirmed") else "To be confirmed"
                del_items.append(
                    ListItem(
                        Paragraph(escape(f"{mark} {d.get('title', 'Deliverable')} ({status_tag})"), body_style),
                        leftIndent=12,
                    )
                )
            else:
                del_items.append(ListItem(Paragraph(escape(f"[ ] {d}"), body_style), leftIndent=12))
        story.append(ListFlowable(del_items, bulletType="bullet", start="•"))

    story.append(Paragraph("Timeline", heading_style))
    story.append(Paragraph(escape(str(scope.get("timeline") or "To be confirmed")), body_style))

    story.append(Paragraph("Responsibilities", heading_style))
    story.append(Paragraph(escape(str(scope.get("responsibilities") or "To be confirmed")), body_style))

    clar_qs = scope.get("clarification_questions")
    if isinstance(clar_qs, list) and clar_qs:
        story.append(Paragraph("Client Clarification Questions", heading_style))
        q_items = []
        for q in clar_qs:
            if isinstance(q, dict):
                pr = str(q.get("priority", "medium")).upper()
                q_items.append(
                    ListItem(
                        Paragraph(escape(f"[{pr}] {q.get('question_text', '')}"), body_style),
                        leftIndent=12,
                    )
                )
            else:
                q_items.append(ListItem(Paragraph(escape(str(q)), body_style), leftIndent=12))
        story.append(ListFlowable(q_items, bulletType="bullet", start="•"))

    story.append(Spacer(1, 0.25 * inch))
    story.append(
        Paragraph(
            escape("Generated by DevBrief — AI-Powered Three-Screen Website Development Platform."),
            meta_style,
        )
    )

    doc.build(story)
    return buffer.getvalue()
