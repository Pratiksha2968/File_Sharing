"""Recommendations router."""
from fastapi import APIRouter, HTTPException
from services.database import mongo_db
from services.recommendation_service import recommend_users

router = APIRouter()


@router.get("/{file_id}")
def get_recommendations(file_id: str):
    doc = mongo_db.get_file(file_id)
    if not doc:
        raise HTTPException(status_code=404, detail="File not found")
    return {
        "file_id": file_id,
        "recommended_users": doc.get("recommended_users", []),
    }
