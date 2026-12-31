"""Per-project reference image upload, listing, streaming, deletion, and Gemini Vision analysis."""

from pathlib import Path
import uuid

from fastapi import APIRouter, Depends, File, UploadFile, status
from fastapi.responses import FileResponse, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai import AIClientProtocol, get_ai_client
from app.database import get_db
from app.models import ProjectImage, User
from app.services.revision_log import log_revision
from app.utils.exceptions import BadRequestError, NotFoundError
from app.utils.security import (
    get_current_user,
    get_project_with_read_access,
    get_project_with_write_access,
)

router = APIRouter(prefix="/projects/{project_id}/images", tags=["Reference Images"])

UPLOAD_ROOT = (Path(__file__).resolve().parents[2] / "uploads" / "projects").resolve()
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".pdf"}
ALLOWED_MIME_TYPES = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/webp": ".webp",
    "application/pdf": ".pdf",
}
MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_IMAGES_PER_PROJECT = 6


def _serialize(img: ProjectImage) -> dict[str, object]:
    is_pdf = img.mime_type == "application/pdf" or img.original_name.lower().endswith(".pdf")
    return {
        "id": img.id,
        "project_id": img.project_id,
        "original_name": img.original_name,
        "mime_type": img.mime_type,
        "file_type": "pdf" if is_pdf else "image",
        "file_size": img.file_size,
        "ai_description": img.ai_description,
        "uploaded_at": img.uploaded_at.isoformat() if img.uploaded_at else None,
        "url": f"/projects/{img.project_id}/images/{img.id}/file",
    }


@router.get("")
def list_project_images(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[dict[str, object]]:
    project = get_project_with_read_access(db, project_id, current_user)
    rows = db.execute(
        select(ProjectImage)
        .where(ProjectImage.project_id == project.id)
        .order_by(ProjectImage.uploaded_at.asc())
    ).scalars().all()
    return [_serialize(r) for r in rows]


@router.post("", status_code=status.HTTP_201_CREATED)
async def upload_project_images(
    project_id: int,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    ai_client: AIClientProtocol = Depends(get_ai_client),
) -> list[dict[str, object]]:
    project = get_project_with_write_access(db, project_id, current_user)
    existing = db.execute(
        select(ProjectImage).where(ProjectImage.project_id == project.id)
    ).scalars().all()
    if len(existing) + len(files) > MAX_IMAGES_PER_PROJECT:
        raise BadRequestError(
            f"Maximum {MAX_IMAGES_PER_PROJECT} reference images allowed per project.",
            code="TOO_MANY_IMAGES",
        )

    project_dir = (UPLOAD_ROOT / str(project.id)).resolve()
    if UPLOAD_ROOT not in project_dir.parents and project_dir != UPLOAD_ROOT:
        raise BadRequestError("Invalid upload path.", code="INVALID_PATH")
    project_dir.mkdir(parents=True, exist_ok=True)

    saved_records: list[ProjectImage] = []
    for upload in files:
        raw_name = Path(upload.filename or "reference.png").name
        ext = Path(raw_name).suffix.lower()
        mime = (upload.content_type or "").lower()
        if ext not in ALLOWED_EXTENSIONS and mime not in ALLOWED_MIME_TYPES:
            raise BadRequestError(
                f"Unsupported file format for '{raw_name}'. Allowed: PDF, PNG, JPG, JPEG, WEBP.",
                code="INVALID_IMAGE_TYPE",
            )
        final_ext = ext if ext in ALLOWED_EXTENSIONS else ALLOWED_MIME_TYPES[mime]
        if final_ext == ".pdf" or mime == "application/pdf":
            final_mime = "application/pdf"
        else:
            final_mime = mime if mime in ALLOWED_MIME_TYPES else f"image/{'jpeg' if final_ext in ('.jpg', '.jpeg') else final_ext.lstrip('.')}"

        content = await upload.read()
        if not content:
            raise BadRequestError(f"Uploaded file '{raw_name}' is empty.", code="EMPTY_FILE")
        if len(content) > MAX_FILE_BYTES:
            raise BadRequestError(
                f"File '{raw_name}' exceeds the 5 MB limit.",
                code="IMAGE_TOO_LARGE",
            )

        stored_name = f"{uuid.uuid4().hex}{final_ext}"
        stored_path = (project_dir / stored_name).resolve()
        stored_path.write_bytes(content)

        ai_desc: str | None = None
        if final_mime != "application/pdf":
            try:
                vision = ai_client.analyze_reference_image(
                    image_bytes=content,
                    mime_type=final_mime,
                    filename=raw_name,
                )
                ai_desc = vision.summary
            except Exception:
                # File is still stored safely; AI description can be added when Gemini is configured.
                ai_desc = None

        rec = ProjectImage(
            project_id=project.id,
            original_name=raw_name[:255],
            mime_type=final_mime,
            file_size=len(content),
            stored_path=str(stored_path),
            ai_description=ai_desc,
        )
        db.add(rec)
        saved_records.append(rec)

    log_revision(
        db,
        project_id=project.id,
        description=f"Uploaded {len(saved_records)} reference file(s).",
        changed_by=current_user.name,
    )
    db.commit()
    for r in saved_records:
        db.refresh(r)
    return [_serialize(r) for r in saved_records]


@router.get("/{image_id}/file")
def get_project_image_file(
    project_id: int,
    image_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FileResponse:
    project = get_project_with_read_access(db, project_id, current_user)
    img = db.execute(
        select(ProjectImage).where(
            ProjectImage.id == image_id,
            ProjectImage.project_id == project.id,
        )
    ).scalar_one_or_none()
    if img is None:
        raise NotFoundError("Reference image not found.", code="IMAGE_NOT_FOUND")
    file_path = Path(img.stored_path).resolve()
    if not file_path.exists() or UPLOAD_ROOT not in file_path.parents:
        raise NotFoundError("Stored image file is missing.", code="IMAGE_FILE_MISSING")
    return FileResponse(path=str(file_path), media_type=img.mime_type, filename=img.original_name)


@router.delete("/{image_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project_image(
    project_id: int,
    image_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    project = get_project_with_write_access(db, project_id, current_user)
    img = db.execute(
        select(ProjectImage).where(
            ProjectImage.id == image_id,
            ProjectImage.project_id == project.id,
        )
    ).scalar_one_or_none()
    if img is None:
        raise NotFoundError("Reference image not found.", code="IMAGE_NOT_FOUND")
    file_path = Path(img.stored_path).resolve()
    if file_path.exists() and UPLOAD_ROOT in file_path.parents:
        file_path.unlink(missing_ok=True)
    db.delete(img)
    log_revision(
        db,
        project_id=project.id,
        description=f"Removed reference image: {img.original_name}.",
        changed_by=current_user.name,
    )
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
