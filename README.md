# ⚡ SmartShare AI — Intent-Aware Smart File Sharing System

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![spaCy](https://img.shields.io/badge/spaCy-3.7-09A3D5?style=flat-square&logo=spacy&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)
![CI](https://img.shields.io/github/actions/workflow/status/YOUR_USERNAME/smart-file-sharing/ci.yml?style=flat-square&label=CI)

> **Datathon Project** · AI-powered file sharing that understands *what your files are about* — automatically extracting intent, building a knowledge graph of related documents, recommending the right people, and monitoring for suspicious access.

---

## 📸 Features

| Module | What it does |
|--------|-------------|
| **📤 Upload** | Drag-and-drop file upload; stored in simulated AWS S3 |
| **🧠 NLP Analysis** | spaCy extracts keywords, detects intent/domain, generates extractive summary |
| **🕸 Knowledge Graph** | Neo4j (mocked) builds File→Topic and File↔File similarity edges |
| **🤝 Recommendations** | NumPy cosine similarity matches files to the right users with Edit/View permissions |
| **🛡 Security Monitor** | Sliding-window burst detection flags suspicious access patterns |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        SYSTEM PIPELINE                          │
│                                                                 │
│  Upload ──► Extract ──► NLP ──► Graph ──► Recommend ──► Store  │
│    │           │          │        │           │           │    │
│   S3         Text       spaCy   Neo4j        NumPy      MongoDB │
│  (mock)    parsing    keywords  nodes       cosine     metadata │
│                       intent   edges       scoring             │
│                       summary  SIMILAR_TO  Edit/View           │
└─────────────────────────────────────────────────────────────────┘

  Frontend (React 18)
       │
       │  REST / JSON
       ▼
  Backend (FastAPI)
       │
       ├── MockMongoDB ──► replace with pymongo + MongoDB Atlas
       ├── MockNeo4j   ──► replace with neo4j driver + Neo4j AuraDB
       └── MockS3      ──► replace with boto3 + AWS S3
```

---

## 📁 Project Structure

```
smart-file-sharing/
│
├── .github/
│   └── workflows/
│       └── ci.yml                  # GitHub Actions: lint + build
│
├── backend/                        # Python / FastAPI
│   ├── Dockerfile
│   ├── main.py                     # App entry, CORS, router mounts
│   ├── requirements.txt
│   ├── routers/
│   │   ├── files.py                # POST /upload · GET /files
│   │   ├── analysis.py             # GET /analysis/{id}
│   │   ├── graph.py                # GET /graph/related · /snapshot
│   │   ├── recommendations.py      # GET /recommendations/{id}
│   │   └── security.py             # POST /access · GET /report · /alerts
│   ├── services/
│   │   ├── database.py             # MockMongoDB + MockNeo4j + MockS3
│   │   ├── nlp_service.py          # spaCy pipeline (keywords/intent/summary)
│   │   ├── graph_service.py        # Knowledge graph builder
│   │   ├── recommendation_service.py # NumPy cosine user-matching
│   │   └── security_service.py     # Burst-detection monitor
│   └── tests/
│       └── test_api.py             # pytest test suite
│
├── frontend/                       # React 18
│   ├── Dockerfile
│   ├── package.json
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── App.js                  # Tab navigation shell
│       ├── index.js                # React entry point
│       ├── styles/
│       │   └── global.css          # CSS design system (variables, cards, badges)
│       ├── utils/
│       │   └── api.js              # Axios API client
│       └── components/
│           ├── Header.jsx          # Navbar + live backend health dot
│           ├── FlowDiagram.jsx     # Animated 7-step pipeline viz
│           ├── StatsBar.jsx        # Aggregate stats (files, keywords, users)
│           ├── UploadSection.jsx   # Drag-drop + stage progress bar
│           ├── AnalysisCard.jsx    # NLP results + user recommendations
│           └── FileLibrary.jsx     # All files, related docs, security status
│
├── sample_files/                   # Demo files to test with
│   ├── healthcare_ai_research.txt
│   └── finance_q3_report.txt
│
├── docker-compose.yml              # Full stack: backend + frontend + mongo + neo4j
├── .env.example                    # Copy to .env and fill in credentials
├── .gitignore
├── LICENSE                         # MIT
├── CONTRIBUTING.md
├── start.sh                        # One-command local start (macOS/Linux)
└── README.md
```

---

## 🚀 Quick Start (Local — No Docker)

### Prerequisites
- Python **3.10+**
- Node.js **18+** and npm

### 1. Clone the repo
```bash
git clone https://github.com/YOUR_USERNAME/smart-file-sharing.git
cd smart-file-sharing
```

### 2. Backend
```bash
cd backend

# Create & activate virtual environment
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Optional: enable spaCy (fallback NLP works if spaCy isn't installed)
# pip install spacy==3.7.4
# python -m spacy download en_core_web_sm

# Start the server
uvicorn main:app --reload --port 8000
```

✅ API live at **http://localhost:8000**  
✅ Swagger docs at **http://localhost:8000/docs**

### 3. Frontend
Open a **new terminal**:
```bash
cd frontend
npm install
npm start
```

✅ App live at **http://localhost:3000**

---

## 🐳 Quick Start (Docker Compose)

Starts backend + frontend + real MongoDB + real Neo4j:

```bash
# Copy and configure env vars
cp .env.example .env

# Build and start everything
docker-compose up --build
```

| Service | URL |
|---------|-----|
| React App | http://localhost:3000 |
| FastAPI | http://localhost:8000 |
| Swagger Docs | http://localhost:8000/docs |
| Neo4j Browser | http://localhost:7474 |
| MongoDB | mongodb://localhost:27017 |

---

## 🧪 Running Tests

```bash
cd backend
source venv/bin/activate
pytest tests/ -v
```

Expected output:
```
tests/test_api.py::test_health                  PASSED
tests/test_api.py::test_list_files_empty        PASSED
tests/test_api.py::test_upload_text_file        PASSED
tests/test_api.py::test_upload_then_get         PASSED
tests/test_api.py::test_log_access              PASSED
tests/test_api.py::test_burst_detection         PASSED
tests/test_api.py::test_nlp_keywords            PASSED
tests/test_api.py::test_nlp_intent_detection    PASSED
tests/test_api.py::test_graph_related_files     PASSED
tests/test_api.py::test_graph_snapshot          PASSED
```

---

## 📡 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/health` | Health check |
| `POST` | `/api/files/upload` | Upload file + run full pipeline |
| `GET`  | `/api/files/` | List all uploaded files |
| `GET`  | `/api/files/{id}` | Get file metadata |
| `GET`  | `/api/analysis/{id}` | NLP results for a file |
| `GET`  | `/api/graph/related/{id}` | Related files via knowledge graph |
| `GET`  | `/api/graph/snapshot` | Full graph nodes + edges |
| `GET`  | `/api/recommendations/{id}` | Recommended users for a file |
| `POST` | `/api/security/access` | Log a file access event |
| `GET`  | `/api/security/report/{id}` | Security report for a file |
| `GET`  | `/api/security/alerts` | All currently flagged files |

---

## 🔌 Production Upgrade Guide

All three data services are **drop-in replaceable** in `backend/services/database.py`:

### Real MongoDB
```bash
pip install pymongo
```
```python
from pymongo import MongoClient
client = MongoClient(os.getenv("MONGO_URI"))
db = client[os.getenv("MONGO_DB_NAME")]
```

### Real Neo4j
```bash
pip install neo4j
```
```python
from neo4j import GraphDatabase
driver = GraphDatabase.driver(
    os.getenv("NEO4J_URI"),
    auth=(os.getenv("NEO4J_USER"), os.getenv("NEO4J_PASSWORD"))
)
```

### Real AWS S3
```bash
pip install boto3
```
```python
import boto3
s3 = boto3.client(
    "s3",
    aws_access_key_id=os.getenv("AWS_ACCESS_KEY_ID"),
    aws_secret_access_key=os.getenv("AWS_SECRET_ACCESS_KEY"),
    region_name=os.getenv("AWS_REGION"),
)
s3.upload_fileobj(file_obj, os.getenv("S3_BUCKET_NAME"), key)
```

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, CSS Variables, Axios |
| Backend | Python 3.11, FastAPI, Uvicorn |
| NLP | spaCy `en_core_web_sm`, NumPy |
| Database | MongoDB (mocked → pymongo) |
| Graph DB | Neo4j (mocked → neo4j driver) |
| File Storage | AWS S3 (mocked → boto3) |
| Similarity | NumPy cosine similarity |
| Security | Sliding-window burst detection |
| CI | GitHub Actions |
| Containers | Docker + Docker Compose |

---

## 📄 License

MIT © 2024 SmartShare AI Datathon Team
