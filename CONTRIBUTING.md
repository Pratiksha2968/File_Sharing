# Contributing to SmartShare AI

Thank you for considering a contribution! Here's how to get started.

## Local Development Setup

### Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm start
```

## Running Tests
```bash
# Backend
cd backend && pytest tests/ -v

# Frontend (if tests added)
cd frontend && npm test
```

## Branch Strategy
- `main` — stable, production-ready
- `develop` — integration branch
- `feature/your-feature` — feature branches (PR into `develop`)

## Code Style
- **Python**: follow PEP 8; use type hints where practical
- **JavaScript/React**: functional components + hooks; no class components
- **Commits**: use conventional commits — `feat:`, `fix:`, `docs:`, `refactor:`

## Swapping Mock Services for Real Ones
See the **Production Upgrade** section in `README.md` for drop-in instructions for MongoDB, Neo4j, and AWS S3.

## Pull Request Checklist
- [ ] Code runs locally without errors
- [ ] Backend tests pass (`pytest tests/ -v`)
- [ ] No secrets or `.env` files committed
- [ ] README updated if behaviour changes
