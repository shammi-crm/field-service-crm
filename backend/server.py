from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime
import jwt
import bcrypt
import base64

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'field_service_crm')]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'

# Create the main app
app = FastAPI(title="Field Service CRM API")

# Serve static files for downloads
from starlette.responses import FileResponse

@app.get("/download/{filename}")
async def download_file(filename: str):
    file_path = Path(__file__).parent / "static" / filename
    if file_path.exists():
        return FileResponse(file_path, filename=filename, media_type="application/zip")
    raise HTTPException(status_code=404, detail="File not found")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Serve static file download
@api_router.get("/download/{filename}")
async def download_file(filename: str):
    file_path = Path(__file__).parent / "static" / filename
    if file_path.exists():
        return FileResponse(file_path, filename=filename, media_type="application/zip")
    raise HTTPException(status_code=404, detail="File not found")

security = HTTPBearer()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserCreate(BaseModel):
    username: str
    email: str
    password: str
    full_name: str
    role: str = "employee"

class UserLogin(BaseModel):
    login_id: str
    password: str

class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    full_name: str
    role: str
    created_at: datetime

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None
    priority: str = "medium"  # low, medium, high
    due_date: Optional[str] = None
    assigned_to: List[str] = []  # List of user IDs, empty = all employees
    assign_to_all: bool = False
    media_urls: List[str] = []  # URLs to videos/images
    requires_acknowledgment: bool = True
    requires_signature: bool = True

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    due_date: Optional[str] = None

class TaskAcknowledge(BaseModel):
    signature_confirmed: bool = True

class TaskResponse(BaseModel):
    id: str
    title: str
    description: Optional[str]
    status: str
    priority: str
    due_date: Optional[str]
    assigned_by: Optional[str]
    assigned_by_name: Optional[str]
    assigned_to: List[str]
    assign_to_all: bool
    media_urls: List[str]
    requires_acknowledgment: bool
    requires_signature: bool
    acknowledged: bool
    acknowledged_at: Optional[datetime]
    signature_confirmed: bool
    completed: bool
    completed_at: Optional[datetime]
    created_at: datetime

class MediaUpload(BaseModel):
    filename: str
    content_type: str
    data: str  # base64 encoded

# ==================== AUTH HELPERS ====================

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def create_token(user_id: str, role: str):
    payload = {
        "sub": user_id,
        "role": role,
        "exp": datetime.utcnow().timestamp() + 86400 * 7  # 7 days
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def is_manager_or_admin(user: dict) -> bool:
    return user.get("role") in ["admin", "supervisor", "field_supervisor", "field_manager", "operations_manager"]

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({
        "$or": [
            {"username": user_data.username},
            {"email": user_data.email}
        ]
    })
    if existing:
        raise HTTPException(status_code=400, detail="User already exists")
    
    user = {
        "id": str(uuid.uuid4()),
        "username": user_data.username,
        "email": user_data.email,
        "password": hash_password(user_data.password),
        "full_name": user_data.full_name,
        "role": user_data.role,
        "created_at": datetime.utcnow()
    }
    await db.users.insert_one(user)
    
    token = create_token(user["id"], user["role"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "username": user["username"],
            "email": user["email"],
            "full_name": user["full_name"],
            "role": user["role"]
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({
        "$or": [
            {"username": credentials.login_id},
            {"email": credentials.login_id}
        ]
    })
    
    if not user or not verify_password(credentials.password, user.get("password", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["role"])
    return {
        "token": token,
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "username": user["username"],
            "email": user["email"],
            "full_name": user["full_name"],
            "name": user.get("full_name", ""),
            "first_name": user.get("first_name", ""),
            "last_name": user.get("last_name", ""),
            "role": user["role"],
            "phone": user.get("phone", ""),
            "is_active": user.get("is_active", True),
        }
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["id"],
        "username": current_user["username"],
        "email": current_user["email"],
        "full_name": current_user["full_name"],
        "name": current_user.get("full_name", ""),
        "first_name": current_user.get("first_name", ""),
        "last_name": current_user.get("last_name", ""),
        "role": current_user["role"],
        "phone": current_user.get("phone", ""),
        "is_active": current_user.get("is_active", True),
    }

# ==================== USER ENDPOINTS ====================

@api_router.get("/users/all-for-selection")
async def get_users_for_selection(current_user: dict = Depends(get_current_user)):
    users = await db.users.find({}, {"password": 0}).to_list(1000)
    return [
        {
            "id": u["id"],
            "username": u["username"],
            "full_name": u.get("full_name", u["username"]),
            "role": u["role"]
        }
        for u in users
    ]

@api_router.get("/users/employees")
async def get_employees(current_user: dict = Depends(get_current_user)):
    """Get all employees for task assignment"""
    users = await db.users.find({"role": {"$in": ["employee", "field_worker"]}}, {"password": 0}).to_list(1000)
    return [
        {
            "id": u["id"],
            "username": u["username"],
            "full_name": u.get("full_name", u["username"]),
            "role": u["role"]
        }
        for u in users
    ]

# ==================== TASK ENDPOINTS ====================

@api_router.post("/tasks")
async def create_task(task_data: TaskCreate, current_user: dict = Depends(get_current_user)):
    """Create a new task (managers/admins only)"""
    if not is_manager_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only managers and admins can create tasks")
    
    task_id = str(uuid.uuid4())
    
    # Determine assigned users
    assigned_to = task_data.assigned_to
    if task_data.assign_to_all:
        # Get all employee IDs
        employees = await db.users.find(
            {"role": {"$in": ["employee", "field_worker"]}},
            {"id": 1}
        ).to_list(1000)
        assigned_to = [e["id"] for e in employees]
    
    task = {
        "id": task_id,
        "title": task_data.title,
        "description": task_data.description,
        "status": "pending",
        "priority": task_data.priority,
        "due_date": task_data.due_date,
        "assigned_by": current_user["id"],
        "assigned_by_name": current_user.get("full_name", current_user["username"]),
        "assigned_to": assigned_to,
        "assign_to_all": task_data.assign_to_all,
        "media_urls": task_data.media_urls,
        "requires_acknowledgment": task_data.requires_acknowledgment,
        "requires_signature": task_data.requires_signature,
        "acknowledgments": {},  # {user_id: {acknowledged_at, signature_confirmed}}
        "completions": {},  # {user_id: {completed_at}}
        "created_at": datetime.utcnow()
    }
    
    await db.tasks.insert_one(task)
    
    # Create notifications for assigned users
    for user_id in assigned_to:
        notification = {
            "id": str(uuid.uuid4()),
            "user_id": user_id,
            "type": "new_task",
            "title": "New Task Assigned",
            "message": f"You have been assigned a new task: {task_data.title}",
            "task_id": task_id,
            "read": False,
            "created_at": datetime.utcnow()
        }
        await db.notifications.insert_one(notification)
    
    return {"id": task_id, "message": "Task created successfully", "assigned_count": len(assigned_to)}

@api_router.get("/tasks")
async def get_tasks(current_user: dict = Depends(get_current_user)):
    """Get tasks - employees see their assigned tasks, managers see all"""
    user_id = current_user["id"]
    
    if is_manager_or_admin(current_user):
        # Managers see all tasks they created or all tasks
        tasks = await db.tasks.find({}).sort("created_at", -1).to_list(1000)
    else:
        # Employees see tasks assigned to them
        tasks = await db.tasks.find({
            "$or": [
                {"assigned_to": user_id},
                {"assign_to_all": True}
            ]
        }).sort("created_at", -1).to_list(1000)
    
    result = []
    for task in tasks:
        user_ack = task.get("acknowledgments", {}).get(user_id, {})
        user_completion = task.get("completions", {}).get(user_id, {})
        
        result.append({
            "id": task["id"],
            "title": task["title"],
            "description": task.get("description"),
            "status": task["status"],
            "priority": task["priority"],
            "due_date": task.get("due_date"),
            "assigned_by": task.get("assigned_by"),
            "assigned_by_name": task.get("assigned_by_name"),
            "assigned_to": task.get("assigned_to", []),
            "assign_to_all": task.get("assign_to_all", False),
            "media_urls": task.get("media_urls", []),
            "requires_acknowledgment": task.get("requires_acknowledgment", True),
            "requires_signature": task.get("requires_signature", True),
            "acknowledged": bool(user_ack.get("acknowledged_at")),
            "acknowledged_at": user_ack.get("acknowledged_at"),
            "signature_confirmed": user_ack.get("signature_confirmed", False),
            "completed": bool(user_completion.get("completed_at")),
            "completed_at": user_completion.get("completed_at"),
            "created_at": task["created_at"]
        })
    
    return {"tasks": result}

@api_router.get("/tasks/{task_id}")
async def get_task(task_id: str, current_user: dict = Depends(get_current_user)):
    """Get a specific task with full details"""
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    user_id = current_user["id"]
    user_ack = task.get("acknowledgments", {}).get(user_id, {})
    user_completion = task.get("completions", {}).get(user_id, {})
    
    # Get acknowledgment status for all assigned users (for managers)
    acknowledgment_status = []
    if is_manager_or_admin(current_user):
        for uid in task.get("assigned_to", []):
            user = await db.users.find_one({"id": uid}, {"password": 0})
            ack = task.get("acknowledgments", {}).get(uid, {})
            comp = task.get("completions", {}).get(uid, {})
            acknowledgment_status.append({
                "user_id": uid,
                "user_name": user.get("full_name", user.get("username", "Unknown")) if user else "Unknown",
                "acknowledged": bool(ack.get("acknowledged_at")),
                "acknowledged_at": ack.get("acknowledged_at"),
                "signature_confirmed": ack.get("signature_confirmed", False),
                "completed": bool(comp.get("completed_at")),
                "completed_at": comp.get("completed_at")
            })
    
    return {
        "id": task["id"],
        "title": task["title"],
        "description": task.get("description"),
        "status": task["status"],
        "priority": task["priority"],
        "due_date": task.get("due_date"),
        "assigned_by": task.get("assigned_by"),
        "assigned_by_name": task.get("assigned_by_name"),
        "assigned_to": task.get("assigned_to", []),
        "assign_to_all": task.get("assign_to_all", False),
        "media_urls": task.get("media_urls", []),
        "requires_acknowledgment": task.get("requires_acknowledgment", True),
        "requires_signature": task.get("requires_signature", True),
        "acknowledged": bool(user_ack.get("acknowledged_at")),
        "acknowledged_at": user_ack.get("acknowledged_at"),
        "signature_confirmed": user_ack.get("signature_confirmed", False),
        "completed": bool(user_completion.get("completed_at")),
        "completed_at": user_completion.get("completed_at"),
        "created_at": task["created_at"],
        "acknowledgment_status": acknowledgment_status  # Only for managers
    }

@api_router.patch("/tasks/{task_id}")
async def update_task(task_id: str, task_data: TaskUpdate, current_user: dict = Depends(get_current_user)):
    """Update a task (managers only for general updates, employees for status)"""
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    update_data = {}
    if task_data.status:
        update_data["status"] = task_data.status
        # If employee is marking as completed
        if task_data.status == "completed" and not is_manager_or_admin(current_user):
            user_id = current_user["id"]
            update_data[f"completions.{user_id}"] = {
                "completed_at": datetime.utcnow()
            }
    
    if is_manager_or_admin(current_user):
        if task_data.title:
            update_data["title"] = task_data.title
        if task_data.description is not None:
            update_data["description"] = task_data.description
        if task_data.priority:
            update_data["priority"] = task_data.priority
        if task_data.due_date:
            update_data["due_date"] = task_data.due_date
    
    if update_data:
        await db.tasks.update_one({"id": task_id}, {"$set": update_data})
    
    return {"message": "Task updated successfully"}

@api_router.patch("/tasks/{task_id}/acknowledge")
async def acknowledge_task(task_id: str, ack_data: TaskAcknowledge = TaskAcknowledge(), current_user: dict = Depends(get_current_user)):
    """Acknowledge a task with signature confirmation"""
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    user_id = current_user["id"]
    
    # Check if user is assigned to this task
    if user_id not in task.get("assigned_to", []) and not task.get("assign_to_all", False):
        raise HTTPException(status_code=403, detail="You are not assigned to this task")
    
    # Update acknowledgment
    await db.tasks.update_one(
        {"id": task_id},
        {
            "$set": {
                f"acknowledgments.{user_id}": {
                    "acknowledged_at": datetime.utcnow(),
                    "signature_confirmed": ack_data.signature_confirmed
                }
            }
        }
    )
    
    return {"message": "Task acknowledged successfully"}

@api_router.patch("/tasks/{task_id}/complete")
async def complete_task(task_id: str, current_user: dict = Depends(get_current_user)):
    """Mark a task as completed"""
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    user_id = current_user["id"]
    
    # Check if acknowledged first
    user_ack = task.get("acknowledgments", {}).get(user_id, {})
    if task.get("requires_acknowledgment", True) and not user_ack.get("acknowledged_at"):
        raise HTTPException(status_code=400, detail="Please acknowledge the task first")
    
    await db.tasks.update_one(
        {"id": task_id},
        {
            "$set": {
                f"completions.{user_id}": {
                    "completed_at": datetime.utcnow()
                }
            }
        }
    )
    
    return {"message": "Task completed successfully"}

@api_router.get("/tasks/{task_id}/status")
async def get_task_status(task_id: str, current_user: dict = Depends(get_current_user)):
    """Get detailed status of a task (who acknowledged, who completed)"""
    if not is_manager_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only managers can view task status")
    
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    status_list = []
    for user_id in task.get("assigned_to", []):
        user = await db.users.find_one({"id": user_id}, {"password": 0})
        ack = task.get("acknowledgments", {}).get(user_id, {})
        comp = task.get("completions", {}).get(user_id, {})
        
        status_list.append({
            "user_id": user_id,
            "user_name": user.get("full_name", user.get("username", "Unknown")) if user else "Unknown",
            "status": "completed" if comp.get("completed_at") else ("acknowledged" if ack.get("acknowledged_at") else "pending"),
            "acknowledged": bool(ack.get("acknowledged_at")),
            "acknowledged_at": ack.get("acknowledged_at"),
            "signature_confirmed": ack.get("signature_confirmed", False),
            "completed": bool(comp.get("completed_at")),
            "completed_at": comp.get("completed_at")
        })
    
    # Summary counts
    total = len(task.get("assigned_to", []))
    acknowledged_count = sum(1 for s in status_list if s["acknowledged"])
    completed_count = sum(1 for s in status_list if s["completed"])
    pending_count = total - acknowledged_count
    
    return {
        "task_id": task_id,
        "title": task["title"],
        "summary": {
            "total_assigned": total,
            "acknowledged": acknowledged_count,
            "completed": completed_count,
            "pending": pending_count
        },
        "details": status_list
    }

@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str, current_user: dict = Depends(get_current_user)):
    """Delete a task (managers only)"""
    if not is_manager_or_admin(current_user):
        raise HTTPException(status_code=403, detail="Only managers can delete tasks")
    
    result = await db.tasks.delete_one({"id": task_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    
    return {"message": "Task deleted successfully"}

# ==================== MEDIA UPLOAD ENDPOINT ====================

@api_router.post("/media/upload")
async def upload_media(media: MediaUpload, current_user: dict = Depends(get_current_user)):
    """Upload media (image/video) and return URL"""
    media_id = str(uuid.uuid4())
    
    # Store media in database (for simplicity - in production use S3/cloud storage)
    media_doc = {
        "id": media_id,
        "filename": media.filename,
        "content_type": media.content_type,
        "data": media.data,
        "uploaded_by": current_user["id"],
        "uploaded_at": datetime.utcnow()
    }
    await db.media.insert_one(media_doc)
    
    # Return URL that can be used to retrieve the media
    return {
        "id": media_id,
        "url": f"/api/media/{media_id}",
        "filename": media.filename
    }

@api_router.get("/media/{media_id}")
async def get_media(media_id: str):
    """Get media by ID"""
    media = await db.media.find_one({"id": media_id})
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")
    
    from fastapi.responses import Response
    import base64
    
    # Decode base64 data
    data = base64.b64decode(media["data"])
    
    return Response(
        content=data,
        media_type=media["content_type"],
        headers={"Content-Disposition": f'inline; filename="{media["filename"]}"'}
    )

# ==================== NOTIFICATIONS ENDPOINTS ====================

@api_router.get("/notifications")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    """Get user's notifications"""
    notifications = await db.notifications.find(
        {"user_id": current_user["id"]}
    ).sort("created_at", -1).to_list(100)
    
    return [
        {
            "id": n["id"],
            "type": n["type"],
            "title": n["title"],
            "message": n["message"],
            "read": n.get("read", False),
            "task_id": n.get("task_id"),
            "created_at": n["created_at"]
        }
        for n in notifications
    ]

@api_router.get("/notifications/unread-count")
async def get_unread_count(current_user: dict = Depends(get_current_user)):
    """Get count of unread notifications"""
    count = await db.notifications.count_documents({
        "user_id": current_user["id"],
        "read": False
    })
    return {"count": count}

@api_router.post("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    """Mark notification as read"""
    await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user["id"]},
        {"$set": {"read": True}}
    )
    return {"message": "Notification marked as read"}

# ==================== REPORTS ENDPOINTS ====================

@api_router.get("/reports/overview")
async def get_overview(current_user: dict = Depends(get_current_user)):
    """Get dashboard overview stats"""
    user_id = current_user["id"]
    
    # Get pending tasks count
    if is_manager_or_admin(current_user):
        pending_tasks = await db.tasks.count_documents({"status": "pending"})
    else:
        pending_tasks = await db.tasks.count_documents({
            "$or": [
                {"assigned_to": user_id},
                {"assign_to_all": True}
            ],
            f"completions.{user_id}": {"$exists": False}
        })
    
    # Get unread notifications
    unread_notifications = await db.notifications.count_documents({
        "user_id": user_id,
        "read": False
    })
    
    return {
        "pending_tasks": pending_tasks,
        "unread_notifications": unread_notifications,
        "user": {
            "id": current_user["id"],
            "full_name": current_user.get("full_name", current_user["username"]),
            "role": current_user["role"]
        }
    }

# ==================== OTHER ENDPOINTS (STUBS) ====================

@api_router.get("/time-tracking/active-shift")
async def get_active_shift(current_user: dict = Depends(get_current_user)):
    shift = await db.shifts.find_one({"user_id": current_user["id"], "status": "active"})
    if shift:
        shift["_id"] = str(shift["_id"])
    return {"active_shift": shift}

@api_router.post("/time-tracking/clock-in")
async def clock_in(data: dict = None, current_user: dict = Depends(get_current_user)):
    location = data.get("location", {}) if data else {}
    shift = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_name": current_user.get("full_name", ""),
        "status": "active",
        "clock_in": datetime.utcnow().isoformat(),
        "clock_out": None,
        "location_in": location,
        "location_out": None,
        "created_at": datetime.utcnow(),
    }
    await db.shifts.insert_one(shift)
    return shift

@api_router.post("/time-tracking/clock-out")
async def clock_out(data: dict = None, current_user: dict = Depends(get_current_user)):
    location = data.get("location", {}) if data else {}
    shift = await db.shifts.find_one({"user_id": current_user["id"], "status": "active"})
    if not shift:
        raise HTTPException(status_code=404, detail="No active shift found")
    await db.shifts.update_one(
        {"id": shift["id"]},
        {"$set": {"status": "completed", "clock_out": datetime.utcnow().isoformat(), "location_out": location}}
    )
    return {"message": "Clocked out successfully"}

@api_router.get("/time-tracking/my-shifts")
async def get_my_shifts(current_user: dict = Depends(get_current_user)):
    shifts = await db.shifts.find({"user_id": current_user["id"]}).sort("created_at", -1).to_list(50)
    for s in shifts:
        s["_id"] = str(s["_id"])
    return shifts

@api_router.get("/time-tracking/status")
async def get_time_tracking_status(current_user: dict = Depends(get_current_user)):
    shift = await db.shifts.find_one({"user_id": current_user["id"], "status": "active"})
    return {"active_shift": shift, "is_clocked_in": shift is not None}

@api_router.get("/time-tracking/all-shifts")
async def get_all_shifts(approval_status: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if approval_status:
        query["approval_status"] = approval_status
    shifts = await db.shifts.find(query).sort("created_at", -1).to_list(100)
    for s in shifts:
        s["_id"] = str(s["_id"])
    return shifts

@api_router.get("/daily-revenue/my-entries")
async def get_my_entries(current_user: dict = Depends(get_current_user)):
    entries = await db.revenue_entries.find({"user_id": current_user["id"]}).sort("created_at", -1).to_list(50)
    for e in entries:
        e["_id"] = str(e["_id"])
    return entries

@api_router.post("/daily-revenue")
async def create_revenue_entry(data: dict, current_user: dict = Depends(get_current_user)):
    entry = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_name": current_user.get("full_name", ""),
        "status": "draft",
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        **data,
    }
    await db.revenue_entries.insert_one(entry)
    return entry

@api_router.get("/daily-revenue/{entry_id}")
async def get_revenue_entry(entry_id: str, current_user: dict = Depends(get_current_user)):
    entry = await db.revenue_entries.find_one({"id": entry_id})
    if not entry:
        raise HTTPException(status_code=404, detail="Entry not found")
    entry["_id"] = str(entry["_id"])
    return entry

@api_router.patch("/daily-revenue/{entry_id}")
async def update_revenue_entry(entry_id: str, data: dict, current_user: dict = Depends(get_current_user)):
    data["updated_at"] = datetime.utcnow()
    await db.revenue_entries.update_one({"id": entry_id}, {"$set": data})
    return {"message": "Updated"}

@api_router.post("/daily-revenue/{entry_id}/submit")
async def submit_revenue_entry(entry_id: str, current_user: dict = Depends(get_current_user)):
    await db.revenue_entries.update_one({"id": entry_id}, {"$set": {"status": "submitted"}})
    return {"message": "Submitted"}

@api_router.post("/daily-revenue/{entry_id}/heartbeat")
async def revenue_heartbeat(entry_id: str, current_user: dict = Depends(get_current_user)):
    return {"status": "ok"}

@api_router.get("/daily-revenue/{entry_id}/presence")
async def revenue_presence(entry_id: str, current_user: dict = Depends(get_current_user)):
    return {"users": []}

@api_router.get("/daily-revenue/all-entries")
async def get_all_revenue_entries(status: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    query = {}
    if status:
        query["status"] = status
    entries = await db.revenue_entries.find(query).sort("created_at", -1).to_list(100)
    for e in entries:
        e["_id"] = str(e["_id"])
    return entries

@api_router.post("/daily-revenue/{entry_id}/approve")
async def approve_revenue_entry(entry_id: str, current_user: dict = Depends(get_current_user)):
    await db.revenue_entries.update_one({"id": entry_id}, {"$set": {"status": "approved"}})
    return {"message": "Approved"}

@api_router.post("/daily-revenue/{entry_id}/reject")
async def reject_revenue_entry(entry_id: str, current_user: dict = Depends(get_current_user)):
    await db.revenue_entries.update_one({"id": entry_id}, {"$set": {"status": "rejected"}})
    return {"message": "Rejected"}

@api_router.get("/schedules/my-schedule")
async def get_my_schedule(date: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    return {"shifts": [], "date": date or datetime.utcnow().strftime("%Y-%m-%d")}

@api_router.get("/schedule/today")
async def get_schedule_today(current_user: dict = Depends(get_current_user)):
    return {"shifts": [], "date": datetime.utcnow().strftime("%Y-%m-%d")}

@api_router.get("/tips/my-tips-dashboard")
async def get_tips_dashboard(start_date: Optional[str] = None, end_date: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    return {"total_tips": 0, "weekly_tips": 0, "daily_tips": [], "monthly_total": 0}

@api_router.get("/tips/weekly-report")
async def get_tips_weekly_report(current_user: dict = Depends(get_current_user)):
    return {"weekly_total": 0, "daily_breakdown": [], "tip_count": 0}

@api_router.get("/tips")
async def get_tips(current_user: dict = Depends(get_current_user)):
    return {"total_tips": 0, "tips": []}

@api_router.get("/availability/my")
async def get_my_availability(current_user: dict = Depends(get_current_user)):
    return {"availability": []}

@api_router.put("/availability/my")
async def update_my_availability(data: dict, current_user: dict = Depends(get_current_user)):
    return {"message": "Availability updated", "availability": data}

@api_router.get("/time-off/my")
async def get_my_time_off(current_user: dict = Depends(get_current_user)):
    requests = await db.time_off.find({"user_id": current_user["id"]}).sort("created_at", -1).to_list(50)
    for r in requests:
        r["_id"] = str(r["_id"])
    return {"requests": requests}

@api_router.post("/time-off/request")
async def request_time_off(data: dict = None, current_user: dict = Depends(get_current_user)):
    request_data = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "status": "pending",
        "created_at": datetime.utcnow(),
        **(data or {}),
    }
    await db.time_off.insert_one(request_data)
    return {"message": "Request submitted", "request": request_data}

@api_router.get("/chat/rooms")
async def get_chat_rooms(current_user: dict = Depends(get_current_user)):
    return []

@api_router.get("/chat/rooms/{room_id}/messages")
async def get_chat_messages(room_id: str, current_user: dict = Depends(get_current_user)):
    return []

@api_router.post("/chat/rooms/{room_id}/messages")
async def send_chat_message(room_id: str, data: dict, current_user: dict = Depends(get_current_user)):
    return {"message": "Message sent", "id": str(uuid.uuid4())}

@api_router.get("/training/modules")
async def get_training_modules(current_user: dict = Depends(get_current_user)):
    return []

@api_router.get("/training/modules/{module_id}")
async def get_training_module(module_id: str, current_user: dict = Depends(get_current_user)):
    return {"id": module_id, "title": "Module", "content": [], "progress": 0}

@api_router.post("/training/modules/{module_id}/progress")
async def track_training_progress(module_id: str, data: dict, current_user: dict = Depends(get_current_user)):
    return {"message": "Progress updated"}

@api_router.post("/training/modules/{module_id}/quiz/submit")
async def submit_quiz(module_id: str, data: dict, current_user: dict = Depends(get_current_user)):
    return {"message": "Quiz submitted", "score": 0}

@api_router.get("/users")
async def get_all_users(current_user: dict = Depends(get_current_user)):
    users = await db.users.find({}, {"password": 0}).to_list(100)
    for u in users:
        u["_id"] = str(u["_id"])
    return users

@api_router.get("/users/me")
async def get_user_me(current_user: dict = Depends(get_current_user)):
    user = {k: v for k, v in current_user.items() if k not in ["password", "_id"]}
    return user

@api_router.patch("/users/profile")
async def update_profile(data: dict, current_user: dict = Depends(get_current_user)):
    allowed_fields = ["full_name", "first_name", "last_name", "phone", "avatar"]
    update_data = {k: v for k, v in data.items() if k in allowed_fields}
    if update_data:
        await db.users.update_one({"id": current_user["id"]}, {"$set": update_data})
    return {"message": "Profile updated"}

@api_router.post("/users/change-password")
async def change_password(data: dict, current_user: dict = Depends(get_current_user)):
    old_password = data.get("old_password", "")
    new_password = data.get("new_password", "")
    if not verify_password(old_password, current_user["password"]):
        raise HTTPException(status_code=400, detail="Invalid current password")
    hashed = hash_password(new_password)
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"password": hashed}})
    return {"message": "Password changed"}

@api_router.get("/users/settings/notifications")
async def get_notification_settings(current_user: dict = Depends(get_current_user)):
    return {"push_enabled": True, "email_enabled": True, "sms_enabled": False}

@api_router.get("/trucks")
async def get_trucks(current_user: dict = Depends(get_current_user)):
    trucks = await db.trucks.find({}).to_list(50)
    for t in trucks:
        t["_id"] = str(t["_id"])
    return trucks

@api_router.get("/geofences")
async def get_geofences(current_user: dict = Depends(get_current_user)):
    return []

@api_router.post("/geofences/check-location")
async def check_geofence_location(data: dict, current_user: dict = Depends(get_current_user)):
    return {"inside_geofence": True, "geofence_name": "Service Area"}

@api_router.get("/service-areas")
async def get_service_areas(current_user: dict = Depends(get_current_user)):
    return []

@api_router.get("/live-tracking/employees")
async def get_live_tracking_employees(current_user: dict = Depends(get_current_user)):
    return []

@api_router.post("/live-tracking/location")
async def send_live_location(data: dict, current_user: dict = Depends(get_current_user)):
    return {"status": "ok"}

@api_router.post("/live-tracking/batch-locations")
async def batch_live_locations(data: dict, current_user: dict = Depends(get_current_user)):
    return {"status": "ok"}

@api_router.post("/offline/sync")
async def offline_sync(data: dict, current_user: dict = Depends(get_current_user)):
    return {"synced": True, "timestamp": datetime.utcnow().isoformat()}

@api_router.get("/offline/data-bundle")
async def get_offline_data_bundle(current_user: dict = Depends(get_current_user)):
    return {
        "revenue_entries": [],
        "tasks": [],
        "schedule": [],
        "trucks": [],
        "users": [],
        "timestamp": datetime.utcnow().isoformat(),
    }

@api_router.get("/revenue")
async def get_revenue(current_user: dict = Depends(get_current_user)):
    entries = await db.revenue_entries.find({"user_id": current_user["id"]}).sort("created_at", -1).to_list(50)
    for e in entries:
        e["_id"] = str(e["_id"])
    return entries

# ==================== HEALTH CHECK ====================

@api_router.get("/")
async def root():
    return {"message": "Field Service CRM API", "status": "healthy"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_db_client():
    # Create indexes
    await db.users.create_index("username", unique=True)
    await db.users.create_index("email", unique=True)
    await db.tasks.create_index("assigned_to")
    await db.notifications.create_index([("user_id", 1), ("created_at", -1)])
    logger.info("Database indexes created")

    # Create default admin user if no users exist
    user_count = await db.users.count_documents({})
    if user_count == 0:
        default_admin = {
            "id": str(uuid.uuid4()),
            "username": "admin",
            "email": "admin@serviceflow.com",
            "password": hash_password("admin123"),
            "full_name": "Admin User",
            "first_name": "Admin",
            "last_name": "User",
            "role": "admin",
            "is_active": True,
            "phone": "",
            "avatar": "",
            "service_area_ids": [],
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
        }
        await db.users.insert_one(default_admin)
        logger.info("Default admin user created: admin / admin123")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
