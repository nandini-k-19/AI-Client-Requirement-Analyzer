"""Cross-screen synchronization, impact detection, AI chat, and doc/demo refresh routes."""

from fastapi import APIRouter, Depends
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
    ProjectRevision,
    Requirement,
    User,
)
from app.schemas.unified import (
    BriefOut,
    ProjectChatRequest,
    ProjectChatResponse,
    ProposedActionOut,
    SyncStatusOut,
)
from app.services.revision_log import log_revision
from app.utils.security import (
    get_current_user,
    get_project_with_read_access,
    get_project_with_write_access,
)

router = APIRouter(prefix="/projects/{project_id}", tags=["Cross-Screen Sync & AI Chat"])


def _latest_brief(db: Session, project_id: int) -> ProjectBrief | None:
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


@router.get("/sync-status", response_model=SyncStatusOut)
def get_sync_status(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SyncStatusOut:
    """Detect whether requirements/features changed since the last review, brief, or approval."""
    project = get_project_with_read_access(db, project_id, current_user)
    latest_brief = _latest_brief(db, project.id)
    revs = db.execute(
        select(ProjectRevision)
        .where(ProjectRevision.project_id == project.id)
        .order_by(ProjectRevision.revision_number.desc())
    ).scalars().all()

    approvals = db.execute(
        select(DemoApproval)
        .where(DemoApproval.project_id == project.id)
        .order_by(DemoApproval.created_at.desc())
    ).scalars().all()
    had_prior_approval = any(a.demo_status == "approved" for a in approvals)
    approval_was_reset = had_prior_approval and not project.is_approved

    feature_count = len(
        db.execute(
            select(FeatureRecommendation.id).where(FeatureRecommendation.project_id == project.id)
        )
        .scalars()
        .all()
    )

    # Inspect revisions newer than the latest brief / feature review.
    req_changed_since_brief = False
    feat_changed_since_brief = False
    recent_changes: list[str] = []

    latest_feat_or_analysis_rev = next(
        (
            r
            for r in revs
            if "feature" in r.description.lower()
            or "ai analysis" in r.description.lower()
            or "documentation & demo" in r.description.lower()
        ),
        None,
    )
    latest_brief_rev_num = (
        max(
            (
                rv.revision_number
                for rv in revs
                if f"brief v{latest_brief.version_number}" in rv.description.lower()
            ),
            default=0,
        )
        if latest_brief is not None
        else 0
    )

    features_affected = False
    for r in revs:
        desc_l = r.description.lower()
        is_req_change = any(
            k in desc_l
            for k in (
                "requirement",
                "clarification answer",
                "analysis",
                "confirmed screen 1",
            )
        )
        is_feat_change = "feature" in desc_l
        if (
            feature_count > 0
            and latest_feat_or_analysis_rev is not None
            and r.revision_number > latest_feat_or_analysis_rev.revision_number
            and is_req_change
        ):
            features_affected = True
        if latest_brief is not None and r.revision_number > latest_brief_rev_num:
            if is_req_change or is_feat_change:
                if is_req_change:
                    req_changed_since_brief = True
                if is_feat_change:
                    feat_changed_since_brief = True
                recent_changes.append(f"v{r.revision_number}: {r.description}")

    brief_outdated = req_changed_since_brief or feat_changed_since_brief
    outdated_sections: list[str] = []
    if req_changed_since_brief:
        outdated_sections.extend(["Overview", "Functional Requirements"])
    if feat_changed_since_brief:
        outdated_sections.extend(["Functional Requirements", "Website Pages", "Project Scope"])
    if brief_outdated:
        outdated_sections.append("Demo Preview")
    outdated_sections = list(dict.fromkeys(outdated_sections))

    demo_outdated = brief_outdated or (
        latest_brief is not None
        and approvals
        and approvals[0].brief_version < latest_brief.version_number
    )

    return SyncStatusOut(
        project_id=project.id,
        features_affected=features_affected,
        brief_outdated=brief_outdated,
        demo_outdated=demo_outdated,
        approval_was_reset=approval_was_reset,
        outdated_sections=outdated_sections,
        recent_changes=recent_changes[:6],
        latest_brief_version=project.current_brief_version,
        is_approved=project.is_approved,
        demo_status=project.demo_status,
    )


@router.post("/chat", response_model=ProjectChatResponse)
def project_ai_chat(
    project_id: int,
    payload: ProjectChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    ai_client: AIClientProtocol = Depends(get_ai_client),
) -> ProjectChatResponse:
    """Dynamic AI chat across Screens 1–3. Proposes explicit actions — never auto-applies."""
    project = get_project_with_write_access(db, project_id, current_user)

    reqs = db.execute(
        select(Requirement).where(Requirement.project_id == project.id).order_by(Requirement.id.asc())
    ).scalars().all()
    qs = db.execute(
        select(ClarificationQuestion)
        .where(ClarificationQuestion.project_id == project.id)
        .order_by(ClarificationQuestion.id.asc())
    ).scalars().all()
    ans_map = {
        a.question_id: a.answer_text
        for a in db.execute(
            select(ClientAnswer).where(ClientAnswer.project_id == project.id)
        )
        .scalars()
        .all()
    }
    feats = db.execute(
        select(FeatureRecommendation)
        .where(FeatureRecommendation.project_id == project.id)
        .order_by(FeatureRecommendation.id.asc())
    ).scalars().all()
    brief = _latest_brief(db, project.id)

    result = ai_client.chat_assistant(
        screen=payload.screen,
        user_message=payload.message.strip(),
        chat_history=[item.model_dump() for item in payload.history],
        title=project.title,
        category=project.category,
        original_description=project.original_description,
        requirements=[
            {
                "id": r.id,
                "description": r.description,
                "requirement_type": r.requirement_type,
                "status": r.status,
                "source": r.source,
            }
            for r in reqs
        ],
        questions=[
            {
                "id": q.id,
                "question_text": q.question_text,
                "status": q.status,
                "answer_text": ans_map.get(q.id),
            }
            for q in qs
        ],
        features=[
            {
                "id": f.id,
                "name": f.name,
                "description": f.description,
                "priority": f.priority,
                "selection": f.selection,
                "source": f.source,
            }
            for f in feats
        ],
        brief_summary=(
            {
                "version_number": brief.version_number,
                "title": brief.title,
                "overview": brief.overview,
                "pages": brief.website_pages,
                "is_finalized": brief.is_finalized,
            }
            if brief
            else None
        ),
    )

    return ProjectChatResponse(
        reply=result.reply,
        proposed_actions=[
            ProposedActionOut(**act.model_dump()) for act in result.proposed_actions
        ],
    )


@router.post("/sync-update", response_model=BriefOut)
def update_documentation_and_demo(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    ai_client: AIClientProtocol = Depends(get_ai_client),
) -> BriefOut:
    """Regenerate a new versioned Brief & Demo from latest confirmed requirements & features.

    Preserves previous brief versions and resets prior demo approval so the updated
    demo must be reviewed and approved again.
    """
    project = get_project_with_write_access(db, project_id, current_user)
    reqs = db.execute(select(Requirement).where(Requirement.project_id == project.id)).scalars().all()
    confirmed = [r.description for r in reqs if r.status == "confirmed"]
    unresolved = [f"[{r.status}] {r.description}" for r in reqs if r.status != "confirmed"]

    qs = db.execute(
        select(ClarificationQuestion).where(ClarificationQuestion.project_id == project.id)
    ).scalars().all()
    ans_map = {
        a.question_id: a.answer_text
        for a in db.execute(select(ClientAnswer).where(ClientAnswer.project_id == project.id))
        .scalars()
        .all()
    }
    qa_pairs = [
        {"question": q.question_text, "answer": ans_map[q.id]} for q in qs if q.id in ans_map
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
        description=f"Updated documentation & demo as brief v{next_version} (approval reset for review).",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(brief)
    return BriefOut.model_validate(brief)
