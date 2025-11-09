# H-E-B Smart Inventory & Space Optimization System

A comprehensive inventory and space management platform with AI-powered demand forecasting, real-time tracking, and economic analytics.

## Features

- **Real-time Inventory Tracking**: Monitor stock levels with automatic restock alerts
- **Space Utilization Dashboards**: Track shelf and backroom space usage
- **AI Demand Forecasting**: ML-based predictions for optimized replenishment
- **Economic Analytics**: Comprehensive analysis of savings and turnover
- **Role-based Access**: User management for store staff
- **Beautiful UI**: Black glossy design with smooth animations

## Tech Stack

### Frontend
- React 18 + TypeScript
- Vite
- Framer Motion (animations)
- Chart.js (visualizations)
- Lucide React (icons)

### Backend
- FastAPI (Python)
- SQLAlchemy (ORM)
- SQLite (database)
- Scikit-learn (ML forecasting)
- Pandas (data processing)

## Installation

### Prerequisites
- Python 3.8+
- Node.js 16+
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment:
```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Initialize the database with sample data:
```bash
python init_db.py
```

5. Start the backend server:
```bash
uvicorn main:app --reload --port 8001
```

The API will be available at `http://localhost:8001`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3001`

## Default Login Credentials

After running `init_db.py`, you can login with:
- Username: `admin`
- Password: `admin123`

## API Documentation

Once the backend is running, visit:
- Swagger UI: `http://localhost:8001/docs`
- ReDoc: `http://localhost:8001/redoc`

## Project Structure

```
heb_app/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── database.py          # Database configuration
│   ├── models.py            # SQLAlchemy models
│   ├── schemas.py           # Pydantic schemas
│   ├── requirements.txt     # Python dependencies
│   └── init_db.py           # Database initialization script
├── frontend/
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── App.tsx          # Main app component
│   │   └── main.tsx         # Entry point
│   ├── package.json         # Node dependencies
│   └── vite.config.ts       # Vite configuration
└── README.md
```

## Key Features Implementation

### Inventory Management
- Track product quantities by location
- Automatic low-stock alerts
- Search and filter capabilities

### Space Management
- Monitor shelf and backroom utilization
- Visual charts and progress indicators
- Location-based tracking

### Demand Forecasting
- ML-based linear regression forecasting
- Configurable forecast periods (7-90 days)
- Confidence scoring

### Economic Analytics
- Total inventory value calculation
- Estimated savings projections
- Stock status distribution
- Performance metrics visualization

## Real Data Integration

### Importing Real Data

The system supports importing real data from CSV or Excel files:

1. **Products Import**: Upload products with columns: `name`, `sku`, `category`, `unit_price`, `reorder_point`, `optimal_shelf_space`
2. **Inventory Import**: Upload inventory with columns: `sku`, `quantity`, `location`
3. **Sales History Import**: Upload sales data with columns: `sku`, `quantity_sold`, `sale_date`, `revenue` (optional), `location` (optional)

Access the Data Import page from the navigation menu to upload files.

### Generating Realistic Sample Data

After initializing the database, you can generate realistic sales history with seasonal patterns:

```bash
cd backend
python generate_realistic_data.py
```

This script will:
- Generate 90 days of historical sales data with realistic patterns
- Include day-of-week effects (higher weekend sales)
- Add seasonal variations for certain products
- Update inventory levels based on sales patterns
- Automatically recalculate space utilization

### Automatic Space Calculation

The system now automatically calculates shelf space utilization based on:
- Product `optimal_shelf_space` values (relative to `reorder_point`)
- Current inventory quantities
- Location assignments
- Realistic spacing buffers (10% for product spacing, 20% for location overflow)

**Key Features:**
- **Automatic Updates**: Space recalculates when inventory is created, updated, or deleted
- **Realistic Formula**: Uses `reorder_point` as baseline for `optimal_shelf_space` calculation
- **Bulk Recalculation**: API endpoint to recalculate all locations at once
- **Smart Handling**: Automatically adjusts total space if usage exceeds capacity

See `backend/SPACE_CALCULATION.md` for detailed calculation methodology.

### Improved Forecasting

Forecasting now uses:
- **Sales History** (preferred): More accurate predictions using actual sales data
- **Inventory History** (fallback): Used when sales data is insufficient
- **Confidence Scoring**: Based on data variance and quality

## Development

### Running in Development Mode

Backend (with auto-reload):
```bash
cd backend
uvicorn main:app --reload
```

Frontend (with hot-reload):
```bash
cd frontend
npm run dev
```

### Building for Production

Frontend:
```bash
cd frontend
npm run build
```

The built files will be in `frontend/dist/`

## License

This project is created for educational purposes as part of the H-E-B Inventory Space Management Project.

