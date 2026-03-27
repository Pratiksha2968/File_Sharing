"""Security / access monitoring router."""
from fastapi import APIRouter
from pydantic import BaseModel
from services.security_service import record_access, get_security_report, get_all_alerts

router = APIRouter()


class AccessEvent(BaseModel):
    file_id: str
    user_id: str = "anonymous"


@router.post("/access")
def log_access(event: AccessEvent):
    result = record_access(event.file_id, event.user_id)
    return result


@router.get("/report/{file_id}")
def security_report(file_id: str):
    return get_security_report(file_id)


@router.get("/alerts")
def all_alerts():
    return {"alerts": get_all_alerts()}
