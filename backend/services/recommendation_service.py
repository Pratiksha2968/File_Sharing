"""
Recommendation Engine
- Matches file content (intent + keywords) to mock users
- Assigns View/Edit permissions based on similarity score
- Uses NumPy cosine similarity for scoring
"""
import numpy as np
from typing import List, Dict
from services.nlp_service import build_tfidf_vector, compute_similarity

# ── Mock user database ────────────────────────────────────────────────────────
MOCK_USERS = [
    {"user_id": "u001", "name": "Aisha Patel",      "role": "Data Scientist",       "expertise": ["machine learning", "ai", "data", "algorithm", "model", "neural"]},
    {"user_id": "u002", "name": "Rohan Mehta",      "role": "Financial Analyst",    "expertise": ["revenue", "budget", "financial", "investment", "profit", "market"]},
    {"user_id": "u003", "name": "Priya Sharma",     "role": "Legal Counsel",        "expertise": ["contract", "legal", "compliance", "regulation", "policy", "law"]},
    {"user_id": "u004", "name": "Carlos Rivera",    "role": "Healthcare Researcher","expertise": ["medical", "health", "clinical", "patient", "treatment", "diagnosis"]},
    {"user_id": "u005", "name": "Emma Wilson",      "role": "Marketing Lead",       "expertise": ["campaign", "brand", "marketing", "audience", "product", "advertising"]},
    {"user_id": "u006", "name": "Dev Kapoor",       "role": "Backend Engineer",     "expertise": ["software", "api", "data", "system", "algorithm", "architecture"]},
    {"user_id": "u007", "name": "Sara Johansson",   "role": "Research Analyst",     "expertise": ["research", "study", "analysis", "findings", "methodology", "experiment"]},
    {"user_id": "u008", "name": "Marcus Thompson",  "role": "Operations Manager",   "expertise": ["operations", "logistics", "supply chain", "workflow", "process", "inventory"]},
    {"user_id": "u009", "name": "Fatima Al-Hassan", "role": "Education Specialist", "expertise": ["learning", "student", "curriculum", "academic", "training", "university"]},
    {"user_id": "u010", "name": "Lin Wei",          "role": "Business Strategist",  "expertise": ["strategy", "market", "growth", "business", "revenue", "competitive"]},
]

# Permission thresholds
EDIT_THRESHOLD = 0.55
VIEW_THRESHOLD = 0.20


def _build_vocab(keywords: List[str]) -> List[str]:
    """Build shared vocabulary from file keywords + all user expertise terms."""
    vocab = set(keywords)
    for user in MOCK_USERS:
        vocab.update(user["expertise"])
    return sorted(vocab)


def _user_vector(user: dict, vocabulary: List[str]) -> np.ndarray:
    freq = {term: 1 for term in user["expertise"]}
    return np.array([freq.get(w, 0) for w in vocabulary], dtype=np.float32)


def recommend_users(keywords: List[str], intent: str, top_n: int = 5) -> List[dict]:
    """
    Score each user against file keywords using cosine similarity.
    Returns top_n users with similarity score and assigned permission.
    """
    vocab = _build_vocab(keywords)

    # File vector: weighted by keyword frequency (all equal here)
    file_vec = build_tfidf_vector(" ".join(keywords), vocab)

    scored = []
    keyword_set = set(k.lower() for k in keywords)
    for user in MOCK_USERS:
        user_vec = _user_vector(user, vocab)
        score = compute_similarity(file_vec, user_vec)

        # Boost if user's role domain matches intent
        intent_lower = intent.lower()
        role_lower = user["role"].lower()
        if any(word in role_lower for word in intent_lower.split()[:3]):
            score = min(score * 1.35, 1.0)

        if score >= VIEW_THRESHOLD:
            permission = "Edit" if score >= EDIT_THRESHOLD else "View"
            overlap = [term for term in user["expertise"] if term.lower() in keyword_set]
            if overlap:
                reason = f"Strong overlap with file terms: {', '.join(overlap[:3])}"
            elif intent.lower().split()[0] in user["role"].lower():
                reason = f"Role appears aligned with the detected topic ({intent})"
            else:
                reason = "General relevance to the detected topic"
            scored.append({
                "user_id": user["user_id"],
                "name": user["name"],
                "role": user["role"],
                "similarity_score": round(score, 3),
                "permission": permission,
                "reason": reason,
            })

    scored.sort(key=lambda x: -x["similarity_score"])
    return scored[:top_n]
