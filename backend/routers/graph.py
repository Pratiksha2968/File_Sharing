"""Knowledge Graph router."""
from fastapi import APIRouter
from services.graph_service import get_related_files, get_graph_data

router = APIRouter()


@router.get("/related/{file_id}")
def related_files(file_id: str):
    related = get_related_files(file_id)
    return {"file_id": file_id, "related_files": related, "count": len(related)}


@router.get("/snapshot")
def graph_snapshot():
    return get_graph_data()
