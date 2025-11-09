"""
Generate realistic inventory and sales data with seasonal patterns, trends, and variability
"""
from database import SessionLocal, engine, Base
from models import Product, Inventory, SalesHistory, SpaceUtilization
from datetime import datetime, timedelta
import random
import numpy as np
from sqlalchemy import func

# Create all tables
Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:
    # Get all products
    products = db.query(Product).all()
    
    if not products:
        print("No products found. Please run init_db.py first to create products.")
        exit(1)
    
    print(f"Generating realistic data for {len(products)} products...")
    
    # Generate historical sales data (last 90 days)
    print("\n📊 Generating sales history (90 days)...")
    sales_count = 0
    
    for product in products:
        # Base daily sales rate varies by category
        category_multipliers = {
            "Dairy": 15,
            "Bakery": 20,
            "Produce": 25,
            "Meat": 8,
            "Beverages": 12
        }
        base_rate = category_multipliers.get(product.category, 10)
        
        # Generate sales for last 90 days
        for day_offset in range(90, 0, -1):
            sale_date = datetime.utcnow() - timedelta(days=day_offset)
            
            # Day of week effect (weekends higher)
            day_of_week = sale_date.weekday()
            day_multiplier = 1.2 if day_of_week >= 5 else 1.0
            
            # Seasonal variation (simulate some products)
            seasonal_factor = 1.0
            if "Milk" in product.name or "Eggs" in product.name:
                # Slight increase in winter
                month = sale_date.month
                seasonal_factor = 1.1 if month in [11, 12, 1, 2] else 1.0
            
            # Random variation
            random_factor = random.uniform(0.7, 1.3)
            
            # Calculate daily sales
            daily_sales = int(base_rate * day_multiplier * seasonal_factor * random_factor)
            
            # Some days have no sales (store closed, etc.)
            if random.random() < 0.05:  # 5% chance
                daily_sales = 0
            
            if daily_sales > 0:
                # Create multiple transactions per day (more realistic)
                num_transactions = random.randint(1, 5)
                sales_per_transaction = daily_sales // num_transactions
                remainder = daily_sales % num_transactions
                
                for i in range(num_transactions):
                    qty = sales_per_transaction + (1 if i < remainder else 0)
                    if qty > 0:
                        revenue = qty * product.unit_price
                        sale = SalesHistory(
                            product_id=product.id,
                            quantity_sold=qty,
                            sale_date=sale_date + timedelta(hours=random.randint(8, 20)),
                            revenue=revenue,
                            location="Main Store"
                        )
                        db.add(sale)
                        sales_count += 1
    
    db.commit()
    print(f"✅ Created {sales_count} sales records")
    
    # Update inventory based on sales patterns
    print("\n📦 Updating inventory based on sales patterns...")
    
    for product in products:
        # Get recent sales average
        recent_sales = db.query(func.sum(SalesHistory.quantity_sold)).filter(
            SalesHistory.product_id == product.id,
            SalesHistory.sale_date >= datetime.utcnow() - timedelta(days=7)
        ).scalar() or 0
        
        # Calculate appropriate inventory level (2 weeks of sales + buffer)
        target_inventory = int((recent_sales / 7) * 14 * 1.2)  # 2 weeks + 20% buffer
        
        # Add some variation
        actual_inventory = target_inventory + random.randint(-target_inventory//4, target_inventory//4)
        actual_inventory = max(product.reorder_point, actual_inventory)
        
        # Determine location based on category
        location_map = {
            "Dairy": "Shelf A1",
            "Bakery": "Shelf B2",
            "Produce": "Produce Section",
            "Meat": "Meat Counter",
            "Beverages": "Shelf D2"
        }
        location = location_map.get(product.category, "Shelf C1")
        
        # Update or create inventory
        inventory = db.query(Inventory).filter(
            Inventory.product_id == product.id,
            Inventory.location == location
        ).first()
        
        if inventory:
            inventory.quantity = actual_inventory
            inventory.timestamp = datetime.utcnow()
        else:
            inventory = Inventory(
                product_id=product.id,
                quantity=actual_inventory,
                location=location
            )
            db.add(inventory)
    
    db.commit()
    print("✅ Updated inventory levels")
    
    # Recalculate space utilization
    print("\n📐 Recalculating space utilization...")
    
    # Get all unique locations
    locations = db.query(Inventory.location).distinct().all()
    
    def calculate_product_space(product, quantity):
        """Calculate space usage for a product"""
        if product.optimal_shelf_space <= 0 or quantity <= 0:
            return 0.0
        baseline_quantity = max(product.reorder_point, 50)
        space_per_unit = product.optimal_shelf_space / baseline_quantity
        return round(space_per_unit * quantity * 1.1, 2)
    
    for (location,) in locations:
        inventory_items = db.query(Inventory).filter(Inventory.location == location).all()
        
        total_used_space = 0.0
        for item in inventory_items:
            product = db.query(Product).filter(Product.id == item.product_id).first()
            if product:
                total_used_space += calculate_product_space(product, item.quantity)
        
        total_used_space = round(total_used_space, 2)
        
        space_util = db.query(SpaceUtilization).filter(SpaceUtilization.location == location).first()
        
        if space_util:
            space_util.used_space = total_used_space
            space_util.timestamp = datetime.utcnow()
            if total_used_space > space_util.total_space:
                space_util.total_space = round(total_used_space * 1.2, 2)
        else:
            space_util = SpaceUtilization(
                location=location,
                total_space=round(total_used_space * 1.5, 2) if total_used_space > 0 else 100.0,
                used_space=total_used_space,
                timestamp=datetime.utcnow()
            )
            db.add(space_util)
    
    db.commit()
    print("✅ Updated space utilization")
    
    print("\n✨ Realistic data generation complete!")
    print("\nSummary:")
    print(f"  - Products: {len(products)}")
    print(f"  - Sales records: {sales_count}")
    print(f"  - Inventory entries: {len(locations)}")
    print("\nYou can now use the forecasting features with real historical data!")
    
except Exception as e:
    print(f"❌ Error generating data: {e}")
    import traceback
    traceback.print_exc()
    db.rollback()
finally:
    db.close()

