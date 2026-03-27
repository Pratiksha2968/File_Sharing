"""
Security Monitoring Service
- Tracks file access events with timestamps
- Detects rapid/burst access patterns → "Suspicious Activity"
- Thresholds: >5 accesses within 60 seconds = suspicious
"""
from datetime import datetime, timedelta
from typing import Dict, List
from collections import defaultdict

# In-memory access log: {file_id: [timestamp, ...]}
_access_log: Dict[str, List[datetime]] = defaultdict(list)
_user_log: Dict[str, List[datetime]] = defaultdict(list)

BURST_WINDOW_SECONDS = 60
BURST_THRESHOLD = 5          # accesses per file in window
USER_BURST_THRESHOLD = 10    # total accesses per user in window


def record_access(file_id: str, user_id: str) -> dict:
    """Log an access event and evaluate for suspicious activity."""
    now = datetime.utcnow()
    _access_log[file_id].append(now)
    _user_log[user_id].append(now)

    # Prune old entries
    window = now - timedelta(seconds=BURST_WINDOW_SECONDS)
    _access_log[file_id] = [t for t in _access_log[file_id] if t > window]
    _user_log[user_id] = [t for t in _user_log[user_id] if t > window]

    file_count = len(_access_log[file_id])
    user_count = len(_user_log[user_id])

    suspicious = False
    reason = None

    if file_count > BURST_THRESHOLD:
        suspicious = True
        reason = f"File accessed {file_count} times in {BURST_WINDOW_SECONDS}s (threshold: {BURST_THRESHOLD})"
    elif user_count > USER_BURST_THRESHOLD:
        suspicious = True
        reason = f"User {user_id} made {user_count} accesses in {BURST_WINDOW_SECONDS}s"

    return {
        "file_id": file_id,
        "user_id": user_id,
        "timestamp": now.isoformat(),
        "access_count_in_window": file_count,
        "suspicious": suspicious,
        "alert": "Suspicious Activity Detected" if suspicious else None,
        "reason": reason,
    }


def get_security_report(file_id: str) -> dict:
    """Return access statistics for a file."""
    logs = _access_log.get(file_id, [])
    return {
        "file_id": file_id,
        "total_recent_accesses": len(logs),
        "is_suspicious": len(logs) > BURST_THRESHOLD,
        "timestamps": [t.isoformat() for t in logs[-20:]],  # last 20
    }


def get_all_alerts() -> List[dict]:
    """Return all files currently flagged as suspicious."""
    alerts = []
    for fid, timestamps in _access_log.items():
        if len(timestamps) > BURST_THRESHOLD:
            alerts.append({
                "file_id": fid,
                "access_count": len(timestamps),
                "alert": "Suspicious Activity Detected"
            })
    return alerts
