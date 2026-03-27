"""
Knowledge Graph Service
- Builds relationships between files via shared topics/keywords
- Uses Neo4j mock; swap for real neo4j driver in production
"""
import numpy as np
from typing import List, Dict
from services.database import neo4j_db, mongo_db
from services.nlp_service import build_tfidf_vector, compute_similarity

SIMILARITY_THRESHOLD = 0.20


def add_file_to_graph(file_id: str, filename: str, keywords: List[str], intent: str):
    """Insert a file node and connect it to topic nodes."""
    neo4j_db.add_file_node(file_id, filename)

    # Link to intent as primary topic
    neo4j_db.link_file_to_topic(file_id, intent)

    # Link to top keyword topics
    for kw in keywords[:5]:
        neo4j_db.link_file_to_topic(file_id, kw.title())

    # Compute similarity to all existing files and create edges
    _update_similarity_edges(file_id, keywords)


def _update_similarity_edges(new_file_id: str, new_keywords: List[str]):
    """Compare new file to all existing files, add SIMILAR_TO edges."""
    all_files = mongo_db.get_all_files()

    # Build shared vocabulary
    all_keywords = list(new_keywords)
    for f in all_files:
        if f["file_id"] != new_file_id:
            all_keywords += f.get("keywords", [])
    vocab = sorted(set(all_keywords))

    if not vocab:
        return

    new_vec = build_tfidf_vector(" ".join(new_keywords), vocab)

    for existing in all_files:
        if existing["file_id"] == new_file_id:
            continue
        existing_kw = existing.get("keywords", [])
        existing_vec = build_tfidf_vector(" ".join(existing_kw), vocab)
        score = compute_similarity(new_vec, existing_vec)
        if score >= SIMILARITY_THRESHOLD:
            neo4j_db.link_similar_files(new_file_id, existing["file_id"], round(score, 3))


def get_related_files(file_id: str) -> List[dict]:
    """Return related files with scores, enriched with metadata from MongoDB."""
    raw = neo4j_db.get_related_files(file_id)
    enriched = []
    for rel in raw:
        meta = mongo_db.get_file(rel["file_id"])
        if meta:
            enriched.append({
                "file_id": rel["file_id"],
                "filename": meta.get("filename", "Unknown"),
                "intent": meta.get("intent", ""),
                "keywords": meta.get("keywords", [])[:4],
                "similarity_score": rel["score"],
            })
    enriched.sort(key=lambda x: -x["similarity_score"])
    return enriched


def get_graph_data() -> dict:
    """Return full graph snapshot for visualization."""
    snapshot = neo4j_db.get_graph_snapshot()
    return snapshot
