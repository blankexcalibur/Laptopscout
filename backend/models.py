from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum

class LaptopSpecs(BaseModel):
    cpu: str
    gpu: str
    ram: str
    storage: str
    display: str
    panel_type: str
    refresh_rate: int
    color_accuracy: str
    response_time: str
    ports: List[str]
    battery: str
    weight: float
    dimensions: str

class PriceInfo(BaseModel):
    current: float
    original: float
    currency: str = "INR"
    last_updated: datetime
    sources: List[Dict[str, Any]]  # Amazon, Flipkart, etc.

class Review(BaseModel):
    source: str
    rating: float
    text: str
    author: str
    date: datetime
    helpful_votes: int = 0

class Laptop(BaseModel):
    id: str
    name: str
    brand: str
    model: str
    specs: LaptopSpecs
    price_info: PriceInfo
    images: List[str]
    reviews: List[Review] = []
    rating: float = 0.0
    review_count: int = 0
    tags: List[str] = []
    created_at: datetime
    updated_at: datetime

class SearchFilters(BaseModel):
    min_price: Optional[float] = None
    max_price: Optional[float] = None
    brands: List[str] = []
    cpu_models: List[str] = []
    gpu_models: List[str] = []
    min_ram: Optional[int] = None
    storage_types: List[str] = []
    panel_types: List[str] = []
    min_refresh_rate: Optional[int] = None
    min_rating: Optional[float] = None

class AdvancedSearchRequest(BaseModel):
    query: str
    filters: SearchFilters
    sort_by: str = "relevance"
    sort_order: str = "desc"
    page: int = 1
    limit: int = 20

class UserRole(str, Enum):
    USER = "user"
    ADMIN = "admin"
    MODERATOR = "moderator"

class UserPreferences(BaseModel):
    currency: str = "INR"
    price_alerts: bool = True
    email_notifications: bool = True
    theme: str = "light"
    language: str = "en"

class User(BaseModel):
    id: str
    email: str
    username: str
    full_name: str
    role: UserRole = UserRole.USER
    preferences: UserPreferences = UserPreferences()
    is_verified: bool = False
    is_active: bool = True
    created_at: datetime
    updated_at: datetime
    last_login: Optional[datetime] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UserRegister(BaseModel):
    email: str
    username: str
    full_name: str
    password: str
    confirm_password: str

class PasswordReset(BaseModel):
    email: str

class PasswordChange(BaseModel):
    current_password: str
    new_password: str
    confirm_password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    refresh_token: str

class RefreshToken(BaseModel):
    refresh_token: str

class AdminAction(str, Enum):
    CREATE = "create"
    UPDATE = "update"
    DELETE = "delete"
    APPROVE = "approve"
    REJECT = "reject"

class ContentStatus(str, Enum):
    DRAFT = "draft"
    PUBLISHED = "published"
    ARCHIVED = "archived"
    PENDING_REVIEW = "pending_review"

class AdminLog(BaseModel):
    id: str
    admin_id: str
    action: AdminAction
    resource_type: str  # laptop, review, user, etc.
    resource_id: str
    changes: Dict[str, Any]
    timestamp: datetime
    ip_address: Optional[str] = None

class BulkImportRequest(BaseModel):
    laptops: List[Dict[str, Any]]
    update_existing: bool = False
    notify_on_completion: bool = True

class ContentModeration(BaseModel):
    id: str
    content_type: str  # review, laptop, user
    content_id: str
    reported_by: str
    reason: str
    status: str  # pending, reviewed, resolved
    moderator_id: Optional[str] = None
    action_taken: Optional[str] = None
    created_at: datetime
    resolved_at: Optional[datetime] = None
