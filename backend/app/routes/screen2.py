"""Screen 2 routes: feature recommendations, custom features, and YES/NO selection."""

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import FeatureRecommendation, Requirement, User
from app.schemas.unified import FeatureCreate, FeatureOut, FeatureUpdate
from app.services.revision_log import log_revision
from app.utils.exceptions import NotFoundError
from app.utils.security import (
    get_current_user,
    get_project_with_read_access,
    get_project_with_write_access,
)

router = APIRouter(prefix="/projects/{project_id}", tags=["Screen 2 — Features"])


@router.get("/features", response_model=list[FeatureOut])
def list_features(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[FeatureOut]:
    project = get_project_with_read_access(db, project_id, current_user)
    rows = db.execute(
        select(FeatureRecommendation)
        .where(FeatureRecommendation.project_id == project.id)
        .order_by(FeatureRecommendation.id.asc())
    ).scalars().all()
    return [FeatureOut.model_validate(f) for f in rows]


@router.post("/features", response_model=FeatureOut, status_code=status.HTTP_201_CREATED)
def add_custom_feature(
    project_id: int,
    payload: FeatureCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FeatureOut:
    project = get_project_with_write_access(db, project_id, current_user)
    feat = FeatureRecommendation(
        project_id=project.id,
        name=payload.name,
        description=payload.description,
        reason=payload.reason or "Added manually by client.",
        priority=payload.priority,
        source="client",
        selection="yes",
    )
    db.add(feat)
    log_revision(
        db,
        project_id=project.id,
        description=f"Added custom feature: {payload.name}.",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(feat)
    return FeatureOut.model_validate(feat)


@router.put("/features/{feature_id}", response_model=FeatureOut)
def update_feature(
    project_id: int,
    feature_id: int,
    payload: FeatureUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FeatureOut:
    project = get_project_with_write_access(db, project_id, current_user)
    feat = db.execute(
        select(FeatureRecommendation).where(
            FeatureRecommendation.id == feature_id,
            FeatureRecommendation.project_id == project.id,
        )
    ).scalar_one_or_none()
    if feat is None:
        raise NotFoundError(f"Feature {feature_id} not found for project {project.id}.")

    if payload.name is not None:
        feat.name = payload.name
    if payload.description is not None:
        feat.description = payload.description
    if payload.selection is not None:
        feat.selection = payload.selection
        if payload.selection == "yes":
            req_text = f"{feat.name}: {feat.description}"
            dup = db.execute(
                select(Requirement).where(
                    Requirement.project_id == project.id,
                    Requirement.description == req_text,
                )
            ).scalar_one_or_none()
            if dup is None:
                db.add(
                    Requirement(
                        project_id=project.id,
                        description=req_text,
                        requirement_type="Feature",
                        status="confirmed",
                        source="client",
                    )
                )
        if project.is_approved:
            project.is_approved = False
            project.demo_status = "pending"
            project.status = "under_analysis"

    log_revision(
        db,
        project_id=project.id,
        description=f"Updated feature '{feat.name}' (selection: {feat.selection}).",
        changed_by=current_user.name,
    )
    db.commit()
    db.refresh(feat)
    return FeatureOut.model_validate(feat)
