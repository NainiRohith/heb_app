from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    password = Column(String)
    role = Column(String, default="staff")
    created_at = Column(DateTime, default=datetime.utcnow)

class Product(Base):
    __tablename__ = "products"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    sku = Column(String, unique=True, index=True)
    category = Column(String)
    unit_price = Column(Float)
    reorder_point = Column(Integer)
    optimal_shelf_space = Column(Float)  # in square feet
    created_at = Column(DateTime, default=datetime.utcnow)

class Inventory(Base):
    __tablename__ = "inventory"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"))
    quantity = Column(Integer)
    location = Column(String)  # shelf, backroom, etc.
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    product = relationship("Product")

class SpaceUtilization(Base):
    __tablename__ = "space_utilization"
    
    id = Column(Integer, primary_key=True, index=True)
    location = Column(String)  # shelf_A1, backroom_zone1, etc.
    total_space = Column(Float)  # in square feet
    used_space = Column(Float)  # in square feet
    timestamp = Column(DateTime, default=datetime.utcnow)

class DemandForecast(Base):
    __tablename__ = "demand_forecasts"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"))
    forecast_date = Column(DateTime)
    predicted_demand = Column(Integer)
    confidence = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    product = relationship("Product")

class SalesHistory(Base):
    __tablename__ = "sales_history"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"))
    quantity_sold = Column(Integer)
    sale_date = Column(DateTime, default=datetime.utcnow, index=True)
    revenue = Column(Float)
    location = Column(String)  # Which location/store
    
    product = relationship("Product")


