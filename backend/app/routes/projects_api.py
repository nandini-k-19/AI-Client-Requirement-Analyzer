"""Project CRUD routes with role-based ownership checks."""

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import (
    ClarificationQuestion,
    FeatureRecommendation,
    Project,
    ProjectBrief,
    ProjectRevision,
    Requirement,
    User,
)
from app.schemas.unified import (
    ProjectCreate,
    ProjectDetailOut,
    ProjectOut,
    ProjectUpdate,
    RevisionOut,
)
from app.services.revision_log import log_revision
from app.utils.exceptions import ForbiddenError
from app.utils.security import (
    get_current_user,
    get_project_with_read_access,
    get_project_with_write_access,
)

router = APIRouter(prefix="/projects", tags=["Projects"])


@router.post("", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ProjectOut:
    if current_user.role != "client":
        raise ForbiddenError("Only client accounts can create new projects.")

    project = Project(
        owner_id=current_user.id,
        title=payload.title,
        category=payload.category,
        original_description=payload.original_description,
        status="draft",
    )
    db.add(project)
    db.flush()

    log_revision(
        db,
        project_id=project.id,
        description="Project created with initial description.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(project)
    return ProjectOut.model_validate(project)


@router.get("", response_model=list[ProjectOut])
def list_projects(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[ProjectOut]:
    if current_user.role == "client":
        stmt = (
            select(Project)
            .where(Project.owner_id == current_user.id)
            .order_by(Project.updated_at.desc())
        )
    else:
        # Developers see approved projects only (read-only).
        stmt = (
            select(Project)
            .where(Project.is_approved.is_(True))
            .order_by(Project.updated_at.desc())
        )
    rows = db.execute(stmt).scalars().all()
    return [ProjectOut.model_validate(p) for p in rows]


@router.get("/{project_id}", response_model=ProjectDetailOut)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ProjectDetailOut:
    project = get_project_with_read_access(db, project_id, current_user)
    owner = db.get(User, project.owner_id)
    revisions = db.execute(
        select(ProjectRevision)
        .where(ProjectRevision.project_id == project.id)
        .order_by(ProjectRevision.revision_number.desc())
    ).scalars().all()

    counts = {
        "requirements": db.scalar(
            select(func.count()).select_from(Requirement).where(Requirement.project_id == project.id)
        )
        or 0,
        "questions_open": db.scalar(
            select(func.count())
            .select_from(ClarificationQuestion)
            .where(
                ClarificationQuestion.project_id == project.id,
                ClarificationQuestion.status == "open",
            )
        )
        or 0,
        "features_accepted": db.scalar(
            select(func.count())
            .select_from(FeatureRecommendation)
            .where(
                FeatureRecommendation.project_id == project.id,
                FeatureRecommendation.selection == "yes",
            )
        )
        or 0,
        "brief_versions": db.scalar(
            select(func.count())
            .select_from(ProjectBrief)
            .where(ProjectBrief.project_id == project.id)
        )
        or 0,
    }

    base = ProjectOut.model_validate(project).model_dump()
    return ProjectDetailOut(
        **base,
        owner_name=owner.name if owner else None,
        revisions=[RevisionOut.model_validate(r) for r in revisions],
        counts=counts,
    )


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ProjectOut:
    project = get_project_with_write_access(db, project_id, current_user)
    if payload.title is not None:
        project.title = payload.title
    if payload.category is not None:
        project.category = payload.category
    log_revision(
        db,
        project_id=project.id,
        description="Updated project metadata.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(project)
    return ProjectOut.model_validate(project)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    project = get_project_with_write_access(db, project_id, current_user)
    db.delete(project)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
