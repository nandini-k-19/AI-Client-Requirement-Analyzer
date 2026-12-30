"""Shared helper for recording numbered project revisions."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import ProjectRevision


def log_revision(
    db: Session,
    *,
    project_id: int,
    description: str,
    changed_by: str,
) -> ProjectRevision:
    latest = (
        db.execute(
            select(ProjectRevision.revision_number)
            .where(ProjectRevision.project_id == project_id)
            .order_by(ProjectRevision.revision_number.desc())
            .limit(1)
        ).scalar_one_or_none()
        or 0
    )
    entry = ProjectRevision(
        project_id=project_id,
        revision_number=latest + 1,
        description=description,
        changed_by=changed_by,
    )
    db.add(entry)
    return entry
