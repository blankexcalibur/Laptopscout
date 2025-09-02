from fastapi import FastAPI, APIRouter, HTTPException, Query, Depends
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from emergentintegrations.llm.chat import LlmChat, UserMessage
import json
import re
import asyncio
import aiohttp
from bs4 import BeautifulSoup
from emergentintegrations.llm import LLM
from auth import AuthHandler, send_verification_email, send_password_reset_email
from models import UserLogin, UserRegister, PasswordReset, PasswordChange, Token, RefreshToken
from bson import ObjectId
from admin import router as admin_router
from fastapi.openapi.utils import get_openapi

# Load environment variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI(title="LaptopScout API", version="2.0.0")

# Create API router with prefix
api_router = APIRouter(prefix="/api")

# Initialize LLM Chat
llm_chat = LlmChat(
    api_key=os.environ.get('EMERGENT_LLM_KEY'),
    session_id="laptop-search",
    system_message="You are a laptop recommendation assistant. Parse user search queries to extract specifications and requirements. Return structured JSON with extracted filters and requirements."
).with_model("openai", "gpt-4o-mini")

# Initialize auth handler
auth_handler = AuthHandler(db)

# Enhanced search with filters
@api_router.post("/search/advanced")
async def advanced_search(
    query: str = Query(..., description="Search query"),
    min_price: Optional[float] = Query(None, description="Minimum price"),
    max_price: Optional[float] = Query(None, description="Maximum price"),
    brands: Optional[str] = Query(None, description="Comma-separated brands"),
    cpu_models: Optional[str] = Query(None, description="Comma-separated CPU models"),
    gpu_models: Optional[str] = Query(None, description="Comma-separated GPU models"),
    min_ram: Optional[int] = Query(None, description="Minimum RAM in GB"),
    storage_types: Optional[str] = Query(None, description="Comma-separated storage types"),
    panel_types: Optional[str] = Query(None, description="Comma-separated panel types"),
    min_refresh_rate: Optional[int] = Query(None, description="Minimum refresh rate"),
    min_rating: Optional[float] = Query(None, description="Minimum rating"),
    sort_by: str = Query("relevance", description="Sort field"),
    sort_order: str = Query("desc", description="Sort order"),
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(20, ge=1, le=100, description="Items per page")
):
    try:
        # Build filter pipeline
        pipeline = []
        
        # Text search
        if query.strip():
            pipeline.append({
                "$search": {
                    "index": "default",
                    "text": {
                        "query": query,
                        "path": ["name", "brand", "model"],
                        "fuzzy": {"maxEdits": 2}
                    }
                }
            })
        
        # Price filters
        price_filter = {}
        if min_price is not None:
            price_filter["$gte"] = min_price
        if max_price is not None:
            price_filter["$lte"] = max_price
        
        if price_filter:
            pipeline.append({"$match": {"price_info.current": price_filter}})
        
        # Brand filter
        if brands:
            brand_list = [b.strip() for b in brands.split(",")]
            pipeline.append({"$match": {"brand": {"$in": brand_list}}})
        
        # CPU filter
        if cpu_models:
            cpu_list = [c.strip() for c in cpu_models.split(",")]
            pipeline.append({"$match": {"specs.cpu": {"$in": cpu_list}}})
        
        # GPU filter
        if gpu_models:
            gpu_list = [g.strip() for g in gpu_models.split(",")]
            pipeline.append({"$match": {"specs.gpu": {"$in": gpu_list}}})
        
        # RAM filter
        if min_ram:
            pipeline.append({
                "$match": {
                    "specs.ram": {
                        "$regex": f"{min_ram}GB|{min_ram} GB"
                    }
                }
            })
        
        # Storage filter
        if storage_types:
            storage_list = [s.strip() for s in storage_types.split(",")]
            pipeline.append({"$match": {"specs.storage": {"$in": storage_list}}})
        
        # Panel type filter
        if panel_types:
            panel_list = [p.strip() for p in panel_types.split(",")]
            pipeline.append({"$match": {"specs.panel_type": {"$in": panel_list}}})
        
        # Refresh rate filter
        if min_refresh_rate:
            pipeline.append({"$match": {"specs.refresh_rate": {"$gte": min_refresh_rate}}})
        
        # Rating filter
        if min_rating:
            pipeline.append({"$match": {"rating": {"$gte": min_rating}}})
        
        # Add facet for pagination
        pipeline.append({
            "$facet": {
                "data": [
                    {"$sort": {sort_by: 1 if sort_order == "asc" else -1}},
                    {"$skip": (page - 1) * limit},
                    {"$limit": limit}
                ],
                "total": [{"$count": "count"}]
            }
        })
        
        # Execute search
        result = await db.laptops.aggregate(pipeline).to_list(None)
        
        if not result:
            return {"laptops": [], "total": 0, "page": page, "pages": 0}
        
        laptops = result[0]["data"]
        total = result[0]["total"][0]["count"] if result[0]["total"] else 0
        pages = (total + limit - 1) // limit
        
        return {
            "laptops": laptops,
            "total": total,
            "page": page,
            "pages": pages,
            "filters_applied": {
                "min_price": min_price,
                "max_price": max_price,
                "brands": brands.split(",") if brands else None,
                "cpu_models": cpu_models.split(",") if cpu_models else None,
                "gpu_models": gpu_models.split(",") if gpu_models else None,
                "min_ram": min_ram,
                "storage_types": storage_types.split(",") if storage_types else None,
                "panel_types": panel_types.split(",") if panel_types else None,
                "min_refresh_rate": min_refresh_rate,
                "min_rating": min_rating
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")

# Get filter options for advanced search
@api_router.get("/filters/options")
async def get_filter_options():
    try:
        # Get unique values for each filter
        brands = await db.laptops.distinct("brand")
        cpu_models = await db.laptops.distinct("specs.cpu")
        gpu_models = await db.laptops.distinct("specs.gpu")
        storage_types = await db.laptops.distinct("specs.storage")
        panel_types = await db.laptops.distinct("specs.panel_type")
        
        # Get price range
        price_stats = await db.laptops.aggregate([
            {"$group": {
                "_id": None,
                "min_price": {"$min": "$price_info.current"},
                "max_price": {"$max": "$price_info.current"}
            }}
        ]).to_list(1)
        
        price_range = price_stats[0] if price_stats else {"min_price": 0, "max_price": 0}
        
        return {
            "brands": sorted(brands),
            "cpu_models": sorted(cpu_models),
            "gpu_models": sorted(gpu_models),
            "storage_types": sorted(storage_types),
            "panel_types": sorted(panel_types),
            "price_range": price_range,
            "ram_options": ["4GB", "8GB", "16GB", "32GB", "64GB"],
            "refresh_rate_options": [60, 90, 120, 144, 165, 240, 300]
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get filter options: {str(e)}")

# Add review
@api_router.post("/laptops/{laptop_id}/reviews")
async def add_review(laptop_id: str, review: dict):
    try:
        review["laptop_id"] = laptop_id
        review["date"] = datetime.utcnow()
        
        # Insert review
        result = await db.reviews.insert_one(review)
        
        # Update laptop rating
        await update_laptop_rating(laptop_id)
        
        return {"message": "Review added successfully", "review_id": str(result.inserted_id)}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to add review: {str(e)}")

# Update laptop rating
async def update_laptop_rating(laptop_id: str):
    try:
        # Calculate average rating
        pipeline = [
            {"$match": {"laptop_id": laptop_id}},
            {"$group": {
                "_id": None,
                "avg_rating": {"$avg": "$rating"},
                "count": {"$count": {}}
            }}
        ]
        
        result = await db.reviews.aggregate(pipeline).to_list(1)
        
        if result:
            avg_rating = round(result[0]["avg_rating"], 1)
            count = result[0]["count"]
            
            # Update laptop
            await db.laptops.update_one(
                {"_id": laptop_id},
                {"$set": {"rating": avg_rating, "review_count": count}}
            )
            
    except Exception as e:
        print(f"Failed to update laptop rating: {str(e)}")

# Price alert endpoints
@api_router.post("/price-alerts")
async def create_price_alert(alert: dict):
    try:
        alert["created_at"] = datetime.utcnow()
        alert["is_active"] = True
        
        result = await db.price_alerts.insert_one(alert)
        return {"message": "Price alert created", "alert_id": str(result.inserted_id)}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create price alert: {str(e)}")

@api_router.get("/price-alerts/{user_id}")
async def get_user_price_alerts(user_id: str):
    try:
        alerts = await db.price_alerts.find({"user_id": user_id, "is_active": True}).to_list(None)
        return alerts
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get price alerts: {str(e)}")

# Enhanced wishlist with categories
@api_router.post("/wishlist")
async def add_to_wishlist(wishlist_item: dict):
    try:
        wishlist_item["created_at"] = datetime.utcnow()
        
        # Check if already exists
        existing = await db.wishlist.find_one({
            "user_id": wishlist_item["user_id"],
            "laptop_id": wishlist_item["laptop_id"]
        })
        
        if existing:
            # Update existing
            await db.wishlist.update_one(
                {"_id": existing["_id"]},
                {"$set": {"updated_at": datetime.utcnow()}}
            )
            return {"message": "Already in wishlist"}
        
        # Add new
        result = await db.wishlist.insert_one(wishlist_item)
        return {"message": "Added to wishlist", "wishlist_id": str(result.inserted_id)}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to add to wishlist: {str(e)}")

@api_router.get("/wishlist/{user_id}")
async def get_user_wishlist(user_id: str, category: Optional[str] = None):
    try:
        match_query = {"user_id": user_id}
        if category:
            match_query["category"] = category
        
        wishlist_items = await db.wishlist.find(match_query).sort("created_at", -1).to_list(None)
        
        # Get laptop details for each wishlist item
        laptop_ids = [item["laptop_id"] for item in wishlist_items]
        laptops = await db.laptops.find({"_id": {"$in": laptop_ids}}).to_list(None)
        
        # Merge data
        for item in wishlist_items:
            laptop = next((l for l in laptops if l["_id"] == item["laptop_id"]), None)
            if laptop:
                item["laptop"] = laptop
        
        return wishlist_items
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get wishlist: {str(e)}")

@api_router.delete("/wishlist/{laptop_id}")
async def remove_from_wishlist(laptop_id: str, user_id: str = "default_user"):
    try:
        result = await db.wishlist.delete_one({"laptop_id": laptop_id, "user_id": user_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Wishlist item not found")
        return {"message": "Removed from wishlist"}
    except Exception as e:
        logger.error(f"Remove from wishlist error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

# Enhanced compare endpoint
@api_router.post("/compare")
async def compare_laptops(laptop_ids: List[str]):
    try:
        if len(laptop_ids) > 5:
            raise HTTPException(status_code=400, detail="Cannot compare more than 5 laptops")
        
        laptops = await db.laptops.find({"_id": {"$in": laptop_ids}}).to_list(None)
        
        if len(laptops) != len(laptop_ids):
            raise HTTPException(status_code=404, detail="Some laptops not found")
        
        # Sort by performance score for comparison
        laptops.sort(key=lambda x: x.get("performance_score", 0), reverse=True)
        
        return {
            "laptops": laptops,
            "comparison_metrics": {
                "price_range": {
                    "min": min(l["price_info"]["current"] for l in laptops),
                    "max": max(l["price_info"]["current"] for l in laptops),
                    "avg": sum(l["price_info"]["current"] for l in laptops) / len(laptops)
                },
                "performance_range": {
                    "min": min(l.get("performance_score", 0) for l in laptops),
                    "max": max(l.get("performance_score", 0) for l in laptops),
                    "avg": sum(l.get("performance_score", 0) for l in laptops) / len(laptops)
                }
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to compare laptops: {str(e)}")

# Analytics endpoints
@api_router.get("/analytics/popular-searches")
async def get_popular_searches(limit: int = 10):
    try:
        pipeline = [
            {"$group": {"_id": "$query", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": limit}
        ]
        
        result = await db.search_logs.aggregate(pipeline).to_list(None)
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get popular searches: {str(e)}")

@api_router.get("/analytics/trending-laptops")
async def get_trending_laptops(limit: int = 10):
    try:
        # Get laptops with most views in last 7 days
        week_ago = datetime.utcnow() - timedelta(days=7)
        
        pipeline = [
            {"$match": {"date": {"$gte": week_ago}}},
            {"$group": {"_id": "$laptop_id", "views": {"$sum": 1}}},
            {"$sort": {"views": -1}},
            {"$limit": limit}
        ]
        
        result = await db.view_logs.aggregate(pipeline).to_list(None)
        
        # Get laptop details
        laptop_ids = [r["_id"] for r in result]
        laptops = await db.laptops.find({"_id": {"$in": laptop_ids}}).to_list(None)
        
        # Merge data
        for r in result:
            laptop = next((l for l in laptops if l["_id"] == r["_id"]), None)
            if laptop:
                r["laptop"] = laptop
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get trending laptops: {str(e)}")

# Laptop Models
class DisplaySpecs(BaseModel):
    size: float
    resolution: str
    panel_type: str = "IPS"  # IPS, OLED, TN
    refresh_rate: int = 60
    color_accuracy: Optional[str] = None  # % NTSC or % sRGB
    response_time: Optional[str] = None

class PerformanceSpecs(BaseModel):
    cpu: str
    cpu_brand: str  # Intel, AMD, Apple
    gpu: str
    gpu_brand: str  # NVIDIA, AMD, Intel, Apple
    ram_size: int
    ram_type: str = "DDR4"
    storage_size: int
    storage_type: str = "SSD"

class Laptop(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    brand: str
    model: str
    image_url: str
    images: List[str] = []
    price_range: Dict[str, int]  # min, max, current
    performance: PerformanceSpecs
    display: DisplaySpecs
    battery_life: Optional[str] = None
    ports: List[str] = []
    weight: Optional[float] = None
    category: str = "General"  # Gaming, Business, Ultrabook, etc
    rating: float = 4.0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SearchQuery(BaseModel):
    query: str
    budget_min: Optional[int] = None
    budget_max: Optional[int] = None
    category: Optional[str] = None

class AdvancedSearchFilters(BaseModel):
    cpu_brand: Optional[List[str]] = None
    cpu_models: Optional[List[str]] = None
    gpu_brand: Optional[List[str]] = None
    gpu_models: Optional[List[str]] = None
    ram_size: Optional[List[int]] = None
    ram_type: Optional[List[str]] = None
    storage_size: Optional[List[int]] = None
    storage_type: Optional[List[str]] = None
    display_size: Optional[List[float]] = None
    display_panel: Optional[List[str]] = None
    refresh_rate: Optional[List[int]] = None
    budget_min: Optional[int] = None
    budget_max: Optional[int] = None
    category: Optional[List[str]] = None

class PriceAlert(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    laptop_id: str
    user_email: str
    target_price: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class WishlistItem(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    laptop_id: str
    user_id: str
    added_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Sample laptop data
SAMPLE_LAPTOPS = [
    {
        "name": "Dell XPS 13 Plus",
        "brand": "Dell",
        "model": "XPS 13 Plus 9320",
        "image_url": "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2012&q=80",
        "images": [
            "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2012&q=80",
            "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2071&q=80"
        ],
        "price_range": {"min": 65000, "max": 85000, "current": 75000},
        "performance": {
            "cpu": "Intel Core i7-1360P",
            "cpu_brand": "Intel",
            "gpu": "Intel Iris Xe Graphics",
            "gpu_brand": "Intel",
            "ram_size": 16,
            "ram_type": "LPDDR5",
            "storage_size": 512,
            "storage_type": "NVMe SSD"
        },
        "display": {
            "size": 13.4,
            "resolution": "1920x1200",
            "panel_type": "IPS",
            "refresh_rate": 60,
            "color_accuracy": "100% sRGB",
            "response_time": "5ms"
        },
        "battery_life": "8-10 hours",
        "ports": ["2x USB-C Thunderbolt 4", "3.5mm Audio Jack"],
        "weight": 1.26,
        "category": "Ultrabook",
        "rating": 4.5
    },
    {
        "name": "ASUS ROG Strix G15",
        "brand": "ASUS",
        "model": "G513RM-HQ261W",
        "image_url": "https://images.unsplash.com/photo-1603302576837-37561b2e2302?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2068&q=80",
        "images": [
            "https://images.unsplash.com/photo-1603302576837-37561b2e2302?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2068&q=80",
            "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1887&q=80"
        ],
        "price_range": {"min": 70000, "max": 90000, "current": 80000},
        "performance": {
            "cpu": "AMD Ryzen 7 6800H",
            "cpu_brand": "AMD",
            "gpu": "NVIDIA GeForce RTX 3060",
            "gpu_brand": "NVIDIA",
            "ram_size": 16,
            "ram_type": "DDR5",
            "storage_size": 1000,
            "storage_type": "NVMe SSD"
        },
        "display": {
            "size": 15.6,
            "resolution": "1920x1080",
            "panel_type": "IPS",
            "refresh_rate": 144,
            "color_accuracy": "45% NTSC",
            "response_time": "3ms"
        },
        "battery_life": "6-8 hours",
        "ports": ["3x USB 3.2", "1x USB-C", "HDMI 2.0b", "RJ45 Ethernet", "3.5mm Audio"],
        "weight": 2.3,
        "category": "Gaming",
        "rating": 4.3
    },
    {
        "name": "Apple MacBook Air M2",
        "brand": "Apple",
        "model": "MacBook Air 13-inch M2",
        "image_url": "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1887&q=80",
        "images": [
            "https://images.unsplash.com/photo-1541807084-5c52b6b3adef?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1887&q=80",
            "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1926&q=80"
        ],
        "price_range": {"min": 95000, "max": 125000, "current": 110000},
        "performance": {
            "cpu": "Apple M2",
            "cpu_brand": "Apple",
            "gpu": "Apple M2 8-core GPU",
            "gpu_brand": "Apple",
            "ram_size": 8,
            "ram_type": "Unified Memory",
            "storage_size": 256,
            "storage_type": "SSD"
        },
        "display": {
            "size": 13.6,
            "resolution": "2560x1664",
            "panel_type": "IPS",
            "refresh_rate": 60,
            "color_accuracy": "100% P3",
            "response_time": "N/A"
        },
        "battery_life": "15-18 hours",
        "ports": ["2x USB-C Thunderbolt", "MagSafe 3", "3.5mm Audio"],
        "weight": 1.24,
        "category": "Ultrabook",
        "rating": 4.7
    },
    {
        "name": "HP Pavilion Gaming 15",
        "brand": "HP",
        "model": "15-ec2150AX",
        "image_url": "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
        "images": [
            "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2070&q=80",
            "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2071&q=80"
        ],
        "price_range": {"min": 45000, "max": 65000, "current": 55000},
        "performance": {
            "cpu": "AMD Ryzen 5 5600H",
            "cpu_brand": "AMD",
            "gpu": "NVIDIA GeForce GTX 1650",
            "gpu_brand": "NVIDIA",
            "ram_size": 8,
            "ram_type": "DDR4",
            "storage_size": 512,
            "storage_type": "NVMe SSD"
        },
        "display": {
            "size": 15.6,
            "resolution": "1920x1080",
            "panel_type": "IPS",
            "refresh_rate": 144,
            "color_accuracy": "45% NTSC",
            "response_time": "7ms"
        },
        "battery_life": "5-7 hours",
        "ports": ["2x USB 3.1", "1x USB-C", "HDMI 2.1", "RJ45 Ethernet", "3.5mm Audio"],
        "weight": 2.23,
        "category": "Gaming",
        "rating": 4.1
    },
    {
        "name": "Lenovo ThinkPad E14",
        "brand": "Lenovo",
        "model": "ThinkPad E14 Gen 4",
        "image_url": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1926&q=80",
        "images": [
            "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1926&q=80",
            "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2012&q=80"
        ],
        "price_range": {"min": 35000, "max": 55000, "current": 45000},
        "performance": {
            "cpu": "Intel Core i5-1235U",
            "cpu_brand": "Intel",
            "gpu": "Intel Iris Xe Graphics",
            "gpu_brand": "Intel",
            "ram_size": 8,
            "ram_type": "DDR4",
            "storage_size": 256,
            "storage_type": "SSD"
        },
        "display": {
            "size": 14.0,
            "resolution": "1920x1080",
            "panel_type": "IPS",
            "refresh_rate": 60,
            "color_accuracy": "45% NTSC",
            "response_time": "25ms"
        },
        "battery_life": "8-10 hours",
        "ports": ["2x USB 3.2", "1x USB-C", "HDMI 1.4b", "RJ45 Ethernet", "3.5mm Audio"],
        "weight": 1.64,
        "category": "Business",
        "rating": 4.2
    }
]

# Initialize database with sample data
async def init_sample_data():
    try:
        existing_count = await db.laptops.count_documents({})
        if existing_count == 0:
            laptops_to_insert = []
            for laptop_data in SAMPLE_LAPTOPS:
                laptop = Laptop(**laptop_data)
                laptops_to_insert.append(laptop.dict())
            
            await db.laptops.insert_many(laptops_to_insert)
            logger.info(f"Inserted {len(laptops_to_insert)} sample laptops")
    except Exception as e:
        logger.error(f"Error initializing sample data: {e}")

# Search endpoints
@api_router.post("/search")
async def search_laptops(search_query: dict):
    try:
        # Use LLM to parse the query
        user_message = UserMessage(
            text=f"Parse this laptop search query and extract filters: '{search_query.get('query', '')}'. Return JSON with extracted specifications like budget, cpu, gpu, ram, storage, display requirements, category preferences."
        )
        
        llm_response = await llm_chat.send_message(user_message)
        
        # Build MongoDB query based on extracted criteria
        query_filters = {}
        
        # Apply budget filters
        if search_query.get('budget_min') or search_query.get('budget_max'):
            price_filter = {}
            if search_query.get('budget_min'):
                price_filter["$gte"] = search_query['budget_min']
            if search_query.get('budget_max'):
                price_filter["$lte"] = search_query['budget_max']
            query_filters["price_info.current"] = price_filter
        
        # Apply category filter
        if search_query.get('category'):
            query_filters["category"] = {"$regex": search_query['category'], "$options": "i"}
        
        # Simple text search
        if search_query.get('query'):
            query_filters["$or"] = [
                {"name": {"$regex": search_query['query'], "$options": "i"}},
                {"brand": {"$regex": search_query['query'], "$options": "i"}},
                {"model": {"$regex": search_query['query'], "$options": "i"}}
            ]
        
        laptops = await db.laptops.find(query_filters).to_list(length=50)
        
        return {
            "laptops": laptops,
            "total": len(laptops),
            "llm_analysis": llm_response
        }
        
    except Exception as e:
        logger.error(f"Search error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
# Basic endpoints
@api_router.get("/")
async def root():
    return {"message": "LaptopScout API - Your Ultimate Laptop Recommendation Platform"}

@api_router.get("/laptops")
async def get_all_laptops(
    limit: int = Query(20, le=100),
    skip: int = Query(0, ge=0),
    sort_by: str = Query("rating", regex="^(rating|price|name)$"),
    sort_order: str = Query("desc", regex="^(asc|desc)$")
):
    try:
        sort_direction = 1 if sort_order == "asc" else -1
        sort_field = f"price_info.current" if sort_by == "price" else sort_by
        
        laptops = await db.laptops.find().sort(sort_field, sort_direction).skip(skip).limit(limit).to_list(length=limit)
        total = await db.laptops.count_documents({})
        
        return {
            "laptops": laptops,
            "total": total,
            "page": skip // limit + 1,
            "pages": (total + limit - 1) // limit
        }
    except Exception as e:
        logger.error(f"Get laptops error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/laptops/{laptop_id}")
async def get_laptop_details(laptop_id: str):
    try:
        laptop = await db.laptops.find_one({"_id": laptop_id})
        if not laptop:
            raise HTTPException(status_code=404, detail="Laptop not found")
        
        # Get reviews
        reviews = await db.reviews.find({"laptop_id": laptop_id}).sort("date", -1).to_list(50)
        
        # Get price history
        price_history = await db.price_history.find({"laptop_id": laptop_id}).sort("date", 1).to_list(365)
        
        laptop["reviews"] = reviews
        laptop["price_history"] = price_history
        
        return laptop
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get laptop details: {str(e)}")

# User registration
@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserRegister):
    try:
        # Validate passwords match
        if user_data.password != user_data.confirm_password:
            raise HTTPException(status_code=400, detail="Passwords do not match")
        
        # Check if user already exists
        existing_user = await db.users.find_one({"email": user_data.email})
        if existing_user:
            raise HTTPException(status_code=400, detail="Email already registered")
        
        existing_username = await db.users.find_one({"username": user_data.username})
        if existing_username:
            raise HTTPException(status_code=400, detail="Username already taken")
        
        # Create user
        user_id = str(ObjectId())
        hashed_password = auth_handler.get_password_hash(user_data.password)
        
        user = {
            "_id": user_id,
            "email": user_data.email,
            "username": user_data.username,
            "full_name": user_data.full_name,
            "password_hash": hashed_password,
            "role": "user",
            "is_verified": False,
            "is_active": True,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
            "preferences": {
                "currency": "INR",
                "price_alerts": True,
                "email_notifications": True,
                "theme": "light",
                "language": "en"
            }
        }
        
        await db.users.insert_one(user)
        
        # Create tokens
        access_token = auth_handler.create_access_token(data={"sub": user_id})
        refresh_token = auth_handler.create_refresh_token(data={"sub": user_id})
        
        # Send verification email
        verification_token = auth_handler.create_access_token(
            data={"sub": user_id, "type": "verification"},
            expires_delta=timedelta(hours=24)
        )
        await send_verification_email(user_data.email, verification_token)
        
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": 1800  # 30 minutes
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Registration failed: {str(e)}")

# User login
@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    try:
        # Find user
        user = await db.users.find_one({"email": user_data.email})
        if not user:
            raise HTTPException(status_code=400, detail="Invalid credentials")
        
        # Verify password
        if not auth_handler.verify_password(user_data.password, user["password_hash"]):
            raise HTTPException(status_code=400, detail="Invalid credentials")
        
        # Check if user is active
        if not user.get("is_active"):
            raise HTTPException(status_code=400, detail="Account is deactivated")
        
        # Update last login
        await db.users.update_one(
            {"_id": user["_id"]},
            {"$set": {"last_login": datetime.utcnow()}}
        )
        
        # Create tokens
        access_token = auth_handler.create_access_token(data={"sub": str(user["_id"])})
        refresh_token = auth_handler.create_refresh_token(data={"sub": str(user["_id"])})
        
        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": 1800
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Login failed: {str(e)}")

# Refresh token
@api_router.post("/auth/refresh", response_model=Token)
async def refresh_token(refresh_data: RefreshToken):
    try:
        # Verify refresh token
        payload = auth_handler.verify_token(refresh_data.refresh_token)
        
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=400, detail="Invalid token type")
        
        user_id = payload.get("sub")
        user = await db.users.find_one({"_id": user_id})
        
        if not user:
            raise HTTPException(status_code=400, detail="User not found")
        
        # Create new tokens
        access_token = auth_handler.create_access_token(data={"sub": user_id})
        new_refresh_token = auth_handler.create_refresh_token(data={"sub": user_id})
        
        return {
            "access_token": access_token,
            "refresh_token": new_refresh_token,
            "token_type": "bearer",
            "expires_in": 1800
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Token refresh failed: {str(e)}")

# Email verification
@api_router.post("/auth/verify-email")
async def verify_email(token: str):
    try:
        payload = auth_handler.verify_token(token)
        
        if payload.get("type") != "verification":
            raise HTTPException(status_code=400, detail="Invalid token type")
        
        user_id = payload.get("sub")
        
        # Update user verification status
        result = await db.users.update_one(
            {"_id": user_id},
            {"$set": {"is_verified": True, "updated_at": datetime.utcnow()}}
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=400, detail="User not found")
        
        return {"message": "Email verified successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Email verification failed: {str(e)}")

# Password reset request
@api_router.post("/auth/forgot-password")
async def forgot_password(reset_data: PasswordReset):
    try:
        user = await db.users.find_one({"email": reset_data.email})
        if not user:
            # Don't reveal if email exists
            return {"message": "If email exists, reset link sent"}
        
        # Create reset token
        reset_token = auth_handler.create_access_token(
            data={"sub": str(user["_id"]), "type": "reset"},
            expires_delta=timedelta(hours=1)
        )
        
        # Send reset email
        await send_password_reset_email(reset_data.email, reset_token)
        
        return {"message": "If email exists, reset link sent"}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Password reset failed: {str(e)}")

# Password reset
@api_router.post("/auth/reset-password")
async def reset_password(token: str, new_password: str, confirm_password: str):
    try:
        if new_password != confirm_password:
            raise HTTPException(status_code=400, detail="Passwords do not match")
        
        payload = auth_handler.verify_token(token)
        
        if payload.get("type") != "reset":
            raise HTTPException(status_code=400, detail="Invalid token type")
        
        user_id = payload.get("sub")
        
        # Update password
        hashed_password = auth_handler.get_password_hash(new_password)
        result = await db.users.update_one(
            {"_id": user_id},
            {"$set": {"password_hash": hashed_password, "updated_at": datetime.utcnow()}}
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=400, detail="User not found")
        
        return {"message": "Password reset successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Password reset failed: {str(e)}")

# Change password (authenticated)
@api_router.post("/auth/change-password")
async def change_password(
    password_data: PasswordChange,
    current_user = Depends(auth_handler.get_current_active_user)
):
    try:
        if password_data.new_password != password_data.confirm_password:
            raise HTTPException(status_code=400, detail="New passwords do not match")
        
        # Verify current password
        if not auth_handler.verify_password(password_data.current_password, current_user["password_hash"]):
            raise HTTPException(status_code=400, detail="Current password is incorrect")
        
        # Update password
        hashed_password = auth_handler.get_password_hash(password_data.new_password)
        await db.users.update_one(
            {"_id": current_user["_id"]},
            {"$set": {"password_hash": hashed_password, "updated_at": datetime.utcnow()}}
        )
        
        return {"message": "Password changed successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Password change failed: {str(e)}")

# Get current user profile
@api_router.get("/auth/profile")
async def get_profile(current_user = Depends(auth_handler.get_current_active_user)):
    try:
        # Remove sensitive data
        user_data = {k: v for k, v in current_user.items() if k not in ["password_hash"]}
        return user_data
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get profile: {str(e)}")

# Update user profile
@api_router.put("/auth/profile")
async def update_profile(
    profile_data: dict,
    current_user = Depends(auth_handler.get_current_active_user)
):
    try:
        # Only allow updating certain fields
        allowed_fields = ["full_name", "preferences"]
        update_data = {k: v for k, v in profile_data.items() if k in allowed_fields}
        update_data["updated_at"] = datetime.utcnow()
        
        result = await db.users.update_one(
            {"_id": current_user["_id"]},
            {"$set": update_data}
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=400, detail="No changes made")
        
        return {"message": "Profile updated successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Profile update failed: {str(e)}")

# ============================================================================
# APP CONFIGURATION
# ============================================================================

# Include routers
app.include_router(api_router)
app.include_router(admin_router)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup and shutdown events
@app.on_event("startup")
async def startup_event():
    await init_sample_data()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Health check endpoint
@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}