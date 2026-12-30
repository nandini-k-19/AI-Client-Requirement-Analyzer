"""Screen 2 routes: feature recommendations, custom features, and YES/NO selection."""

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai import AIClientProtocol, get_ai_client
from app.database import get_db
from app.models import FeatureRecommendation, Requirement, User
from app.schemas.unified import (
    FeatureCreate,
    FeatureOut,
    FeatureUpdate,
    RecommendMoreFeaturesRequest,
)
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
    if project.is_approved:
        project.is_approved = False
        project.demo_status = "pending"
        project.status = "under_analysis"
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
    if payload.priority is not None:
        feat.priority = payload.priority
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
    if project.is_approved and any(
        val is not None for val in (payload.name, payload.description, payload.selection)
    ):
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


@router.delete("/features/{feature_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_feature(
    project_id: int,
    feature_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    project = get_project_with_write_access(db, project_id, current_user)
    feat = db.execute(
        select(FeatureRecommendation).where(
            FeatureRecommendation.id == feature_id,
            FeatureRecommendation.project_id == project.id,
        )
    ).scalar_one_or_none()
    if feat is None:
        raise NotFoundError(f"Feature {feature_id} not found for project {project.id}.")

    feat_name = feat.name
    db.delete(feat)
    if project.is_approved:
        project.is_approved = False
        project.demo_status = "pending"
        project.status = "under_analysis"

    log_revision(
        db,
        project_id=project.id,
        description=f"Removed feature: {feat_name}.",
        changed_by=current_user.name,
    )
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/features/recommend", response_model=list[FeatureOut])
def recommend_more_features(
    project_id: int,
    payload: RecommendMoreFeaturesRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    ai_client: AIClientProtocol = Depends(get_ai_client),
) -> list[FeatureOut]:
    """Request additional AI feature suggestions without overwriting existing decisions."""
    project = get_project_with_write_access(db, project_id, current_user)
    reqs = db.execute(
        select(Requirement).where(Requirement.project_id == project.id)
    ).scalars().all()
    existing_feats = db.execute(
        select(FeatureRecommendation).where(FeatureRecommendation.project_id == project.id)
    ).scalars().all()

    result = ai_client.recommend_more_features(
        title=project.title,
        category=project.category,
        original_description=project.original_description,
        confirmed_requirements=[r.description for r in reqs if r.status == "confirmed"],
        existing_features=[
            {"name": f.name, "description": f.description, "selection": f.selection}
            for f in existing_feats
        ],
        focus=payload.focus.strip(),
    )

    known_names = {f.name.strip().lower() for f in existing_feats}
    added_count = 0
    for item in result.recommended_features:
        if item.name.strip().lower() in known_names:
            continue
        db.add(
            FeatureRecommendation(
                project_id=project.id,
                name=item.name.strip(),
                description=item.description.strip(),
                reason=item.reason.strip() if item.reason else None,
                priority=item.priority,
                source="ai",
                selection="pending",
            )
        )
        known_names.add(item.name.strip().lower())
        added_count += 1

    log_revision(
        db,
        project_id=project.id,
        description=f"Requested additional AI feature recommendations (+{added_count} new).",
        changed_by=current_user.name,
    )
    db.commit()

    rows = db.execute(
        select(FeatureRecommendation)
        .where(FeatureRecommendation.project_id == project.id)
        .order_by(FeatureRecommendation.id.asc())
    ).scalars().all()
    return [FeatureOut.model_validate(f) for f in rows]
