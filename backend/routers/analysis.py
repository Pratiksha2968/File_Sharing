"""Analysis router – re-analyze any file on demand."""
from fastapi import APIRouter, HTTPException
from services.database import mongo_db
from services.nlp_service import analyze_text

router = APIRouter()


@router.get("/{file_id}")
def get_analysis(file_id: str):
    doc = mongo_db.get_file(file_id)
    if not doc:
        raise HTTPException(status_code=404, detail="File not found")
    return {
        "file_id": file_id,
        "keywords": doc.get("keywords", []),
        "intent": doc.get("intent", ""),
        "confidence": doc.get("confidence", 0),
        "summary": doc.get("summary", ""),
        "word_count": doc.get("word_count", 0),
        "plain_english": doc.get("plain_english", {}),
    }
