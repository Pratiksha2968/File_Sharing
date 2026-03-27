#!/bin/bash
# ─────────────────────────────────────────────────
#  SmartShare AI — One-command local start
#  Usage: chmod +x start.sh && ./start.sh
# ─────────────────────────────────────────────────
set -e

RED='\033[0;31m'; GREEN='\033[0;32m'; CYAN='\033[0;36m'; NC='\033[0m'

echo -e "${CYAN}"
echo "  ⚡ SmartShare AI — Starting..."
echo -e "${NC}"

# ── Backend ───────────────────────────────────────
echo -e "${GREEN}[Backend]${NC} Setting up Python environment..."
cd backend

if [ ! -d "venv" ]; then
  python3 -m venv venv
fi

source venv/bin/activate
pip install -r requirements.txt -q

# Download spaCy model if missing
python -c "import spacy; spacy.load('en_core_web_sm')" 2>/dev/null || \
  python -m spacy download en_core_web_sm -q

echo -e "${GREEN}[Backend]${NC} Starting FastAPI on http://localhost:8000"
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!
cd ..

# ── Frontend ──────────────────────────────────────
echo -e "${GREEN}[Frontend]${NC} Installing Node packages..."
cd frontend
npm install --silent 2>/dev/null || npm install

echo -e "${GREEN}[Frontend]${NC} Starting React on http://localhost:3000"
npm start &
FRONTEND_PID=$!
cd ..

# ── Summary ───────────────────────────────────────
echo ""
echo -e "${CYAN}═══════════════════════════════════════════${NC}"
echo -e "  ✅  Frontend : ${GREEN}http://localhost:3000${NC}"
echo -e "  ✅  Backend  : ${GREEN}http://localhost:8000${NC}"
echo -e "  ✅  API Docs : ${GREEN}http://localhost:8000/docs${NC}"
echo -e "${CYAN}═══════════════════════════════════════════${NC}"
echo ""
echo "Press Ctrl+C to stop both servers."

trap "echo ''; echo 'Stopping...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM
wait
