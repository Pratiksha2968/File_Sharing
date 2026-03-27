"""
Files Router
POST /api/files/upload  - Upload + full pipeline
GET  /api/files/        - List all files
GET  /api/files/{id}    - Get single file metadata
"""
import uuid
import io
import os
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, EmailStr
from services.database import mongo_db, s3_storage
from services.nlp_service import analyze_text
from services.graph_service import add_file_to_graph
from services.recommendation_service import recommend_users
from services.security_service import record_access
from services.email_service import send_share_email

router = APIRouter()

BUCKET = "smart-files-bucket"


def _extract_text(content: bytes, filename: str) -> str:
    """Extract text from uploaded bytes. Extend with PyPDF2 for real PDFs."""
    try:
        return content.decode("utf-8", errors="ignore")
    except Exception:
        return f"[Binary file: {filename} – text extraction not supported in mock mode]"


def _parse_s3_url(s3_url: str) -> tuple[str, str]:
    if not s3_url.startswith("s3://"):
        raise HTTPException(status_code=400, detail="Invalid storage URL")
    path = s3_url[len("s3://"):]
    parts = path.split("/", 1)
    if len(parts) != 2:
        raise HTTPException(status_code=400, detail="Invalid storage URL format")
    return parts[0], parts[1]


def _get_backend_base_url() -> str:
    return os.getenv("BACKEND_PUBLIC_URL", "http://127.0.0.1:8000").rstrip("/")


class ShareRequest(BaseModel):
    recipient_name: str
    recipient_email: EmailStr
    permission: str = "View"
    note: str | None = None


@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """
    Full pipeline:
    1. Read file bytes
    2. Simulate S3 upload
    3. Extract text
    4. NLP analysis
    5. Build knowledge graph
    6. Generate recommendations
    7. Store metadata in MongoDB
    """
    content = await file.read()
    file_id = str(uuid.uuid4())
    s3_key = f"uploads/{file_id}/{file.filename}"

    # 1. Simulate S3 storage
    s3_url = s3_storage.upload_file(content, BUCKET, s3_key)

    # 2. Extract text
    text = _extract_text(content, file.filename)

    # 3. NLP Analysis
    analysis = analyze_text(text)

    # 4. Build Knowledge Graph
    add_file_to_graph(
        file_id=file_id,
        filename=file.filename,
        keywords=analysis["keywords"],
        intent=analysis["intent"],
    )

    # 5. Recommendations
    recommended_users = recommend_users(
        keywords=analysis["keywords"],
        intent=analysis["intent"],
    )

    # 6. Persist metadata to MongoDB
    doc = {
        "file_id": file_id,
        "filename": file.filename,
        "s3_url": s3_url,
        "size_bytes": len(content),
        "content_type": file.content_type,
        "keywords": analysis["keywords"],
        "intent": analysis["intent"],
        "confidence": analysis["confidence"],
        "summary": analysis["summary"],
        "word_count": analysis["word_count"],
        "recommended_users": recommended_users,
        "spacy_used": analysis["spacy_used"],
        "plain_english": analysis["plain_english"],
        "shares": [],
    }
    mongo_db.insert_file(doc)

    # Step: Monitor Activity (security module starts tracking after Store)
    # This logs the uploader's initial access without triggering suspicious alerts.
    record_access(file_id, user_id="uploader_demo")

    return {
        "success": True,
        "file_id": file_id,
        "filename": file.filename,
        "s3_url": s3_url,
        "analysis": {
            "keywords": analysis["keywords"],
            "intent": analysis["intent"],
            "confidence": analysis["confidence"],
            "summary": analysis["summary"],
            "word_count": analysis["word_count"],
            "plain_english": analysis["plain_english"],
        },
        "recommended_users": recommended_users,
        "message": "File uploaded and processed successfully.",
    }


@router.get("/")
def list_files():
    files = mongo_db.get_all_files()
    return {"files": files, "total": len(files)}


@router.get("/{file_id}")
def get_file(file_id: str):
    doc = mongo_db.get_file(file_id)
    if not doc:
        raise HTTPException(status_code=404, detail="File not found")
    return doc


@router.post("/{file_id}/share")
def share_file(file_id: str, payload: ShareRequest):
    doc = mongo_db.get_file(file_id)
    if not doc:
        raise HTTPException(status_code=404, detail="File not found")

    permission = payload.permission.strip().title()
    if permission not in {"View", "Edit"}:
        raise HTTPException(status_code=400, detail="Permission must be View or Edit")

    share_record = {
        "share_id": str(uuid.uuid4()),
        "recipient_name": payload.recipient_name.strip(),
        "recipient_email": payload.recipient_email,
        "permission": permission,
        "note": payload.note.strip() if payload.note else None,
        "shared_at": datetime.utcnow().isoformat(),
    }

    shares = list(doc.get("shares", []))
    shares.append(share_record)
    mongo_db.update_file(file_id, {"shares": shares})

    access_url = f"/api/files/{file_id}/download?share_id={share_record['share_id']}"
    download_url = f"{_get_backend_base_url()}{access_url}"
    bucket, key = _parse_s3_url(doc.get("s3_url", ""))
    file_bytes = s3_storage.get_file(bucket, key)
    email_sent, email_error = send_share_email(
        recipient_name=share_record["recipient_name"],
        recipient_email=share_record["recipient_email"],
        filename=doc.get("filename", "shared-file"),
        permission=share_record["permission"],
        download_url=download_url,
        file_bytes=file_bytes,
        content_type=doc.get("content_type"),
        note=share_record["note"],
    )

    return {
        "success": True,
        "file_id": file_id,
        "share": share_record,
        "message": (
            f"File shared with {share_record['recipient_name']} ({share_record['permission']} access). "
            + ("Email sent successfully." if email_sent else "Email not sent.")
        ),
        "access_url": access_url,
        "download_url": download_url,
        "email_sent": email_sent,
        "email_error": email_error,
    }


@router.get("/{file_id}/shares")
def list_shares(file_id: str):
    doc = mongo_db.get_file(file_id)
    if not doc:
        raise HTTPException(status_code=404, detail="File not found")
    shares = doc.get("shares", [])
    return {"file_id": file_id, "shares": shares, "total": len(shares)}


@router.get("/{file_id}/download")
def download_shared_file(file_id: str, share_id: str = Query(...)):
    doc = mongo_db.get_file(file_id)
    if not doc:
        raise HTTPException(status_code=404, detail="File not found")

    shares = doc.get("shares", [])
    share = next((item for item in shares if item.get("share_id") == share_id), None)
    if not share:
        raise HTTPException(status_code=403, detail="Invalid or expired share link")

    bucket, key = _parse_s3_url(doc.get("s3_url", ""))
    file_bytes = s3_storage.get_file(bucket, key)
    if file_bytes is None:
        raise HTTPException(status_code=404, detail="Stored file content not found")

    record_access(file_id, user_id=share.get("recipient_email", "shared_recipient"))
    filename = doc.get("filename", "shared-file")
    media_type = doc.get("content_type") or "application/octet-stream"
    return StreamingResponse(
        io.BytesIO(file_bytes),
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
