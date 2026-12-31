"""Screen 1 routes: requirements, Gemini AI analysis, dynamic questions, answers, confirm."""

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai import AIClientProtocol, get_ai_client
from app.database import get_db
from app.models import (
    ClarificationQuestion,
    ClientAnswer,
    FeatureRecommendation,
    ProjectImage,
    Requirement,
    User,
)
from app.schemas.unified import (
    AnalysisGroupedOut,
    GapItemOut,
    QualityReportOut,
    QuestionCreateRequest,
    QuestionOut,
    QuestionUpdateRequest,
    ReanalysisDiffOut,
    ReanalyzeRequest,
    RequirementCreate,
    RequirementOut,
    RequirementUpdate,
    SubmitAnswersRequest,
    VagueTermOut,
)
from app.services.evidence_service import (
    build_gap_analysis,
    build_quality_report,
    compute_reanalysis_diff,
    detect_contradictions,
    detect_vague_terms,
    find_evidence_in_text,
    infer_question_priority,
)
from app.services.revision_log import log_revision
from app.utils.exceptions import NotFoundError
from app.utils.security import (
    get_current_user,
    get_project_with_read_access,
    get_project_with_write_access,
)

router = APIRouter(prefix="/projects/{project_id}", tags=["Screen 1 — Requirements & AI"])


def _build_grouped_analysis(
    db: Session,
    project,
    reanalysis_diff: dict[str, list[str]] | None = None,
) -> AnalysisGroupedOut:
    rows = db.execute(
        select(Requirement)
        .where(Requirement.project_id == project.id)
        .order_by(Requirement.id.asc())
    ).scalars().all()
    grouped: dict[str, list[RequirementOut]] = {
        "confirmed": [],
        "missing": [],
        "unclear": [],
        "conflicting": [],
    }
    flat_for_quality: list[dict[str, str]] = []
    for row in rows:
        key = row.status if row.status in grouped else "unclear"
        evidence, clar = find_evidence_in_text(
            row.description,
            project.original_description,
            row.status,
            source=row.source,
        )
        req_out = RequirementOut.model_validate(row).model_copy(
            update={"evidence_phrase": evidence, "clarification_needed": clar}
        )
        grouped[key].append(req_out)
        flat_for_quality.append(
            {"description": row.description, "status": row.status, "evidence_phrase": evidence}
        )
    vague_raw = detect_vague_terms(project.original_description) + detect_contradictions(
        project.original_description
    )
    vague_terms = [VagueTermOut(**v) for v in vague_raw]
    gaps = [
        GapItemOut(**g)
        for g in build_gap_analysis(project.original_description, project.category, flat_for_quality)
    ]
    open_qs = [
        {"priority": infer_question_priority(q.question_text, q.category)}
        for q in db.execute(
            select(ClarificationQuestion).where(
                ClarificationQuestion.project_id == project.id,
                ClarificationQuestion.status == "open",
            )
        ).scalars().all()
    ]
    q_report = QualityReportOut(**build_quality_report(flat_for_quality, vague_raw, open_qs))
    return AnalysisGroupedOut(
        project_id=project.id,
        intent=project.last_analysis_intent,
        summary=project.last_analysis_summary,
        requirements_confirmed=project.requirements_confirmed,
        confirmed=grouped["confirmed"],
        missing=grouped["missing"],
        unclear=grouped["unclear"],
        conflicting=grouped["conflicting"],
        vague_terms=vague_terms,
        gap_analysis=gaps,
        quality_report=q_report,
        reanalysis_diff=ReanalysisDiffOut(**reanalysis_diff) if reanalysis_diff else None,
    )


def _list_questions_with_answers(db: Session, project_id: int) -> list[QuestionOut]:
    qs = db.execute(
        select(ClarificationQuestion)
        .where(ClarificationQuestion.project_id == project_id)
        .order_by(ClarificationQuestion.id.asc())
    ).scalars().all()
    ans_rows = db.execute(
        select(ClientAnswer).where(ClientAnswer.project_id == project_id)
    ).scalars().all()
    ans_by_q = {a.question_id: a for a in ans_rows}
    out: list[QuestionOut] = []
    for q in qs:
        ans = ans_by_q.get(q.id)
        out.append(
            QuestionOut(
                id=q.id,
                project_id=q.project_id,
                question_text=q.question_text,
                question_key=q.question_key,
                category=q.category,
                priority=infer_question_priority(q.question_text, q.category),
                is_required=q.is_required,
                status=q.status,
                answer_text=ans.answer_text if ans else None,
                is_confirmed=ans.is_confirmed if ans else None,
                answered_at=ans.answered_at if ans else None,
                created_at=q.created_at,
            )
        )
    return out


@router.post("/requirements", response_model=RequirementOut, status_code=status.HTTP_201_CREATED)
def add_requirement(
    project_id: int,
    payload: RequirementCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> RequirementOut:
    project = get_project_with_write_access(db, project_id, current_user)
    req = Requirement(
        project_id=project.id,
        description=payload.description,
        requirement_type=payload.requirement_type,
        status=payload.status,
        source="client",
    )
    db.add(req)
    if project.is_approved:
        project.is_approved = False
        project.demo_status = "pending"
        project.status = "under_analysis"
    log_revision(
        db,
        project_id=project.id,
        description="Added client requirement.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(req)
    return RequirementOut.model_validate(req)


@router.put("/requirements/{requirement_id}", response_model=RequirementOut)
def update_requirement(
    project_id: int,
    requirement_id: int,
    payload: RequirementUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> RequirementOut:
    project = get_project_with_write_access(db, project_id, current_user)
    req = db.execute(
        select(Requirement).where(
            Requirement.id == requirement_id,
            Requirement.project_id == project.id,
        )
    ).scalar_one_or_none()
    if req is None:
        raise NotFoundError(
            f"Requirement {requirement_id} not found for project {project.id}.",
            code="REQUIREMENT_NOT_FOUND",
        )

    if payload.description is not None:
        req.description = payload.description
    if payload.requirement_type is not None:
        req.requirement_type = payload.requirement_type
    if payload.status is not None:
        req.status = payload.status
        if payload.status == "confirmed":
            req.source = "client"

    if project.is_approved:
        project.is_approved = False
        project.demo_status = "pending"
        project.status = "under_analysis"

    log_revision(
        db,
        project_id=project.id,
        description=f"Updated requirement #{requirement_id}.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(req)
    return RequirementOut.model_validate(req)


@router.delete("/requirements/{requirement_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_requirement(
    project_id: int,
    requirement_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    project = get_project_with_write_access(db, project_id, current_user)
    req = db.execute(
        select(Requirement).where(
            Requirement.id == requirement_id,
            Requirement.project_id == project.id,
        )
    ).scalar_one_or_none()
    if req is None:
        raise NotFoundError(
            f"Requirement {requirement_id} not found for project {project.id}.",
            code="REQUIREMENT_NOT_FOUND",
        )

    db.delete(req)
    if project.is_approved:
        project.is_approved = False
        project.demo_status = "pending"
        project.status = "under_analysis"

    log_revision(
        db,
        project_id=project.id,
        description=f"Deleted requirement #{requirement_id}.",
        changed_by=current_user.name,
    )
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/analyze", response_model=AnalysisGroupedOut)
def analyze_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    ai_client: AIClientProtocol = Depends(get_ai_client),
) -> AnalysisGroupedOut:
    """Call real Gemini AI to classify gaps, generate non-repeating questions & features."""
    project = get_project_with_write_access(db, project_id, current_user)

    existing_reqs = db.execute(
        select(Requirement).where(Requirement.project_id == project.id)
    ).scalars().all()
    existing_questions = db.execute(
        select(ClarificationQuestion).where(ClarificationQuestion.project_id == project.id)
    ).scalars().all()
    existing_answers = db.execute(
        select(ClientAnswer).where(ClientAnswer.project_id == project.id)
    ).scalars().all()
    ans_map = {a.question_id: a.answer_text for a in existing_answers}

    answered_pairs = [
        {"question": q.question_text, "answer": ans_map[q.id]}
        for q in existing_questions
        if q.id in ans_map
    ]

    ref_images = db.execute(
        select(ProjectImage).where(ProjectImage.project_id == project.id)
    ).scalars().all()
    image_context = [
        {
            "description": f"[Reference Image: {img.original_name}] {img.ai_description}",
            "status": "confirmed",
            "source": "client",
        }
        for img in ref_images
        if img.ai_description
    ]

    result = ai_client.analyze_project(
        title=project.title,
        category=project.category,
        original_description=project.original_description,
        existing_requirements=[
            {"description": r.description, "status": r.status, "source": r.source}
            for r in existing_reqs
        ]
        + image_context,
        answered_questions=answered_pairs,
    )

    project.last_analysis_intent = result.intent
    project.last_analysis_summary = result.summary
    if project.status == "draft":
        project.status = "analyzed"

    # Replace previous unresolved AI suggestions while preserving client-confirmed rows.
    existing_desc_lower = {
        r.description.strip().lower() for r in existing_reqs if r.source == "client" or r.status == "confirmed"
    }
    for old in existing_reqs:
        if old.source == "ai" and old.status != "confirmed":
            db.delete(old)
    db.flush()

    for item in result.requirements:
        # Never promote AI guesses over existing client-confirmed requirements.
        if item.description.strip().lower() in existing_desc_lower:
            continue
        db.add(
            Requirement(
                project_id=project.id,
                description=item.description.strip(),
                requirement_type=item.requirement_type,
                status=item.status,
                source="ai",
            )
        )

    # Never repeat answered questions or duplicate open question keys/texts.
    known_keys = {q.question_key.strip().lower() for q in existing_questions if q.question_key}
    known_texts = {q.question_text.strip().lower() for q in existing_questions}
    for q in result.clarification_questions:
        qk = q.question_key.strip().lower()
        qt = q.question_text.strip().lower()
        if qk in known_keys or qt in known_texts:
            continue
        db.add(
            ClarificationQuestion(
                project_id=project.id,
                question_text=q.question_text.strip(),
                question_key=q.question_key.strip(),
                category=q.category,
                is_required=q.is_required,
                status="open",
            )
        )
        known_keys.add(qk)
        known_texts.add(qt)

    # Add new AI feature suggestions without overwriting existing Yes/No client choices.
    existing_feat_names = {
        f.name.strip().lower()
        for f in db.execute(
            select(FeatureRecommendation).where(FeatureRecommendation.project_id == project.id)
        )
        .scalars()
        .all()
    }
    for feat in result.recommended_features:
        if feat.name.strip().lower() in existing_feat_names:
            continue
        db.add(
            FeatureRecommendation(
                project_id=project.id,
                name=feat.name.strip(),
                description=feat.description.strip(),
                reason=feat.reason.strip() if feat.reason else None,
                priority=feat.priority,
                source="ai",
                selection="pending",
            )
        )
        existing_feat_names.add(feat.name.strip().lower())

    log_revision(
        db,
        project_id=project.id,
        description="Ran Gemini AI requirements analysis.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(project)
    return _build_grouped_analysis(db, project)


@router.get("/analysis", response_model=AnalysisGroupedOut)
def get_analysis(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AnalysisGroupedOut:
    project = get_project_with_read_access(db, project_id, current_user)
    return _build_grouped_analysis(db, project)


@router.get("/questions", response_model=list[QuestionOut])
def get_questions(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[QuestionOut]:
    project = get_project_with_read_access(db, project_id, current_user)
    return _list_questions_with_answers(db, project.id)


@router.post("/questions", response_model=QuestionOut, status_code=status.HTTP_201_CREATED)
def add_question(
    project_id: int,
    payload: QuestionCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> QuestionOut:
    project = get_project_with_write_access(db, project_id, current_user)
    q = ClarificationQuestion(
        project_id=project.id,
        question_text=payload.question_text,
        question_key=f"custom_{abs(hash(payload.question_text)) % 1000000}",
        category=payload.category,
        is_required=True,
        status="open",
    )
    db.add(q)
    log_revision(
        db,
        project_id=project.id,
        description="Added custom clarification question.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(q)
    for item in _list_questions_with_answers(db, project.id):
        if item.id == q.id:
            return item
    raise NotFoundError("Question not found.", code="QUESTION_NOT_FOUND")


@router.delete("/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_question(
    project_id: int,
    question_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    project = get_project_with_write_access(db, project_id, current_user)
    q = db.execute(
        select(ClarificationQuestion).where(
            ClarificationQuestion.id == question_id,
            ClarificationQuestion.project_id == project.id,
        )
    ).scalar_one_or_none()
    if q is None:
        raise NotFoundError("Question not found.", code="QUESTION_NOT_FOUND")
    db.delete(q)
    log_revision(
        db,
        project_id=project.id,
        description=f"Deleted clarification question #{question_id}.",
        changed_by=current_user.name,
    )
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/questions/{question_id}", response_model=QuestionOut)
def update_question(
    project_id: int,
    question_id: int,
    payload: QuestionUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> QuestionOut:
    """Allow editing clarification question wording without losing history."""
    project = get_project_with_write_access(db, project_id, current_user)
    q = db.execute(
        select(ClarificationQuestion).where(
            ClarificationQuestion.id == question_id,
            ClarificationQuestion.project_id == project.id,
        )
    ).scalar_one_or_none()
    if q is None:
        raise NotFoundError(
            f"Question {question_id} not found for project {project.id}.",
            code="QUESTION_NOT_FOUND",
        )
    q.question_text = payload.question_text
    log_revision(
        db,
        project_id=project.id,
        description=f"Edited clarification question #{question_id}.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(q)
    items = _list_questions_with_answers(db, project.id)
    for item in items:
        if item.id == question_id:
            return item
    raise NotFoundError("Question not found.", code="QUESTION_NOT_FOUND")


@router.post("/reanalyze", response_model=AnalysisGroupedOut)
def reanalyze_updated_request(
    project_id: int,
    payload: ReanalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    ai_client: AIClientProtocol = Depends(get_ai_client),
) -> AnalysisGroupedOut:
    """Archive previous request in revision history, update text, re-run AI, and return diff."""
    project = get_project_with_write_access(db, project_id, current_user)
    prev_reqs = [
        {"description": r.description, "status": r.status}
        for r in db.execute(
            select(Requirement).where(Requirement.project_id == project.id)
        ).scalars().all()
    ]
    prev_description = project.original_description
    log_revision(
        db,
        project_id=project.id,
        description=f"Archived previous client request before re-analysis: {prev_description[:180]}",
        changed_by=current_user.name,
    )
    project.original_description = payload.updated_description
    if project.is_approved:
        project.is_approved = False
        project.demo_status = "pending"
        project.status = "under_analysis"
    db.flush()

    grouped = analyze_project(
        project_id=project_id,
        db=db,
        current_user=current_user,
        ai_client=ai_client,
    )
    next_reqs = [
        {"description": r.description, "status": r.status}
        for r in (grouped.confirmed + grouped.missing + grouped.unclear + grouped.conflicting)
    ]
    diff = compute_reanalysis_diff(prev_reqs, next_reqs)
    return _build_grouped_analysis(db, project, reanalysis_diff=diff)


@router.post("/answers", response_model=list[QuestionOut])
def submit_answers(
    project_id: int,
    payload: SubmitAnswersRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[QuestionOut]:
    project = get_project_with_write_access(db, project_id, current_user)
    qs = db.execute(
        select(ClarificationQuestion).where(ClarificationQuestion.project_id == project.id)
    ).scalars().all()
    q_by_id = {q.id: q for q in qs}

    for item in payload.answers:
        if item.question_id not in q_by_id:
            raise NotFoundError(
                f"Question {item.question_id} not found for project {project.id}.",
                code="QUESTION_NOT_FOUND",
            )

    existing_answers = db.execute(
        select(ClientAnswer).where(ClientAnswer.project_id == project.id)
    ).scalars().all()
    ans_by_qid = {a.question_id: a for a in existing_answers}

    for item in payload.answers:
        question = q_by_id[item.question_id]
        existing = ans_by_qid.get(item.question_id)
        if existing is not None:
            existing.answer_text = item.answer_text
            existing.is_confirmed = True
        else:
            db.add(
                ClientAnswer(
                    project_id=project.id,
                    question_id=item.question_id,
                    answer_text=item.answer_text,
                    is_confirmed=True,
                )
            )
            # Record clarified answer as a confirmed client requirement (avoid duplicates).
            dup_req = db.execute(
                select(Requirement).where(
                    Requirement.project_id == project.id,
                    Requirement.description == item.answer_text,
                )
            ).scalar_one_or_none()
            if dup_req is None:
                db.add(
                    Requirement(
                        project_id=project.id,
                        description=item.answer_text,
                        requirement_type="Functional",
                        status="confirmed",
                        source="client",
                    )
                )
        question.status = "answered"

    if project.is_approved:
        project.is_approved = False
        project.demo_status = "pending"
        project.status = "under_analysis"

    log_revision(
        db,
        project_id=project.id,
        description=f"Saved {len(payload.answers)} client clarification answer(s).",
        changed_by=current_user.name,
    )
    db.commit()
    return _list_questions_with_answers(db, project.id)


@router.post("/confirm")
def confirm_requirements(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, object]:
    project = get_project_with_write_access(db, project_id, current_user)
    project.requirements_confirmed = True
    if not project.is_approved:
        project.status = "requirements_confirmed"
    log_revision(
        db,
        project_id=project.id,
        description="Client explicitly confirmed Screen 1 requirements.",
        changed_by=current_user.name,
    )
    db.commit()
    return {
        "project_id": project.id,
        "requirements_confirmed": True,
        "status": project.status,
    }
