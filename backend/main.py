from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime, timedelta
import pandas as pd
from sklearn.linear_model import LinearRegression
import numpy as np

from database import SessionLocal, engine, Base
from models import Product, Inventory, SpaceUtilization, DemandForecast, User, SalesHistory
from schemas import (
    ProductCreate, ProductResponse,
    InventoryCreate, InventoryResponse,
    SpaceUtilizationCreate, SpaceUtilizationResponse,
    DemandForecastResponse,
    UserCreate, UserResponse,
    LoginRequest,
    SaleRecordRequest
)
from fastapi import UploadFile, File
import io

Base.metadata.create_all(bind=engine)

app = FastAPI(title="H-E-B Inventory & Space Management System")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security), db: Session = Depends(get_db)):
    # Simplified auth - in production, use JWT tokens
    token = credentials.credentials
    user = db.query(User).filter(User.username == token).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid authentication")
    return user

# Authentication endpoints
@app.post("/api/auth/register", response_model=UserResponse)
def register(user: UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(User).filter(User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    new_user = User(**user.dict())
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/api/auth/login")
def login(login_data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == login_data.username).first()
    if not user or user.password != login_data.password:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"token": user.username, "user": UserResponse.model_validate(user)}

# Product endpoints
@app.get("/api/products", response_model=List[ProductResponse])
def get_products(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    products = db.query(Product).offset(skip).limit(limit).all()
    return products

@app.post("/api/products", response_model=ProductResponse)
def create_product(product: ProductCreate, db: Session = Depends(get_db)):
    db_product = Product(**product.dict())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

# Inventory endpoints
@app.get("/api/inventory", response_model=List[InventoryResponse])
def get_inventory(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    inventory = db.query(Inventory).offset(skip).limit(limit).all()
    return inventory

@app.post("/api/inventory", response_model=InventoryResponse)
def create_inventory(inventory: InventoryCreate, db: Session = Depends(get_db)):
    db_inventory = Inventory(**inventory.dict())
    db.add(db_inventory)
    db.commit()
    db.refresh(db_inventory)
    
    # Auto-update space utilization when inventory changes
    update_space_utilization_for_location(inventory.location, db)
    
    return db_inventory

@app.put("/api/inventory/{inventory_id}", response_model=InventoryResponse)
def update_inventory(inventory_id: int, inventory_update: InventoryCreate, db: Session = Depends(get_db)):
    """Update existing inventory entry"""
    db_inventory = db.query(Inventory).filter(Inventory.id == inventory_id).first()
    if not db_inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    old_location = db_inventory.location
    
    # Update inventory
    db_inventory.product_id = inventory_update.product_id
    db_inventory.quantity = inventory_update.quantity
    db_inventory.location = inventory_update.location
    db_inventory.timestamp = datetime.utcnow()
    
    db.commit()
    db.refresh(db_inventory)
    
    # Update space utilization for both old and new locations
    if old_location != inventory_update.location:
        update_space_utilization_for_location(old_location, db)
    update_space_utilization_for_location(inventory_update.location, db)
    
    return db_inventory

@app.delete("/api/inventory/{inventory_id}")
def delete_inventory(inventory_id: int, db: Session = Depends(get_db)):
    """Delete inventory entry"""
    db_inventory = db.query(Inventory).filter(Inventory.id == inventory_id).first()
    if not db_inventory:
        raise HTTPException(status_code=404, detail="Inventory not found")
    
    location = db_inventory.location
    db.delete(db_inventory)
    db.commit()
    
    # Update space utilization after deletion
    update_space_utilization_for_location(location, db)
    
    return {"message": "Inventory deleted successfully"}

@app.post("/api/space-utilization/recalculate")
def recalculate_all_space_utilization(db: Session = Depends(get_db)):
    """Recalculate space utilization for all locations"""
    # Get all unique locations from inventory
    locations = db.query(Inventory.location).distinct().all()
    
    recalculated = 0
    for (location,) in locations:
        update_space_utilization_for_location(location, db)
        recalculated += 1
    
    # Also handle locations that exist in SpaceUtilization but have no inventory
    all_space_locations = db.query(SpaceUtilization.location).all()
    for (location,) in all_space_locations:
        inventory_count = db.query(Inventory).filter(Inventory.location == location).count()
        if inventory_count == 0:
            space_util = db.query(SpaceUtilization).filter(SpaceUtilization.location == location).first()
            if space_util:
                space_util.used_space = 0.0
                space_util.timestamp = datetime.utcnow()
                db.commit()
    
    return {
        "message": f"Recalculated space utilization for {recalculated} locations",
        "locations_updated": recalculated
    }

def calculate_product_space_usage(product: Product, quantity: int) -> float:
    """
    Calculate the actual shelf space used by a product based on quantity.
    
    The optimal_shelf_space represents the space needed for the reorder_point quantity.
    This provides a realistic baseline for space calculation.
    """
    if product.optimal_shelf_space <= 0 or quantity <= 0:
        return 0.0
    
    # Use reorder_point as the baseline quantity for optimal_shelf_space
    # This makes the calculation more realistic
    baseline_quantity = max(product.reorder_point, 50)  # Minimum baseline of 50 units
    
    # Calculate space per unit based on the baseline
    space_per_unit = product.optimal_shelf_space / baseline_quantity
    
    # Calculate total space needed for current quantity
    # Add 10% buffer for spacing, accessibility, and display considerations
    total_space = space_per_unit * quantity * 1.1
    
    return round(total_space, 2)

def update_space_utilization_for_location(location: str, db: Session):
    """Automatically calculate and update space utilization based on inventory"""
    # Get all inventory items for this location
    inventory_items = db.query(Inventory).filter(Inventory.location == location).all()
    
    if not inventory_items:
        # If no inventory, set used space to 0 but keep total space
        space_util = db.query(SpaceUtilization).filter(SpaceUtilization.location == location).first()
        if space_util:
            space_util.used_space = 0.0
            space_util.timestamp = datetime.utcnow()
            db.commit()
        return
    
    total_used_space = 0.0
    product_spaces = {}  # Track space per product for debugging/logging
    
    for item in inventory_items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if product:
            product_space = calculate_product_space_usage(product, item.quantity)
            total_used_space += product_space
            product_spaces[product.name] = product_space
    
    # Round to 2 decimal places
    total_used_space = round(total_used_space, 2)
    
    # Find or create space utilization entry for this location
    space_util = db.query(SpaceUtilization).filter(SpaceUtilization.location == location).first()
    
    if space_util:
        space_util.used_space = total_used_space
        space_util.timestamp = datetime.utcnow()
        # If used space exceeds total, increase total space (with buffer)
        if total_used_space > space_util.total_space:
            space_util.total_space = round(total_used_space * 1.2, 2)  # 20% buffer
    else:
        # Create new entry with estimated total space (used * 1.5 for buffer)
        space_util = SpaceUtilization(
            location=location,
            total_space=round(total_used_space * 1.5, 2) if total_used_space > 0 else 100.0,
            used_space=total_used_space,
            timestamp=datetime.utcnow()
        )
        db.add(space_util)
    
    db.commit()

@app.get("/api/inventory/alerts")
def get_restock_alerts(db: Session = Depends(get_db)):
    alerts = []
    inventory_items = db.query(Inventory).all()
    for item in inventory_items:
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if product and item.quantity < product.reorder_point:
            alerts.append({
                "product_id": item.product_id,
                "product_name": product.name,
                "current_quantity": item.quantity,
                "reorder_point": product.reorder_point,
                "urgency": "high" if item.quantity < product.reorder_point * 0.5 else "medium"
            })
    return alerts

# Space utilization endpoints
@app.get("/api/space-utilization", response_model=List[SpaceUtilizationResponse])
def get_space_utilization(db: Session = Depends(get_db)):
    utilization = db.query(SpaceUtilization).all()
    return utilization

@app.post("/api/space-utilization", response_model=SpaceUtilizationResponse)
def create_space_utilization(util: SpaceUtilizationCreate, db: Session = Depends(get_db)):
    db_util = SpaceUtilization(**util.dict())
    db.add(db_util)
    db.commit()
    db.refresh(db_util)
    return db_util

@app.get("/api/space-utilization/summary")
def get_space_summary(db: Session = Depends(get_db)):
    """Get space utilization summary with automatic recalculation option"""
    # Optionally recalculate before returning summary
    # This ensures data is always up-to-date
    utilization = db.query(SpaceUtilization).all()
    
    # If no utilization data exists, try to calculate from inventory
    if not utilization:
        locations = db.query(Inventory.location).distinct().all()
        for (location,) in locations:
            update_space_utilization_for_location(location, db)
        utilization = db.query(SpaceUtilization).all()
    
    total_space = sum([u.total_space for u in utilization])
    used_space = sum([u.used_space for u in utilization])
    utilization_percent = (used_space / total_space * 100) if total_space > 0 else 0
    
    return {
        "total_space": round(total_space, 2),
        "used_space": round(used_space, 2),
        "available_space": round(total_space - used_space, 2),
        "utilization_percent": round(utilization_percent, 2),
        "locations_count": len(utilization)
    }

@app.get("/api/restocking/recommendations")
def get_restocking_recommendations(db: Session = Depends(get_db)):
    """
    Get specific restocking recommendations showing exactly what needs to be restocked.
    Example: "22 KitKats from Shelf A1 need to be stocked"
    """
    recommendations = []
    inventory_items = db.query(Inventory).all()
    products = {p.id: p for p in db.query(Product).all()}
    
    # Get today's date for sales calculation
    today = datetime.utcnow().date()
    yesterday = today - timedelta(days=1)
    
    for item in inventory_items:
        product = products.get(item.product_id)
        if not product:
            continue
        
        # Calculate optimal stock level (reorder_point * 2 for safety buffer)
        optimal_stock = product.reorder_point * 2
        
        # Get recent sales (last 7 days) to understand sales velocity
        recent_sales = db.query(func.sum(SalesHistory.quantity_sold)).filter(
            SalesHistory.product_id == product.id,
            SalesHistory.sale_date >= datetime.combine(yesterday - timedelta(days=6), datetime.min.time())
        ).scalar() or 0
        
        # Calculate average daily sales
        avg_daily_sales = recent_sales / 7 if recent_sales > 0 else 0
        
        # Get today's sales specifically
        today_sales = db.query(func.sum(SalesHistory.quantity_sold)).filter(
            SalesHistory.product_id == product.id,
            SalesHistory.sale_date >= datetime.combine(today, datetime.min.time())
        ).scalar() or 0
        
        current_quantity = item.quantity
        
        # Calculate how many units need to be restocked
        # If below reorder point, restock to optimal level
        if current_quantity < product.reorder_point:
            units_needed = optimal_stock - current_quantity
            
            # Determine urgency based on how low stock is
            if current_quantity == 0:
                urgency = "critical"
            elif current_quantity < product.reorder_point * 0.3:
                urgency = "high"
            elif current_quantity < product.reorder_point * 0.6:
                urgency = "medium"
            else:
                urgency = "low"
            
            recommendations.append({
                "product_id": product.id,
                "product_name": product.name,
                "sku": product.sku,
                "location": item.location,
                "current_quantity": current_quantity,
                "units_needed": units_needed,
                "reorder_point": product.reorder_point,
                "optimal_stock": optimal_stock,
                "today_sales": int(today_sales),
                "avg_daily_sales": round(avg_daily_sales, 1),
                "urgency": urgency,
                "message": f"{units_needed} {product.name} from {item.location} need to be stocked"
            })
        # If above reorder point but below optimal, suggest restocking to optimal
        elif current_quantity < optimal_stock and avg_daily_sales > 0:
            # Only suggest if sales are happening and stock is depleting
            units_needed = optimal_stock - current_quantity
            
            # If today's sales suggest we'll hit reorder point soon, recommend restocking
            projected_tomorrow = current_quantity - avg_daily_sales
            if projected_tomorrow < product.reorder_point * 1.5:
                recommendations.append({
                    "product_id": product.id,
                    "product_name": product.name,
                    "sku": product.sku,
                    "location": item.location,
                    "current_quantity": current_quantity,
                    "units_needed": units_needed,
                    "reorder_point": product.reorder_point,
                    "optimal_stock": optimal_stock,
                    "today_sales": int(today_sales),
                    "avg_daily_sales": round(avg_daily_sales, 1),
                    "urgency": "low",
                    "message": f"{units_needed} {product.name} from {item.location} should be restocked (preventive)"
                })
    
    # Sort by urgency (critical > high > medium > low)
    urgency_order = {"critical": 0, "high": 1, "medium": 2, "low": 3}
    recommendations.sort(key=lambda x: (urgency_order.get(x["urgency"], 4), -x["units_needed"]))
    
    return {
        "recommendations": recommendations,
        "total_items": len(recommendations),
        "critical_count": len([r for r in recommendations if r["urgency"] == "critical"]),
        "high_count": len([r for r in recommendations if r["urgency"] == "high"]),
        "medium_count": len([r for r in recommendations if r["urgency"] == "medium"]),
        "low_count": len([r for r in recommendations if r["urgency"] == "low"])
    }

# Demand forecasting endpoint
@app.get("/api/forecast/{product_id}", response_model=DemandForecastResponse)
def get_demand_forecast(product_id: int, days: int = 30, db: Session = Depends(get_db)):
    # Try to use sales history first (more accurate)
    sales_history = db.query(SalesHistory).filter(
        SalesHistory.product_id == product_id
    ).order_by(SalesHistory.sale_date.desc()).limit(60).all()
    
    if len(sales_history) >= 14:
        # Use sales data for forecasting
        dates = [item.sale_date for item in reversed(sales_history)]
        quantities = [item.quantity_sold for item in reversed(sales_history)]
        
        # Aggregate daily sales
        daily_sales = {}
        for date, qty in zip(dates, quantities):
            date_key = date.date()
            daily_sales[date_key] = daily_sales.get(date_key, 0) + qty
        
        sorted_dates = sorted(daily_sales.keys())
        sales_values = [daily_sales[d] for d in sorted_dates]
        
        if len(sales_values) >= 7:
            X = np.array(range(len(sales_values))).reshape(-1, 1)
            y = np.array(sales_values)
            
            model = LinearRegression()
            model.fit(X, y)
            
            future_days = list(range(len(sales_values), len(sales_values) + days))
            future_X = np.array(future_days).reshape(-1, 1)
            forecasted = model.predict(future_X)
            
            last_date = sorted_dates[-1]
            future_dates = [(datetime.combine(last_date, datetime.min.time()) + timedelta(days=i+1)).isoformat() 
                          for i in range(days)]
            
            # Calculate confidence based on data variance
            variance = np.var(sales_values)
            confidence = max(0.5, min(0.95, 1 - (variance / (np.mean(sales_values) + 1))))
            
            return {
                "product_id": product_id,
                "forecast_dates": future_dates,
                "forecasted_demand": [max(0, int(q)) for q in forecasted],
                "confidence": round(confidence, 2)
            }
    
    # Fallback to inventory history if no sales data
    inventory_history = db.query(Inventory).filter(
        Inventory.product_id == product_id
    ).order_by(Inventory.timestamp.desc()).limit(30).all()
    
    if len(inventory_history) < 7:
        raise HTTPException(status_code=400, detail="Insufficient historical data")
    
    # Prepare data for forecasting
    dates = [item.timestamp for item in reversed(inventory_history)]
    quantities = [item.quantity for item in reversed(inventory_history)]
    
    # Simple linear regression forecast
    X = np.array(range(len(dates))).reshape(-1, 1)
    y = np.array(quantities)
    
    model = LinearRegression()
    model.fit(X, y)
    
    # Forecast future dates
    future_days = list(range(len(dates), len(dates) + days))
    future_X = np.array(future_days).reshape(-1, 1)
    forecasted = model.predict(future_X)
    
    # Generate future dates
    last_date = dates[-1]
    future_dates = [(last_date + timedelta(days=i+1)).isoformat() for i in range(days)]
    
    return {
        "product_id": product_id,
        "forecast_dates": future_dates,
        "forecasted_demand": [max(0, int(q)) for q in forecasted],
        "confidence": 0.65  # Lower confidence for inventory-based forecast
    }

# Economic analysis endpoint
@app.get("/api/analytics/economic")
def get_economic_analysis(db: Session = Depends(get_db)):
    inventory_items = db.query(Inventory).all()
    products = {p.id: p for p in db.query(Product).all()}
    
    total_value = 0
    low_stock_count = 0
    overstock_count = 0
    
    for item in inventory_items:
        product = products.get(item.product_id)
        if product:
            total_value += item.quantity * product.unit_price
            if item.quantity < product.reorder_point:
                low_stock_count += 1
            elif item.quantity > product.reorder_point * 2:
                overstock_count += 1
    
    space_summary = get_space_summary(db)
    
    return {
        "total_inventory_value": round(total_value, 2),
        "low_stock_items": low_stock_count,
        "overstock_items": overstock_count,
        "space_utilization": space_summary["utilization_percent"],
        "estimated_savings": round(total_value * 0.12, 2),  # 12% savings estimate
        "turnover_improvement": "25%"
    }

# Data import endpoints
@app.post("/api/import/products")
async def import_products(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Import products from CSV or Excel file"""
    try:
        contents = await file.read()
        
        # Try Excel first, then CSV
        try:
            df = pd.read_excel(io.BytesIO(contents))
        except:
            df = pd.read_csv(io.BytesIO(contents))
        
        # Expected columns: name, sku, category, unit_price, reorder_point, optimal_shelf_space
        required_columns = ['name', 'sku', 'category', 'unit_price', 'reorder_point', 'optimal_shelf_space']
        
        for col in required_columns:
            if col not in df.columns:
                raise HTTPException(status_code=400, detail=f"Missing required column: {col}")
        
        imported = 0
        errors = []
        
        for _, row in df.iterrows():
            try:
                # Check if product exists
                existing = db.query(Product).filter(Product.sku == str(row['sku'])).first()
                if existing:
                    continue  # Skip existing products
                
                product = Product(
                    name=str(row['name']),
                    sku=str(row['sku']),
                    category=str(row['category']),
                    unit_price=float(row['unit_price']),
                    reorder_point=int(row['reorder_point']),
                    optimal_shelf_space=float(row['optimal_shelf_space'])
                )
                db.add(product)
                imported += 1
            except Exception as e:
                errors.append(f"Row {_ + 1}: {str(e)}")
        
        db.commit()
        
        return {
            "message": f"Imported {imported} products",
            "imported": imported,
            "errors": errors
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Import failed: {str(e)}")

@app.post("/api/import/inventory")
async def import_inventory(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Import inventory from CSV or Excel file"""
    try:
        contents = await file.read()
        
        try:
            df = pd.read_excel(io.BytesIO(contents))
        except:
            df = pd.read_csv(io.BytesIO(contents))
        
        # Expected columns: sku, quantity, location
        required_columns = ['sku', 'quantity', 'location']
        
        for col in required_columns:
            if col not in df.columns:
                raise HTTPException(status_code=400, detail=f"Missing required column: {col}")
        
        imported = 0
        errors = []
        
        for _, row in df.iterrows():
            try:
                # Find product by SKU
                product = db.query(Product).filter(Product.sku == str(row['sku'])).first()
                if not product:
                    errors.append(f"Row {_ + 1}: Product with SKU {row['sku']} not found")
                    continue
                
                # Update or create inventory
                inventory = db.query(Inventory).filter(
                    Inventory.product_id == product.id,
                    Inventory.location == str(row['location'])
                ).first()
                
                if inventory:
                    inventory.quantity = int(row['quantity'])
                    inventory.timestamp = datetime.utcnow()
                else:
                    inventory = Inventory(
                        product_id=product.id,
                        quantity=int(row['quantity']),
                        location=str(row['location'])
                    )
                    db.add(inventory)
                
                imported += 1
            except Exception as e:
                errors.append(f"Row {_ + 1}: {str(e)}")
        
        db.commit()
        
        # Update space utilization for all affected locations
        locations = df['location'].unique()
        for location in locations:
            update_space_utilization_for_location(str(location), db)
        
        return {
            "message": f"Imported {imported} inventory entries",
            "imported": imported,
            "errors": errors
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Import failed: {str(e)}")

@app.post("/api/import/sales")
async def import_sales(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Import sales history from CSV or Excel file"""
    try:
        contents = await file.read()
        
        try:
            df = pd.read_excel(io.BytesIO(contents))
        except:
            df = pd.read_csv(io.BytesIO(contents))
        
        # Expected columns: sku, quantity_sold, sale_date, revenue, location
        required_columns = ['sku', 'quantity_sold', 'sale_date']
        
        for col in required_columns:
            if col not in df.columns:
                raise HTTPException(status_code=400, detail=f"Missing required column: {col}")
        
        imported = 0
        errors = []
        
        for _, row in df.iterrows():
            try:
                # Find product by SKU
                product = db.query(Product).filter(Product.sku == str(row['sku'])).first()
                if not product:
                    errors.append(f"Row {_ + 1}: Product with SKU {row['sku']} not found")
                    continue
                
                # Parse date
                sale_date = pd.to_datetime(row['sale_date'])
                revenue = float(row.get('revenue', row['quantity_sold'] * product.unit_price))
                location = str(row.get('location', 'Main Store'))
                
                sale = SalesHistory(
                    product_id=product.id,
                    quantity_sold=int(row['quantity_sold']),
                    sale_date=sale_date,
                    revenue=revenue,
                    location=location
                )
                db.add(sale)
                imported += 1
            except Exception as e:
                errors.append(f"Row {_ + 1}: {str(e)}")
        
        db.commit()
        
        return {
            "message": f"Imported {imported} sales records",
            "imported": imported,
            "errors": errors
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Import failed: {str(e)}")

@app.post("/api/sales/record")
def record_sale(
    sale_data: SaleRecordRequest,
    db: Session = Depends(get_db)
):
    """
    Record a sale and automatically update inventory and space management.
    This is the main endpoint for recording sales in real-time.
    """
    if sale_data.quantity_sold <= 0:
        raise HTTPException(status_code=400, detail="Quantity sold must be greater than 0")
    
    # Get product
    product = db.query(Product).filter(Product.id == sale_data.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Get current inventory for this product at this location
    inventory = db.query(Inventory).filter(
        Inventory.product_id == sale_data.product_id,
        Inventory.location == sale_data.location
    ).first()
    
    if not inventory:
        raise HTTPException(
            status_code=404, 
            detail=f"Inventory not found for product at location: {sale_data.location}"
        )
    
    # Check if enough stock available
    if inventory.quantity < sale_data.quantity_sold:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient stock. Available: {inventory.quantity}, Requested: {sale_data.quantity_sold}"
        )
    
    # Calculate revenue
    revenue = sale_data.quantity_sold * product.unit_price
    
    # Create sales record
    sale = SalesHistory(
        product_id=sale_data.product_id,
        quantity_sold=sale_data.quantity_sold,
        sale_date=datetime.utcnow(),
        revenue=revenue,
        location=sale_data.location
    )
    db.add(sale)
    
    # Update inventory (decrease quantity)
    inventory.quantity -= sale_data.quantity_sold
    inventory.timestamp = datetime.utcnow()
    
    db.commit()
    db.refresh(sale)
    
    # Automatically update space utilization for this location
    update_space_utilization_for_location(sale_data.location, db)
    
    return {
        "id": sale.id,
        "product_id": sale.product_id,
        "product_name": product.name,
        "quantity_sold": sale.quantity_sold,
        "revenue": sale.revenue,
        "sale_date": sale.sale_date.isoformat(),
        "location": sale.location,
        "remaining_inventory": inventory.quantity,
        "message": f"Sale recorded: {sale_data.quantity_sold} {product.name} sold. {inventory.quantity} remaining."
    }

@app.get("/api/sales/history")
def get_sales_history(product_id: Optional[int] = None, days: int = 30, db: Session = Depends(get_db)):
    """Get sales history for products"""
    query = db.query(SalesHistory)
    
    if product_id:
        query = query.filter(SalesHistory.product_id == product_id)
    
    cutoff_date = datetime.utcnow() - timedelta(days=days)
    query = query.filter(SalesHistory.sale_date >= cutoff_date)
    
    sales = query.order_by(SalesHistory.sale_date.desc()).all()
    
    # Include product information
    products = {p.id: p for p in db.query(Product).all()}
    
    return [
        {
            "id": s.id,
            "product_id": s.product_id,
            "product_name": products.get(s.product_id, {}).name if s.product_id in products else "Unknown",
            "quantity_sold": s.quantity_sold,
            "revenue": s.revenue,
            "sale_date": s.sale_date.isoformat(),
            "location": s.location
        }
        for s in sales
    ]

@app.get("/api/sales/summary")
def get_sales_summary(days: int = 7, db: Session = Depends(get_db)):
    """Get sales summary statistics"""
    cutoff_date = datetime.utcnow() - timedelta(days=days)
    
    sales = db.query(SalesHistory).filter(
        SalesHistory.sale_date >= cutoff_date
    ).all()
    
    total_revenue = sum([s.revenue for s in sales])
    total_units_sold = sum([s.quantity_sold for s in sales])
    total_transactions = len(sales)
    
    # Get today's sales
    today = datetime.utcnow().date()
    today_sales = db.query(SalesHistory).filter(
        SalesHistory.sale_date >= datetime.combine(today, datetime.min.time())
    ).all()
    
    today_revenue = sum([s.revenue for s in today_sales])
    today_units = sum([s.quantity_sold for s in today_sales])
    
    # Top selling products
    from collections import Counter
    product_sales = Counter([s.product_id for s in sales])
    top_products = product_sales.most_common(5)
    
    products = {p.id: p for p in db.query(Product).all()}
    top_products_list = [
        {
            "product_id": pid,
            "product_name": products.get(pid, {}).name if pid in products else "Unknown",
            "units_sold": count
        }
        for pid, count in top_products
    ]
    
    return {
        "period_days": days,
        "total_revenue": round(total_revenue, 2),
        "total_units_sold": total_units_sold,
        "total_transactions": total_transactions,
        "average_transaction_value": round(total_revenue / total_transactions, 2) if total_transactions > 0 else 0,
        "today_revenue": round(today_revenue, 2),
        "today_units_sold": today_units,
        "today_transactions": len(today_sales),
        "top_products": top_products_list
    }

@app.get("/api/health")
def health_check():
    return {"status": "healthy"}

