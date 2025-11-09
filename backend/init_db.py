from database import SessionLocal, engine, Base
from models import User, Product, Inventory, SpaceUtilization
from datetime import datetime

# Create all tables
Base.metadata.create_all(bind=engine)

db = SessionLocal()

try:
    # Create default admin user
    admin_user = db.query(User).filter(User.username == "admin").first()
    if not admin_user:
        admin_user = User(
            username="admin",
            password="admin123",
            role="admin"
        )
        db.add(admin_user)
        print("✓ Created admin user (username: admin, password: admin123)")

    # Create sample products
    sample_products = [
        {
            "name": "Organic Milk - Gallon",
            "sku": "HEB-MILK-001",
            "category": "Dairy",
            "unit_price": 4.99,
            "reorder_point": 50,
            "optimal_shelf_space": 12.5
        },
        {
            "name": "Whole Wheat Bread",
            "sku": "HEB-BREAD-002",
            "category": "Bakery",
            "unit_price": 2.99,
            "reorder_point": 75,
            "optimal_shelf_space": 8.0
        },
        {
            "name": "Fresh Eggs - Dozen",
            "sku": "HEB-EGGS-003",
            "category": "Dairy",
            "unit_price": 3.49,
            "reorder_point": 100,
            "optimal_shelf_space": 10.0
        },
        {
            "name": "Bananas - Organic",
            "sku": "HEB-BANANA-004",
            "category": "Produce",
            "unit_price": 1.99,
            "reorder_point": 200,
            "optimal_shelf_space": 15.0
        },
        {
            "name": "Chicken Breast - 1lb",
            "sku": "HEB-CHICKEN-005",
            "category": "Meat",
            "unit_price": 5.99,
            "reorder_point": 60,
            "optimal_shelf_space": 12.0
        },
        {
            "name": "Tomatoes - Organic",
            "sku": "HEB-TOMATO-006",
            "category": "Produce",
            "unit_price": 3.99,
            "reorder_point": 80,
            "optimal_shelf_space": 9.0
        },
        {
            "name": "Greek Yogurt - 32oz",
            "sku": "HEB-YOGURT-007",
            "category": "Dairy",
            "unit_price": 4.49,
            "reorder_point": 90,
            "optimal_shelf_space": 11.0
        },
        {
            "name": "Orange Juice - 64oz",
            "sku": "HEB-OJ-008",
            "category": "Beverages",
            "unit_price": 3.99,
            "reorder_point": 70,
            "optimal_shelf_space": 10.5
        }
    ]

    for product_data in sample_products:
        existing = db.query(Product).filter(Product.sku == product_data["sku"]).first()
        if not existing:
            product = Product(**product_data)
            db.add(product)
    print(f"✓ Created {len(sample_products)} sample products")

    db.commit()

    # Get products for inventory creation
    products = db.query(Product).all()

    # Create sample inventory
    if products:
        sample_inventory = [
            {"product_id": products[0].id, "quantity": 45, "location": "Shelf A1"},
            {"product_id": products[1].id, "quantity": 120, "location": "Shelf B2"},
            {"product_id": products[2].id, "quantity": 85, "location": "Shelf A3"},
            {"product_id": products[3].id, "quantity": 250, "location": "Produce Section"},
            {"product_id": products[4].id, "quantity": 35, "location": "Meat Counter"},
            {"product_id": products[5].id, "quantity": 95, "location": "Produce Section"},
            {"product_id": products[6].id, "quantity": 110, "location": "Shelf C1"},
            {"product_id": products[7].id, "quantity": 65, "location": "Shelf D2"},
        ]

        for inv_data in sample_inventory:
            existing = db.query(Inventory).filter(
                Inventory.product_id == inv_data["product_id"]
            ).first()
            if not existing:
                inventory = Inventory(**inv_data)
                db.add(inventory)
        print(f"✓ Created {len(sample_inventory)} inventory entries")

    # Create sample space utilization
    sample_spaces = [
        {"location": "Shelf A1-A5", "total_space": 100.0, "used_space": 75.5},
        {"location": "Shelf B1-B5", "total_space": 100.0, "used_space": 82.3},
        {"location": "Shelf C1-C5", "total_space": 100.0, "used_space": 68.2},
        {"location": "Shelf D1-D5", "total_space": 100.0, "used_space": 91.0},
        {"location": "Backroom Zone 1", "total_space": 500.0, "used_space": 320.5},
        {"location": "Backroom Zone 2", "total_space": 500.0, "used_space": 285.8},
        {"location": "Produce Section", "total_space": 200.0, "used_space": 165.0},
        {"location": "Meat Counter", "total_space": 150.0, "used_space": 95.5},
    ]

    for space_data in sample_spaces:
        existing = db.query(SpaceUtilization).filter(
            SpaceUtilization.location == space_data["location"]
        ).first()
        if not existing:
            space = SpaceUtilization(**space_data)
            db.add(space)
    print(f"✓ Created {len(sample_spaces)} space utilization entries")

    db.commit()
    print("\n✅ Database initialized successfully!")
    print("\nYou can now start the backend server with: uvicorn main:app --reload")

except Exception as e:
    print(f"❌ Error initializing database: {e}")
    db.rollback()
finally:
    db.close()


