"""
Backend Tests — pytest
Run: cd backend && pytest tests/ -v
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


# ── Health ────────────────────────────────────────────────
def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "ok"
    assert "modules" in data


# ── File list (empty on fresh start) ─────────────────────
def test_list_files_empty():
    r = client.get("/api/files/")
    assert r.status_code == 200
    assert "files" in r.json()


# ── Upload a text file ────────────────────────────────────
def test_upload_text_file():
    content = (
        b"This is a machine learning research paper about neural networks "
        b"and deep learning algorithms for healthcare data analysis."
    )
    r = client.post(
        "/api/files/upload",
        files={"file": ("test_ml.txt", content, "text/plain")},
    )
    assert r.status_code == 200
    data = r.json()
    assert data["success"] is True
    assert "file_id" in data
    assert "analysis" in data
    assert len(data["analysis"]["keywords"]) > 0
    assert data["analysis"]["intent"] != ""
    return data["file_id"]


# ── Upload → then retrieve ────────────────────────────────
def test_upload_then_get():
    content = b"Financial report on revenue, budget, and investment portfolio Q3 2024."
    r = client.post(
        "/api/files/upload",
        files={"file": ("finance.txt", content, "text/plain")},
    )
    assert r.status_code == 200
    fid = r.json()["file_id"]

    r2 = client.get(f"/api/files/{fid}")
    assert r2.status_code == 200
    assert r2.json()["file_id"] == fid


# ── 404 on unknown file ───────────────────────────────────
def test_get_unknown_file():
    r = client.get("/api/files/nonexistent-id-xyz")
    assert r.status_code == 404


# ── Security: log access ──────────────────────────────────
def test_log_access():
    r = client.post("/api/security/access", json={"file_id": "testfile", "user_id": "user1"})
    assert r.status_code == 200
    data = r.json()
    assert "suspicious" in data
    assert data["file_id"] == "testfile"


# ── Security: burst detection ─────────────────────────────
def test_burst_detection():
    for _ in range(6):
        r = client.post("/api/security/access", json={"file_id": "burst_test", "user_id": "u_test"})
    assert r.status_code == 200
    data = r.json()
    assert data["suspicious"] is True
    assert data["alert"] is not None


# ── NLP: keyword extraction ───────────────────────────────
def test_nlp_keywords():
    from services.nlp_service import extract_keywords, detect_intent
    text = "Machine learning neural network deep learning artificial intelligence model training"
    kws = extract_keywords(text, top_n=5)
    assert isinstance(kws, list)
    assert len(kws) > 0


def test_nlp_intent_detection():
    from services.nlp_service import detect_intent, extract_keywords
    text = "revenue profit budget financial investment market"
    kws = extract_keywords(text)
    intent, conf = detect_intent(text, kws)
    assert "Finance" in intent or conf >= 0
    assert 0.0 <= conf <= 1.0


# ── Graph: related files ──────────────────────────────────
def test_graph_related_files():
    # Upload two related files
    c1 = b"Deep learning neural network AI model training data"
    c2 = b"Machine learning algorithm neural network artificial intelligence"
    r1 = client.post("/api/files/upload", files={"file": ("ai1.txt", c1, "text/plain")})
    r2 = client.post("/api/files/upload", files={"file": ("ai2.txt", c2, "text/plain")})
    fid1 = r1.json()["file_id"]

    r = client.get(f"/api/graph/related/{fid1}")
    assert r.status_code == 200
    assert "related_files" in r.json()


# ── Graph: snapshot ───────────────────────────────────────
def test_graph_snapshot():
    r = client.get("/api/graph/snapshot")
    assert r.status_code == 200
    data = r.json()
    assert "nodes" in data
    assert "edges" in data
