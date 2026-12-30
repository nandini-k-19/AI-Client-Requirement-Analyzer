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
    Requirement,
    User,
)
from app.schemas.unified import (
    ApprovalOut,
    BriefOut,
    BriefUpdateRequest,
    DemoApprovalRequest,
    DemoChangeRequest,
    DemoPreviewOut,
)
from app.services.demo_preview_service import build_demo_preview
from app.services.pdf_service import build_brief_pdf_bytes
from app.services.revision_log import log_revision
from app.utils.exceptions import ConflictError, NotFoundError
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
        scope=ai_brief.scope,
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
