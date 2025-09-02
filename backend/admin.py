import os
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
import csv
import json
from io import StringIO

from auth import AuthHandler
from models import AdminLog, ContentModeration, BulkImportRequest

router = APIRouter(prefix="/api/admin", tags=["admin"])

class AdminPanel:
    def __init__(self, db: AsyncIOMotorDatabase, auth_handler: AuthHandler):
        self.db = db
        self.auth = auth_handler
    
    async def log_admin_action(
        self, 
        admin_id: str, 
        action: str, 
        resource_type: str, 
        resource_id: str, 
        changes: Dict[str, Any],
        ip_address: Optional[str] = None
    ):
        """Log admin actions for audit trail"""
        log_entry = {
            "_id": str(ObjectId()),
            "admin_id": admin_id,
            "action": action,
            "resource_type": resource_type,
            "resource_id": resource_id,
            "changes": changes,
            "timestamp": datetime.utcnow(),
            "ip_address": ip_address
        }
        await self.db.admin_logs.insert_one(log_entry)
    
    async def get_dashboard_stats(self):
        """Get admin dashboard statistics"""
        try:
            # Total counts
            total_laptops = await self.db.laptops.count_documents({})
            total_users = await self.db.users.count_documents({})
            total_reviews = await self.db.reviews.count_documents({})
            
            # Recent activity
            week_ago = datetime.utcnow() - timedelta(days=7)
            new_laptops = await self.db.laptops.count_documents({"created_at": {"$gte": week_ago}})
            new_users = await self.db.users.count_documents({"created_at": {"$gte": week_ago}})
            new_reviews = await self.db.reviews.count_documents({"date": {"$gte": week_ago}})
            
            # Pending moderation
            pending_reviews = await self.db.reviews.count_documents({"status": "pending_review"})
            pending_reports = await self.db.content_moderation.count_documents({"status": "pending"})
            
            # Popular content
            popular_laptops = await self.db.laptops.aggregate([
                {"$sort": {"view_count": -1}},
                {"$limit": 5},
                {"$project": {"name": 1, "brand": 1, "view_count": 1, "rating": 1}}
            ]).to_list(None)
            
            return {
                "totals": {
                    "laptops": total_laptops,
                    "users": total_users,
                    "reviews": total_reviews
                },
                "recent_activity": {
                    "new_laptops": new_laptops,
                    "new_users": new_users,
                    "new_reviews": new_reviews
                },
                "moderation": {
                    "pending_reviews": pending_reviews,
                    "pending_reports": pending_reports
                },
                "popular_laptops": popular_laptops
            }
            
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to get dashboard stats: {str(e)}")
    
    async def bulk_import_laptops(self, laptops_data: List[Dict[str, Any]], update_existing: bool = False):
        """Bulk import laptops from CSV/JSON data"""
        try:
            imported = 0
            updated = 0
            errors = []
            
            for laptop_data in laptops_data:
                try:
                    # Validate required fields
                    required_fields = ["name", "brand", "specs", "price_info"]
                    if not all(field in laptop_data for field in required_fields):
                        errors.append(f"Missing required fields for laptop: {laptop_data.get('name', 'Unknown')}")
                        continue
                    
                    # Check if laptop exists
                    existing = await self.db.laptops.find_one({"name": laptop_data["name"]})
                    
                    if existing and update_existing:
                        # Update existing
                        laptop_data["updated_at"] = datetime.utcnow()
                        await self.db.laptops.update_one(
                            {"_id": existing["_id"]},
                            {"$set": laptop_data}
                        )
                        updated += 1
                    elif not existing:
                        # Create new
                        laptop_data["_id"] = str(ObjectId())
                        laptop_data["created_at"] = datetime.utcnow()
                        laptop_data["updated_at"] = datetime.utcnow()
                        await self.db.laptops.insert_one(laptop_data)
                        imported += 1
                    
                except Exception as e:
                    errors.append(f"Error processing laptop {laptop_data.get('name', 'Unknown')}: {str(e)}")
            
            return {
                "imported": imported,
                "updated": updated,
                "errors": errors,
                "total_processed": len(laptops_data)
            }
            
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Bulk import failed: {str(e)}")
    
    async def moderate_content(self, content_id: str, action: str, moderator_id: str, notes: str = ""):
        """Moderate reported content"""
        try:
            # Find the content report
            report = await self.db.content_moderation.find_one({"_id": content_id})
            if not report:
                raise HTTPException(status_code=404, detail="Report not found")
            
            # Update report status
            update_data = {
                "status": "resolved",
                "moderator_id": moderator_id,
                "action_taken": action,
                "resolved_at": datetime.utcnow()
            }
            
            if notes:
                update_data["moderator_notes"] = notes
            
            await self.db.content_moderation.update_one(
                {"_id": content_id},
                {"$set": update_data}
            )
            
            # Take action on the content
            if action == "remove":
                if report["content_type"] == "review":
                    await self.db.reviews.update_one(
                        {"_id": report["content_id"]},
                        {"$set": {"status": "removed", "moderated_by": moderator_id}}
                    )
                elif report["content_type"] == "laptop":
                    await self.db.laptops.update_one(
                        {"_id": report["content_id"]},
                        {"$set": {"status": "archived", "moderated_by": moderator_id}}
                    )
            
            return {"message": f"Content {action} successfully"}
            
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Moderation failed: {str(e)}")
    
    async def get_user_management_data(self, page: int = 1, limit: int = 20, search: str = ""):
        """Get users for admin management"""
        try:
            # Build query
            query = {}
            if search:
                query["$or"] = [
                    {"email": {"$regex": search, "$options": "i"}},
                    {"username": {"$regex": search, "$options": "i"}},
                    {"full_name": {"$regex": search, "$options": "i"}}
                ]
            
            # Get total count
            total = await self.db.users.count_documents(query)
            
            # Get users with pagination
            users = await self.db.users.find(query).skip((page - 1) * limit).limit(limit).to_list(None)
            
            # Remove sensitive data
            for user in users:
                user.pop("password_hash", None)
            
            return {
                "users": users,
                "total": total,
                "page": page,
                "pages": (total + limit - 1) // limit
            }
            
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to get users: {str(e)}")
    
    async def update_user_status(self, user_id: str, action: str, admin_id: str):
        """Update user status (activate/deactivate/change role)"""
        try:
            user = await self.db.users.find_one({"_id": user_id})
            if not user:
                raise HTTPException(status_code=404, detail="User not found")
            
            update_data = {"updated_at": datetime.utcnow()}
            
            if action == "activate":
                update_data["is_active"] = True
            elif action == "deactivate":
                update_data["is_active"] = False
            elif action == "make_admin":
                update_data["role"] = "admin"
            elif action == "remove_admin":
                update_data["role"] = "user"
            
            await self.db.users.update_one(
                {"_id": user_id},
                {"$set": update_data}
            )
            
            # Log action
            await self.log_admin_action(
                admin_id=admin_id,
                action=action,
                resource_type="user",
                resource_id=user_id,
                changes=update_data
            )
            
            return {"message": f"User {action} successfully"}
            
        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"User update failed: {str(e)}")

# Initialize admin panel
admin_panel = None

def get_admin_panel():
    global admin_panel
    if admin_panel is None:
        admin_panel = AdminPanel(db, auth_handler)
    return admin_panel

# Admin dashboard
@router.get("/dashboard")
async def get_admin_dashboard(current_user = Depends(auth_handler.get_current_admin_user)):
    """Get admin dashboard statistics"""
    panel = get_admin_panel()
    return await panel.get_dashboard_stats()

# Bulk import laptops
@router.post("/laptops/bulk-import")
async def bulk_import_laptops(
    file: UploadFile = File(...),
    update_existing: bool = Form(False),
    current_user = Depends(auth_handler.get_current_admin_user)
):
    """Bulk import laptops from CSV/JSON file"""
    try:
        panel = get_admin_panel()
        
        # Read file content
        content = await file.read()
        
        if file.filename.endswith('.csv'):
            # Parse CSV
            csv_text = content.decode('utf-8')
            csv_reader = csv.DictReader(StringIO(csv_text))
            laptops_data = list(csv_reader)
        elif file.filename.endswith('.json'):
            # Parse JSON
            laptops_data = json.loads(content)
        else:
            raise HTTPException(status_code=400, detail="Unsupported file format. Use CSV or JSON")
        
        # Import data
        result = await panel.bulk_import_laptops(laptops_data, update_existing)
        
        # Log action
        await panel.log_admin_action(
            admin_id=str(current_user["_id"]),
            action="bulk_import",
            resource_type="laptops",
            resource_id="bulk",
            changes={"count": len(laptops_data), "update_existing": update_existing}
        )
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File upload failed: {str(e)}")

# Content moderation
@router.get("/moderation/pending")
async def get_pending_moderation(
    page: int = 1,
    limit: int = 20,
    current_user = Depends(auth_handler.get_current_admin_user)
):
    """Get pending content for moderation"""
    try:
        query = {"status": "pending"}
        total = await db.content_moderation.count_documents(query)
        
        reports = await db.content_moderation.find(query).skip((page - 1) * limit).limit(limit).to_list(None)
        
        return {
            "reports": reports,
            "total": total,
            "page": page,
            "pages": (total + limit - 1) // limit
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get moderation data: {str(e)}")

@router.post("/moderation/{report_id}/resolve")
async def resolve_moderation_report(
    report_id: str,
    action: str = Form(...),
    notes: str = Form(""),
    current_user = Depends(auth_handler.get_current_admin_user)
):
    """Resolve a moderation report"""
    panel = get_admin_panel()
    return await panel.moderate_content(report_id, action, str(current_user["_id"]), notes)

# User management
@router.get("/users")
async def get_users(
    page: int = 1,
    limit: int = 20,
    search: str = "",
    current_user = Depends(auth_handler.get_current_admin_user)
):
    """Get users for admin management"""
    panel = get_admin_panel()
    return await panel.get_user_management_data(page, limit, search)

@router.post("/users/{user_id}/{action}")
async def update_user_status(
    user_id: str,
    action: str,
    current_user = Depends(auth_handler.get_current_admin_user)
):
    """Update user status"""
    panel = get_admin_panel()
    return await panel.update_user_status(user_id, action, str(current_user["_id"]))

# Analytics and reporting
@router.get("/analytics/search-trends")
async def get_search_trends(
    days: int = 30,
    current_user = Depends(auth_handler.get_current_admin_user)
):
    """Get search trends over time"""
    try:
        start_date = datetime.utcnow() - timedelta(days=days)
        
        pipeline = [
            {"$match": {"timestamp": {"$gte": start_date}}},
            {"$group": {
                "_id": {
                    "date": {"$dateToString": {"format": "%Y-%m-%d", "date": "$timestamp"}},
                    "query": "$query"
                },
                "count": {"$sum": 1}
            }},
            {"$sort": {"_id.date": 1}},
            {"$group": {
                "_id": "$_id.date",
                "searches": {"$push": {"query": "$_id.query", "count": "$count"}},
                "total_searches": {"$sum": "$count"}
            }}
        ]
        
        result = await db.search_logs.aggregate(pipeline).to_list(None)
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get search trends: {str(e)}")

@router.get("/analytics/user-activity")
async def get_user_activity(
    days: int = 30,
    current_user = Depends(auth_handler.get_current_admin_user)
):
    """Get user activity metrics"""
    try:
        start_date = datetime.utcnow() - timedelta(days=days)
        
        # New registrations
        new_users = await db.users.count_documents({"created_at": {"$gte": start_date}})
        
        # Active users (users who logged in)
        active_users = await db.users.count_documents({"last_login": {"$gte": start_date}})
        
        # User engagement
        pipeline = [
            {"$match": {"date": {"$gte": start_date}}},
            {"$group": {
                "_id": "$user_id",
                "review_count": {"$sum": 1},
                "last_activity": {"$max": "$date"}
            }},
            {"$group": {
                "_id": None,
                "total_reviews": {"$sum": "$review_count"},
                "active_reviewers": {"$sum": 1}
            }}
        ]
        
        review_stats = await db.reviews.aggregate(pipeline).to_list(1)
        review_data = review_stats[0] if review_stats else {"total_reviews": 0, "active_reviewers": 0}
        
        return {
            "period_days": days,
            "new_users": new_users,
            "active_users": active_users,
            "total_reviews": review_data["total_reviews"],
            "active_reviewers": review_data["active_reviewers"]
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get user activity: {str(e)}")

# Export data
@router.get("/export/laptops")
async def export_laptops(
    format: str = "csv",
    current_user = Depends(auth_handler.get_current_admin_user)
):
    """Export laptops data"""
    try:
        laptops = await db.laptops.find({}).to_list(None)
        
        if format == "json":
            return {"laptops": laptops}
        elif format == "csv":
            # Convert to CSV format
            csv_data = []
            for laptop in laptops:
                csv_data.append({
                    "name": laptop.get("name", ""),
                    "brand": laptop.get("brand", ""),
                    "price": laptop.get("price_info", {}).get("current", ""),
                    "cpu": laptop.get("specs", {}).get("cpu", ""),
                    "gpu": laptop.get("specs", {}).get("gpu", ""),
                    "ram": laptop.get("specs", {}).get("ram", ""),
                    "storage": laptop.get("specs", {}).get("storage", ""),
                    "rating": laptop.get("rating", ""),
                    "created_at": laptop.get("created_at", "")
                })
            
            return {"csv_data": csv_data}
        else:
            raise HTTPException(status_code=400, detail="Unsupported export format")
            
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Export failed: {str(e)}")
