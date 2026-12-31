"""Screen 3 routes: brief generation/edit/PDF export and demo preview/approval."""

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai import AIClientProtocol, get_ai_client
from app.database import get_db
from app.models import (
    ClarificationQuestion,
    ClientAnswer,
    DemoApproval,
    FeatureRecommendation,
    ProjectBrief,
    ProjectImage,
    Requirement,
    User,
)
from app.schemas.unified import (
    ApprovalOut,
    BriefChatUpdateRequest,
    BriefChatUpdateResponse,
    BriefOut,
    BriefUpdateRequest,
    DemoApprovalRequest,
    DemoChangeRequest,
    DemoPreviewOut,
)
from app.services.demo_preview_service import build_demo_preview
from app.services.docx_service import build_brief_docx_bytes
from app.services.evidence_service import enrich_brief_scope, infer_question_priority
from app.services.pdf_service import build_brief_pdf_bytes
from app.services.revision_log import log_revision
from app.services.website_generator_service import (
    build_starter_website_bundle,
    build_starter_website_html,
    build_starter_website_zip,
)
from app.utils.config import Settings, get_settings
from app.utils.exceptions import BadRequestError, ConflictError, NotFoundError
from app.utils.security import (
    get_current_user,
    get_project_with_read_access,
    get_project_with_write_access,
)

router = APIRouter(prefix="/projects/{project_id}", tags=["Screen 3 — Brief & Demo"])


def _get_latest_brief(db: Session, project_id: int) -> ProjectBrief | None:
    return (
        db.execute(
            select(ProjectBrief)
            .where(ProjectBrief.project_id == project_id)
            .order_by(ProjectBrief.version_number.desc())
            .limit(1)
        )
        .scalars()
        .first()
    )


@router.post("/brief/generate", response_model=BriefOut, status_code=status.HTTP_201_CREATED)
def generate_brief(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    ai_client: AIClientProtocol = Depends(get_ai_client),
) -> BriefOut:
    """Generate a new versioned project brief via Gemini AI from confirmed requirements."""
    project = get_project_with_write_access(db, project_id, current_user)
    if not project.requirements_confirmed:
        raise ConflictError(
            "Please confirm Screen 1 requirements before generating the final project brief.",
            code="REQUIREMENTS_NOT_CONFIRMED",
        )

    reqs = db.execute(select(Requirement).where(Requirement.project_id == project.id)).scalars().all()
    confirmed = [r.description for r in reqs if r.status == "confirmed"]
    unclear = [r.description for r in reqs if r.status == "unclear"]
    missing = [r.description for r in reqs if r.status == "missing"]
    unresolved = [f"[{r.status}] {r.description}" for r in reqs if r.status != "confirmed"]

    qs = db.execute(
        select(ClarificationQuestion).where(ClarificationQuestion.project_id == project.id)
    ).scalars().all()
    ans = db.execute(
        select(ClientAnswer).where(ClientAnswer.project_id == project.id)
    ).scalars().all()
    ans_map = {a.question_id: a.answer_text for a in ans}
    qa_pairs = [
        {"question": q.question_text, "answer": ans_map[q.id]}
        for q in qs
        if q.id in ans_map
    ]
    open_qs = [
        {
            "question_text": q.question_text,
            "priority": infer_question_priority(q.question_text, q.category),
        }
        for q in qs
        if q.id not in ans_map
    ]

    feats = db.execute(
        select(FeatureRecommendation).where(FeatureRecommendation.project_id == project.id)
    ).scalars().all()
    accepted = [{"name": f.name, "description": f.description} for f in feats if f.selection == "yes"]
    rejected = [f.name for f in feats if f.selection == "no"]

    ai_brief = ai_client.generate_brief(
        title=project.title,
        category=project.category,
        original_description=project.original_description,
        confirmed_requirements=confirmed,
        unresolved_requirements=unresolved,
        qa_pairs=qa_pairs,
        accepted_features=accepted,
        rejected_features=rejected,
    )

    enriched_scope = enrich_brief_scope(
        scope=ai_brief.scope,
        confirmed_requirements=confirmed,
        unclear_requirements=unclear,
        missing_requirements=missing,
        website_pages=ai_brief.website_pages,
        clarification_questions=open_qs,
    )

    next_version = project.current_brief_version + 1
    brief = ProjectBrief(
        project_id=project.id,
        version_number=next_version,
        title=ai_brief.title,
        overview=ai_brief.overview,
        problem_statement=ai_brief.problem_statement,
        objectives=ai_brief.objectives,
        functional_requirements=ai_brief.functional_requirements,
        non_functional_requirements=ai_brief.non_functional_requirements,
        user_roles=ai_brief.user_roles,
        website_pages=ai_brief.website_pages,
        ui_ux_requirements=ai_brief.ui_ux_requirements,
        technical_requirements=ai_brief.technical_requirements,
        scope=enriched_scope,
        is_finalized=False,
    )
    db.add(brief)
    project.current_brief_version = next_version
    project.status = "brief_ready"
    project.is_approved = False
    project.demo_status = "pending"

    log_revision(
        db,
        project_id=project.id,
        description=f"Generated project brief v{next_version} via Gemini AI.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(brief)
    return BriefOut.model_validate(brief)


@router.get("/brief", response_model=BriefOut)
def get_brief(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BriefOut:
    project = get_project_with_read_access(db, project_id, current_user)
    brief = _get_latest_brief(db, project.id)
    if brief is None:
        raise NotFoundError("No project brief generated yet.", code="BRIEF_NOT_FOUND")
    return BriefOut.model_validate(brief)


@router.put("/brief", response_model=BriefOut)
def update_brief(
    project_id: int,
    payload: BriefUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BriefOut:
    """Save edits as a new versioned brief (requires re-approval if previously approved)."""
    project = get_project_with_write_access(db, project_id, current_user)
    next_version = project.current_brief_version + 1
    brief = ProjectBrief(
        project_id=project.id,
        version_number=next_version,
        title=payload.title,
        overview=payload.overview,
        problem_statement=payload.problem_statement,
        objectives=payload.objectives,
        functional_requirements=payload.functional_requirements,
        non_functional_requirements=payload.non_functional_requirements,
        user_roles=payload.user_roles,
        website_pages=payload.website_pages,
        ui_ux_requirements=payload.ui_ux_requirements,
        technical_requirements=payload.technical_requirements,
        scope=payload.scope,
        is_finalized=False,
    )
    db.add(brief)
    project.current_brief_version = next_version
    project.status = "brief_ready"
    project.is_approved = False
    project.demo_status = "pending"

    log_revision(
        db,
        project_id=project.id,
        description=f"Saved manual edits as project brief v{next_version}.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(brief)
    return BriefOut.model_validate(brief)


@router.get("/brief/pdf")
def download_brief_pdf(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    project = get_project_with_read_access(db, project_id, current_user)
    brief = _get_latest_brief(db, project.id)
    if brief is None:
        raise NotFoundError("No project brief available to export.", code="BRIEF_NOT_FOUND")

    pdf_bytes = build_brief_pdf_bytes(project, brief)
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in project.title)[:50] or "devbrief"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_name}_v{brief.version_number}.pdf"'
        },
    )


@router.get("/brief/docx")
def download_brief_docx(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    """Download editable Microsoft Word (.docx) specification for the latest brief."""
    project = get_project_with_read_access(db, project_id, current_user)
    brief = _get_latest_brief(db, project.id)
    if brief is None:
        raise NotFoundError("No project brief available to export.", code="BRIEF_NOT_FOUND")

    docx_bytes = build_brief_docx_bytes(project, brief)
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in project.title)[:50] or "devbrief"
    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={
            "Content-Disposition": f'attachment; filename="{safe_name}_v{brief.version_number}.docx"'
        },
    )


@router.post("/brief/chat-update", response_model=BriefChatUpdateResponse)
def chat_update_brief(
    project_id: int,
    payload: BriefChatUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    ai_client: AIClientProtocol = Depends(get_ai_client),
) -> BriefChatUpdateResponse:
    """Screen 2 conversational AI editor: updates/creates a versioned brief while keeping manual edits."""
    project = get_project_with_write_access(db, project_id, current_user)
    reqs = db.execute(select(Requirement).where(Requirement.project_id == project.id)).scalars().all()
    latest = _get_latest_brief(db, project.id)

    current_draft = payload.current_brief
    if current_draft is None and latest is not None:
        current_draft = BriefOut.model_validate(latest).model_dump(mode="json")

    ref_images = db.execute(
        select(ProjectImage).where(ProjectImage.project_id == project.id)
    ).scalars().all()
    img_reqs = [
        {"description": f"[Reference Image: {img.original_name}] {img.ai_description}", "status": "confirmed", "type": "UI/UX"}
        for img in ref_images
        if img.ai_description
    ]

    result = ai_client.chat_update_brief(
        user_message=payload.message.strip(),
        chat_history=[item.model_dump() for item in payload.history],
        title=project.title,
        category=project.category,
        original_description=project.original_description,
        requirements=[
            {"description": r.description, "status": r.status, "type": r.requirement_type}
            for r in reqs
        ]
        + img_reqs,
        current_brief=current_draft,
    )

    ub = result.updated_brief
    next_version = project.current_brief_version + 1
    brief = ProjectBrief(
        project_id=project.id,
        version_number=next_version,
        title=ub.title,
        overview=ub.overview,
        problem_statement=ub.problem_statement,
        objectives=ub.objectives,
        functional_requirements=ub.functional_requirements,
        non_functional_requirements=ub.non_functional_requirements,
        user_roles=ub.user_roles,
        website_pages=ub.website_pages,
        ui_ux_requirements=ub.ui_ux_requirements,
        technical_requirements=ub.technical_requirements,
        scope=ub.scope,
        is_finalized=False,
    )
    db.add(brief)
    project.current_brief_version = next_version
    project.status = "brief_ready"
    project.is_approved = False
    project.demo_status = "pending"

    log_revision(
        db,
        project_id=project.id,
        description=f"Updated project brief v{next_version} via AI Chatbox.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(brief)

    return BriefChatUpdateResponse(
        reply=result.reply,
        changed_sections=result.changed_sections,
        brief=BriefOut.model_validate(brief),
    )


@router.get("/website")
def get_generated_website(
    project_id: int,
    download: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    """Return a safe, HTML-escaped responsive starter website generated from the brief."""
    project = get_project_with_read_access(db, project_id, current_user)
    brief = _get_latest_brief(db, project.id)
    if brief is None:
        raise NotFoundError("Create documentation on Screen 2 before generating the website.", code="BRIEF_NOT_FOUND")

    feats = db.execute(
        select(FeatureRecommendation).where(FeatureRecommendation.project_id == project.id)
    ).scalars().all()
    html_doc = build_starter_website_html(project, brief, list(feats))
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in project.title)[:50] or "devbrief"
    headers = {}
    if download:
        headers["Content-Disposition"] = f'attachment; filename="{safe_name}_website_v{brief.version_number}.html"'
    return Response(content=html_doc, media_type="text/html; charset=utf-8", headers=headers)


@router.get("/website/download")
def download_generated_website_asset(
    project_id: int,
    format: str = "zip",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    """Download the generated website as ZIP, HTML, CSS, or JavaScript."""
    project = get_project_with_read_access(db, project_id, current_user)
    brief = _get_latest_brief(db, project.id)
    if brief is None:
        raise NotFoundError(
            "Create documentation on Screen 2 before downloading the website.",
            code="BRIEF_NOT_FOUND",
        )

    feats = db.execute(
        select(FeatureRecommendation).where(FeatureRecommendation.project_id == project.id)
    ).scalars().all()
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in project.title)[:50] or "devbrief"
    fmt = format.strip().lower()

    if fmt == "zip":
        zip_bytes = build_starter_website_zip(project, brief, list(feats))
        return Response(
            content=zip_bytes,
            media_type="application/zip",
            headers={"Content-Disposition": f'attachment; filename="{safe_name}_website_v{brief.version_number}.zip"'},
        )

    bundle = build_starter_website_bundle(project, brief, list(feats))
    if fmt == "html":
        return Response(
            content=bundle["index.html"],
            media_type="text/html; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{safe_name}_index.html"'},
        )
    if fmt == "css":
        return Response(
            content=bundle["styles.css"],
            media_type="text/css; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{safe_name}_styles.css"'},
        )
    if fmt in ("js", "javascript"):
        return Response(
            content=bundle["script.js"],
            media_type="application/javascript; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="{safe_name}_script.js"'},
        )

    raise BadRequestError(
        "Unsupported format. Choose zip, html, css, or js.",
        code="INVALID_EXPORT_FORMAT",
    )


@router.get("/demo", response_model=DemoPreviewOut)
def get_demo_preview(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> DemoPreviewOut:
    project = get_project_with_read_access(db, project_id, current_user)
    brief = _get_latest_brief(db, project.id)
    if brief is None:
        raise NotFoundError("Generate a project brief before previewing the demo.", code="BRIEF_NOT_FOUND")

    feats = db.execute(
        select(FeatureRecommendation).where(FeatureRecommendation.project_id == project.id)
    ).scalars().all()
    approvals = db.execute(
        select(DemoApproval)
        .where(DemoApproval.project_id == project.id)
        .order_by(DemoApproval.created_at.desc())
    ).scalars().all()
    return build_demo_preview(project, brief, list(feats), list(approvals))


@router.get("/demo/video-status")
def get_demo_video_status(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
) -> dict[str, object]:
    """Report real video renderer availability without exposing API keys."""
    get_project_with_read_access(db, project_id, current_user)
    ext_configured = bool(settings.video_api_key.strip())
    return {
        "external_configured": ext_configured,
        "provider": "gemini_veo" if ext_configured else "browser_canvas_mediarecorder",
        "model": settings.video_model if ext_configured else "html5-canvas-1280x720-30fps",
        "client_video_export_supported": True,
        "message": (
            "External VIDEO_API_KEY configured."
            if ext_configured
            else "Built-in HTML5 Canvas video renderer is ready — generate and download a real playable walkthrough video with zero API key needed."
        ),
    }


@router.post("/demo/approval", response_model=ApprovalOut)
def approve_demo(
    project_id: int,
    payload: DemoApprovalRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ApprovalOut:
    project = get_project_with_write_access(db, project_id, current_user)
    brief = _get_latest_brief(db, project.id)
    if brief is None:
        raise ConflictError(
            "A project brief is required before approving the demo.",
            code="BRIEF_REQUIRED",
        )
    if project.is_approved:
        raise ConflictError("The latest brief version is already approved.", code="ALREADY_APPROVED")

    brief.is_finalized = True
    project.is_approved = True
    project.demo_status = "approved"
    project.status = "approved"

    record = DemoApproval(
        project_id=project.id,
        brief_version=brief.version_number,
        demo_status="approved",
        client_feedback=payload.comment,
        decided_by=current_user.name,
    )
    db.add(record)
    log_revision(
        db,
        project_id=project.id,
        description=f"Client explicitly approved brief & demo v{brief.version_number}.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(record)
    return ApprovalOut.model_validate(record)


@router.post("/demo/request-changes", response_model=ApprovalOut)
def request_changes(
    project_id: int,
    payload: DemoChangeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ApprovalOut:
    project = get_project_with_write_access(db, project_id, current_user)
    brief = _get_latest_brief(db, project.id)
    if brief is not None:
        brief.is_finalized = False

    project.is_approved = False
    project.demo_status = "changes_requested"
    project.status = "changes_requested"

    record = DemoApproval(
        project_id=project.id,
        brief_version=brief.version_number if brief else project.current_brief_version,
        demo_status="changes_requested",
        client_feedback=payload.feedback,
        decided_by=current_user.name,
    )
    db.add(record)
    log_revision(
        db,
        project_id=project.id,
        description=f"Client requested changes: {payload.feedback[:200]}",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(record)
    return ApprovalOut.model_validate(record)
