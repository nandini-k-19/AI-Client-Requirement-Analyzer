"""Safe structured Demo Preview builder (pure JSON — never emits executable JS)."""

from typing import Any

from app.models import DemoApproval, FeatureRecommendation, Project, ProjectBrief
from app.schemas.unified import ApprovalOut, DemoPreviewOut


def build_demo_preview(
    project: Project,
    brief: ProjectBrief,
    features: list[FeatureRecommendation],
    approvals: list[DemoApproval],
) -> DemoPreviewOut:
    accepted = [f.name for f in features if f.selection == "yes"]
    cat_lower = project.category.lower()

    if "restaurant" in cat_lower or "food" in cat_lower or "bakery" in cat_lower:
        nav_items = ["Home", "Menu", "Reservations", "Contact"]
        hero_cta = "Book a Table"
        sections: list[dict[str, Any]] = [
            {
                "id": "menu",
                "title": "Signature Menu",
                "kind": "cards",
                "items": [
                    {"title": "Chef's Starters", "description": "Fresh seasonal appetizers prepared daily."},
                    {"title": "Main Course Specialties", "description": "House favorites crafted with local spices."},
                    {"title": "Desserts & Beverages", "description": "Handcrafted sweets and refreshing drinks."},
                ],
            },
            {
                "id": "reservations",
                "title": "Table Reservation",
                "kind": "reservation_form",
                "items": [
                    {"label": "Guest Name"},
                    {"label": "Date & Time"},
                    {"label": "Party Size"},
                    {"label": "Special Requests"},
                ],
            },
            {
                "id": "contact",
                "title": "Visit & Contact",
                "kind": "contact",
                "items": [
                    {"label": "Hours", "value": "Daily: 11:00 AM – 11:00 PM (sample placeholder)"},
                    {"label": "Phone", "value": "Add your restaurant phone in final build"},
                    {"label": "Address", "value": "Add your street address in final build"},
                ],
            },
        ]
    else:
        pages = brief.website_pages[:5] if brief.website_pages else ["Home", "Features", "About", "Contact"]
        nav_items = list(pages)
        hero_cta = "Explore Features"
        sections = [
            {
                "id": "features",
                "title": "Planned Key Features",
                "kind": "cards",
                "items": [
                    {"title": name, "description": "Confirmed client-selected feature for MVP."}
                    for name in (accepted[:6] or ["Core Website Experience"])
                ],
            },
            {
                "id": "roles",
                "title": "User Roles & Workflows",
                "kind": "list",
                "items": [{"label": r} for r in (brief.user_roles or ["Visitor", "Admin"])],
            },
            {
                "id": "contact",
                "title": "Contact",
                "kind": "contact",
                "items": [
                    {"label": "Overview", "value": "Preview generated from your approved project brief."},
                ],
            },
        ]

    return DemoPreviewOut(
        project_id=project.id,
        title=brief.title,
        category=project.category,
        brief_version=brief.version_number,
        demo_status=project.demo_status,
        is_approved=project.is_approved,
        tagline=brief.overview[:220],
        nav_items=nav_items,
        hero_cta=hero_cta,
        highlights=(brief.objectives[:4] or ["Responsive layout", "Developer-ready structure"]),
        sections=sections,
        accepted_features=accepted,
        approvals=[ApprovalOut.model_validate(a) for a in approvals],
    )
