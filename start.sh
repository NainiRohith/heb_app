#!/bin/bash

echo "🚀 Starting H-E-B Inventory Management System"
echo ""

# Check if virtual environment exists
if [ ! -d "backend/venv" ]; then
    echo "📦 Creating Python virtual environment..."
    cd backend
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
    echo "✅ Backend dependencies installed"
    cd ..
else
    echo "✅ Virtual environment exists"
fi

# Check if database is initialized
if [ ! -f "backend/heb_inventory.db" ]; then
    echo "🗄️  Initializing database..."
    cd backend
    source venv/bin/activate
    python init_db.py
    cd ..
    echo "✅ Database initialized"
else
    echo "✅ Database exists"
fi

# Start backend
echo ""
echo "🔧 Starting backend server..."
cd backend
source venv/bin/activate
uvicorn main:app --reload --port 8001 &
BACKEND_PID=$!
cd ..
echo "✅ Backend running on http://localhost:8001 (PID: $BACKEND_PID)"

# Wait a bit for backend to start
sleep 3

# Check if node_modules exists
if [ ! -d "frontend/node_modules" ]; then
    echo ""
    echo "📦 Installing frontend dependencies..."
    cd frontend
    npm install
    cd ..
    echo "✅ Frontend dependencies installed"
else
    echo "✅ Frontend dependencies exist"
fi

# Start frontend
echo ""
echo "🎨 Starting frontend server..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..
echo "✅ Frontend running on http://localhost:3001 (PID: $FRONTEND_PID)"

echo ""
echo "✨ Application is running!"
echo "   Frontend: http://localhost:3001"
echo "   Backend API: http://localhost:8001"
echo "   API Docs: http://localhost:8001/docs"
echo ""
echo "Press Ctrl+C to stop all servers"

# Wait for user interrupt
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait

