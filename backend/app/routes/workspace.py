"""Developer workspace dashboard APIs: real DB-driven stats, history, library, connectors & export."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    ClarificationQuestion,
    DemoApproval,
    FeatureRecommendation,
    Project,
    ProjectBrief,
    ProjectImage,
    ProjectRevision,
    Requirement,
    User,
)
from app.utils.config import Settings, get_settings
from app.utils.security import get_current_user

router = APIRouter(prefix="/workspace", tags=["Developer Workspace"])


def _workflow_stage(p: Project) -> str:
    if p.is_approved:
        return "Completed"
    if p.current_brief_version > 0:
        return "Screen 3 — Demo & Create Website"
    if p.requirements_confirmed:
        return "Screen 2 — Recommendations & Documentation"
    return "Screen 1 — Requirements & AI Analysis"


def _classify_activity(desc: str) -> str:
    d = desc.lower()
    if "image" in d:
        return "image_upload"
    if "approved" in d:
        return "approval"
    if "brief" in d or "documentation" in d:
        return "documentation"
    if "chat" in d or "ai" in d or "analysis" in d:
        return "ai_activity"
    if "feature" in d:
        return "feature"
    if "requirement" in d or "answer" in d:
        return "requirement"
    if "created" in d:
        return "project_created"
    return "update"


@router.get("/overview")
def workspace_overview(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, object]:
    """Return real database-driven dashboard metrics, recent activity, and recent projects."""
    projects = db.execute(
        select(Project)
        .where(Project.owner_id == current_user.id)
        .order_by(Project.updated_at.desc())
    ).scalars().all()
    project_ids = [p.id for p in projects]
    proj_map = {p.id: p for p in projects}

    total_projects = len(projects)
    completed_websites = sum(1 for p in projects if p.is_approved)
    websites_in_progress = sum(1 for p in projects if not p.is_approved)
    total_websites = sum(1 for p in projects if p.current_brief_version > 0)

    if project_ids:
        brief_count = (
            db.scalar(
                select(func.count())
                .select_from(ProjectBrief)
                .where(ProjectBrief.project_id.in_(project_ids))
            )
            or 0
        )
        question_count = (
            db.scalar(
                select(func.count())
                .select_from(ClarificationQuestion)
                .where(ClarificationQuestion.project_id.in_(project_ids))
            )
            or 0
        )
        image_rows = db.execute(
            select(ProjectImage).where(ProjectImage.project_id.in_(project_ids))
        ).scalars().all()
        image_count = len(image_rows)
        storage_bytes = sum(img.file_size for img in image_rows)

        revs = db.execute(
            select(ProjectRevision)
            .where(ProjectRevision.project_id.in_(project_ids))
            .order_by(ProjectRevision.created_at.desc())
            .limit(50)
        ).scalars().all()
        ai_rev_count = sum(
            1 for r in revs if _classify_activity(r.description) in ("ai_activity", "documentation")
        )
        req_rows = db.execute(
            select(Requirement).where(Requirement.project_id.in_(project_ids))
        ).scalars().all()
        confirmed_reqs = sum(1 for r in req_rows if r.status == "confirmed")
        unclear_reqs = sum(1 for r in req_rows if r.status == "unclear")
        missing_reqs = sum(1 for r in req_rows if r.status == "missing")
        pending_clarifications = (
            db.scalar(
                select(func.count())
                .select_from(ClarificationQuestion)
                .where(
                    ClarificationQuestion.project_id.in_(project_ids),
                    ClarificationQuestion.status == "open",
                )
            )
            or 0
        )
    else:
        brief_count = 0
        question_count = 0
        image_count = 0
        storage_bytes = 0
        revs = []
        ai_rev_count = 0
        confirmed_reqs = 0
        unclear_reqs = 0
        missing_reqs = 0
        pending_clarifications = 0

    recent_activity = [
        {
            "id": r.id,
            "project_id": r.project_id,
            "project_title": proj_map[r.project_id].title if r.project_id in proj_map else "Project",
            "title": r.description,
            "activity_type": _classify_activity(r.description),
            "status": proj_map[r.project_id].status if r.project_id in proj_map else "updated",
            "changed_by": r.changed_by,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in revs[:12]
    ]

    recent_projects = [
        {
            "id": p.id,
            "title": p.title,
            "category": p.category,
            "status": p.status,
            "workflow_stage": _workflow_stage(p),
            "current_brief_version": p.current_brief_version,
            "is_approved": p.is_approved,
            "created_at": p.created_at.isoformat() if p.created_at else None,
            "updated_at": p.updated_at.isoformat() if p.updated_at else None,
        }
        for p in projects[:6]
    ]

    return {
        "stats": {
            "total_websites": total_websites,
            "websites_in_progress": websites_in_progress,
            "completed_websites": completed_websites,
            "saved_projects": total_projects,
            "total_ai_conversations": ai_rev_count + question_count,
            "documentation_files": brief_count,
            "uploaded_images": image_count,
            "storage_bytes": storage_bytes,
            "confirmed_requirements": confirmed_reqs,
            "unclear_requirements": unclear_reqs,
            "missing_requirements": missing_reqs,
            "pending_clarifications": pending_clarifications,
        },
        "recent_activity": recent_activity,
        "recent_projects": recent_projects,
    }


@router.get("/history")
def workspace_history(
    project_id: int | None = Query(default=None),
    activity_type: str | None = Query(default=None),
    q: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict[str, object]]:
    """Developer-scoped revision & activity timeline with filters."""
    projects = db.execute(
        select(Project).where(Project.owner_id == current_user.id)
    ).scalars().all()
    proj_map = {p.id: p for p in projects}
    if not proj_map:
        return []

    target_ids = [project_id] if (project_id and project_id in proj_map) else list(proj_map.keys())
    if project_id and project_id not in proj_map:
        return []

    revs = db.execute(
        select(ProjectRevision)
        .where(ProjectRevision.project_id.in_(target_ids))
        .order_by(ProjectRevision.created_at.desc())
        .limit(200)
    ).scalars().all()

    out = []
    q_lower = (q or "").strip().lower()
    for r in revs:
        atype = _classify_activity(r.description)
        if activity_type and activity_type != "all" and atype != activity_type:
            continue
        p = proj_map.get(r.project_id)
        if q_lower and q_lower not in r.description.lower() and q_lower not in (p.title.lower() if p else ""):
            continue
        out.append(
            {
                "id": r.id,
                "project_id": r.project_id,
                "project_title": p.title if p else "Project",
                "revision_number": r.revision_number,
                "title": r.description,
                "activity_type": atype,
                "status": p.status if p else "updated",
                "changed_by": r.changed_by,
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
        )
    return out


@router.get("/library")
def workspace_library(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, object]:
    """Developer-scoped file & artifact library grouped by resource type."""
    projects = db.execute(
        select(Project).where(Project.owner_id == current_user.id)
    ).scalars().all()
    proj_map = {p.id: p for p in projects}
    pids = list(proj_map.keys())

    if not pids:
        return {"items": [], "counts": {"images": 0, "documents": 0, "pdfs": 0, "docx": 0, "websites": 0, "demos": 0}}

    images = db.execute(
        select(ProjectImage).where(ProjectImage.project_id.in_(pids)).order_by(ProjectImage.uploaded_at.desc())
    ).scalars().all()
    briefs = db.execute(
        select(ProjectBrief).where(ProjectBrief.project_id.in_(pids)).order_by(ProjectBrief.created_at.desc())
    ).scalars().all()

    items: list[dict[str, object]] = []
    for img in images:
        p = proj_map[img.project_id]
        items.append(
            {
                "id": f"img_{img.id}",
                "raw_id": img.id,
                "project_id": p.id,
                "project_title": p.title,
                "name": img.original_name,
                "category": "image",
                "mime_type": img.mime_type,
                "size_bytes": img.file_size,
                "created_at": img.uploaded_at.isoformat() if img.uploaded_at else None,
                "download_url": f"/projects/{p.id}/images/{img.id}/file",
                "description": img.ai_description,
            }
        )

    for b in briefs:
        p = proj_map[b.project_id]
        safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in p.title)[:40] or "devbrief"
        # Latest brief version exposes DOCX, PDF, and Website exports cleanly
        is_latest = b.version_number == p.current_brief_version
        items.append(
            {
                "id": f"doc_{b.id}",
                "raw_id": b.id,
                "project_id": p.id,
                "project_title": p.title,
                "name": f"{safe}_spec_v{b.version_number}.json",
                "category": "document",
                "mime_type": "application/json",
                "size_bytes": None,
                "created_at": b.created_at.isoformat() if b.created_at else None,
                "download_url": f"/projects/{p.id}/brief" if is_latest else None,
                "description": f"Brief v{b.version_number} ({'Approved' if b.is_finalized else 'Draft'})",
            }
        )
        if is_latest:
            items.append(
                {
                    "id": f"pdf_{b.id}",
                    "raw_id": b.id,
                    "project_id": p.id,
                    "project_title": p.title,
                    "name": f"{safe}_v{b.version_number}.pdf",
                    "category": "pdf",
                    "mime_type": "application/pdf",
                    "size_bytes": None,
                    "created_at": b.created_at.isoformat() if b.created_at else None,
                    "download_url": f"/projects/{p.id}/brief/pdf",
                    "description": f"Formatted PDF brief v{b.version_number}",
                }
            )
            items.append(
                {
                    "id": f"docx_{b.id}",
                    "raw_id": b.id,
                    "project_id": p.id,
                    "project_title": p.title,
                    "name": f"{safe}_v{b.version_number}.docx",
                    "category": "docx",
                    "mime_type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    "size_bytes": None,
                    "created_at": b.created_at.isoformat() if b.created_at else None,
                    "download_url": f"/projects/{p.id}/brief/docx",
                    "description": f"Editable Word specification v{b.version_number}",
                }
            )
            items.append(
                {
                    "id": f"web_{b.id}",
                    "raw_id": b.id,
                    "project_id": p.id,
                    "project_title": p.title,
                    "name": f"{safe}_website_v{b.version_number}.html",
                    "category": "website",
                    "mime_type": "text/html",
                    "size_bytes": None,
                    "created_at": b.created_at.isoformat() if b.created_at else None,
                    "download_url": f"/projects/{p.id}/website?download=true",
                    "description": "Generated starter website HTML",
                }
            )
            items.append(
                {
                    "id": f"demo_{b.id}",
                    "raw_id": b.id,
                    "project_id": p.id,
                    "project_title": p.title,
                    "name": f"{safe}_demo_v{b.version_number}",
                    "category": "demo",
                    "mime_type": "application/json",
                    "size_bytes": None,
                    "created_at": b.created_at.isoformat() if b.created_at else None,
                    "download_url": f"/projects/{p.id}/demo",
                    "description": f"Interactive demo walkthrough v{b.version_number}",
                }
            )

    counts = {
        "images": sum(1 for i in items if i["category"] == "image"),
        "documents": sum(1 for i in items if i["category"] == "document"),
        "pdfs": sum(1 for i in items if i["category"] == "pdf"),
        "docx": sum(1 for i in items if i["category"] == "docx"),
        "websites": sum(1 for i in items if i["category"] == "website"),
        "demos": sum(1 for i in items if i["category"] == "demo"),
    }
    return {"items": items, "counts": counts}


@router.get("/connectors")
def workspace_connectors(
    settings: Settings = Depends(get_settings),
    _current_user: User = Depends(get_current_user),
) -> list[dict[str, object]]:
    """Honest connector status — NEVER fakes Connected or exposes API keys/tokens."""
    gemini_ok = bool(settings.gemini_api_key.strip())
    return [
        {
            "id": "gemini",
            "name": "Gemini AI",
            "description": "AI-powered requirements analysis, vision image review, chat, and live documentation.",
            "status": "connected" if gemini_ok else "not_configured",
            "detail": (
                f"Active backend model: {settings.gemini_model}"
                if gemini_ok
                else "Set GEMINI_API_KEY in backend environment variables."
            ),
        },
        {
            "id": "github",
            "name": "GitHub",
            "description": "Source code repository sync and automated deployment triggers.",
            "status": "not_configured",
            "detail": "Connect a GitHub OAuth app to manage repositories directly inside DevBrief.",
        },
        {
            "id": "railway",
            "name": "Railway",
            "description": "Cloud hosting for FastAPI backend, frontend, and managed MySQL 8/9 database.",
            "status": "not_configured",
            "detail": "Manage Railway services directly in your Railway dashboard (no tokens stored in app).",
        },
        {
            "id": "vercel",
            "name": "Vercel",
            "description": "Frontend preview and production hosting with edge caching.",
            "status": "not_configured",
            "detail": "Connect Vercel GitHub integration in Vercel dashboard for automatic deployments.",
        },
        {
            "id": "gdrive",
            "name": "Google Drive",
            "description": "Cloud backup and sharing for exported PDF/DOCX project specifications.",
            "status": "not_configured",
            "detail": "Requires Google OAuth credentials (not configured).",
        },
        {
            "id": "figma",
            "name": "Figma",
            "description": "Import UI/UX frames and design tokens as visual project references.",
            "status": "not_configured",
            "detail": "Requires Figma API token / OAuth app (not configured).",
        },
    ]


@router.get("/export")
def export_developer_data(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, object]:
    """Export all data belonging to the authenticated developer (zero secrets/password hashes)."""
    projects = db.execute(
        select(Project).where(Project.owner_id == current_user.id)
    ).scalars().all()
    exported_projects = []
    for p in projects:
        reqs = db.execute(select(Requirement).where(Requirement.project_id == p.id)).scalars().all()
        feats = db.execute(
            select(FeatureRecommendation).where(FeatureRecommendation.project_id == p.id)
        ).scalars().all()
        briefs = db.execute(
            select(ProjectBrief).where(ProjectBrief.project_id == p.id)
        ).scalars().all()
        approvals = db.execute(
            select(DemoApproval).where(DemoApproval.project_id == p.id)
        ).scalars().all()
        exported_projects.append(
            {
                "id": p.id,
                "title": p.title,
                "category": p.category,
                "original_description": p.original_description,
                "status": p.status,
                "current_brief_version": p.current_brief_version,
                "requirements": [
                    {"description": r.description, "type": r.requirement_type, "status": r.status}
                    for r in reqs
                ],
                "features": [
                    {"name": f.name, "description": f.description, "priority": f.priority}
                    for f in feats
                ],
                "brief_versions": [
                    {"version_number": b.version_number, "title": b.title, "overview": b.overview}
                    for b in briefs
                ],
                "approvals": [
                    {"brief_version": a.brief_version, "status": a.demo_status}
                    for a in approvals
                ],
            }
        )
    return {
        "user": {
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email,
            "role": current_user.role,
        },
        "projects": exported_projects,
    }
