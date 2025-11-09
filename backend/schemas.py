from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class UserCreate(BaseModel):
    username: str
    password: str
    role: str = "staff"

class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    created_at: datetime
    
    class Config:
        from_attributes = True
        orm_mode = True

class LoginRequest(BaseModel):
    username: str
    password: str

class ProductCreate(BaseModel):
    name: str
    sku: str
    category: str
    unit_price: float
    reorder_point: int
    optimal_shelf_space: float

class ProductResponse(BaseModel):
    id: int
    name: str
    sku: str
    category: str
    unit_price: float
    reorder_point: int
    optimal_shelf_space: float
    created_at: datetime
    
    class Config:
        from_attributes = True
        orm_mode = True

class InventoryCreate(BaseModel):
    product_id: int
    quantity: int
    location: str

class InventoryResponse(BaseModel):
    id: int
    product_id: int
    quantity: int
    location: str
    timestamp: datetime
    
    class Config:
        from_attributes = True
        orm_mode = True

class SpaceUtilizationCreate(BaseModel):
    location: str
    total_space: float
    used_space: float

class SpaceUtilizationResponse(BaseModel):
    id: int
    location: str
    total_space: float
    used_space: float
    timestamp: datetime
    
    class Config:
        from_attributes = True
        orm_mode = True

class DemandForecastResponse(BaseModel):
    product_id: int
    forecast_dates: List[str]
    forecasted_demand: List[int]
    confidence: float

class SaleRecordRequest(BaseModel):
    product_id: int
    quantity_sold: int
    location: str

