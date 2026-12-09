"""
GreenPulse AI Backend API
A comprehensive carbon footprint tracking and environmental awareness platform.

This module provides REST API endpoints for:
- Carbon footprint calculation
- AI-powered eco-advice
- Predictive analytics
- Benchmarking and comparisons
- User challenges and gamification
"""

from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, validator
from typing import Optional, List, Dict, Any, Tuple
import os
from datetime import datetime, timedelta, timezone
import json
import random
import math
import time
import hashlib
import hmac
import secrets
from pathlib import Path
from database import (
    DuplicateEmailError,
    clear_eco_snap_photo,
    complete_password_reset,
    create_password_reset_otp,
    create_user,
    db_backend_name,
    db_ping,
    get_admin_overview,
    get_full_user_state,
    get_leaderboard_rows,
    get_user_by_email,
    get_user_by_id,
    init_db,
    record_user_login,
    replace_user_goals,
    save_chat_message,
    save_eco_snap,
    save_impact_record,
    save_offset_pledge,
    upload_image_to_supabase,
    upsert_user_progress,
    upsert_whatif_plan,
    verify_password_reset_otp,
)
from email_service import send_otp_email
from murf_service import generate_speech
from ai_service import ask_ai_advisor, transcribe_audio, verify_ecosnap_image, scan_electricity_bill

app = FastAPI(
    title="GreenPulse AI API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json"
)

# Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request: Request, call_next) -> JSONResponse:
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(self), camera=(self)"
    return response

# Rate Limiting Middleware (Simple implementation)
request_counts = {}

@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next) -> JSONResponse:
    client_ip = request.client.host
    current_time = time.time()
    
    # Clean old entries
    request_counts[client_ip] = [
        timestamp for timestamp in request_counts.get(client_ip, [])
        if current_time - timestamp < 60  # 1 minute window
    ]
    
    # Check rate limit (100 requests per minute)
    if len(request_counts.get(client_ip, [])) >= 100:
        return JSONResponse(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            content={"detail": "Rate limit exceeded. Please try again later."}
        )
    
    # Add current request
    request_counts.setdefault(client_ip, []).append(current_time)
    
    response = await call_next(request)
    return response

# CORS middleware - Allow all Vercel domains
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "https://greenpulse-platform.vercel.app",
        "https://greenpulse-platform-*.vercel.app",
        "https://*.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models
class ImpactCalculation(BaseModel):
    carMiles: Optional[float] = 0
    publicTransport: Optional[float] = 0
    flights: Optional[float] = 0
    electricity: Optional[float] = 0
    heating: Optional[float] = 0
    showerMinutes: Optional[float] = 0
    laundry: Optional[float] = 0
    diet: str = "mixed"
    recycling: str = "sometimes"
    billAmountInr: Optional[float] = 0
    details: Optional[Dict[str, Any]] = None

class ImpactResult(BaseModel):
    carbon: float
    water: float
    score: float
    rating: str
    recommendations: List[str]

class AIQuery(BaseModel):
    message: str
    userId: Optional[str] = None
    language: Optional[str] = "en"
    history: Optional[List[Dict[str, str]]] = None
    topicMode: Optional[str] = None
    userContext: Optional[Dict[str, Any]] = None

class VoiceSpeakRequest(BaseModel):
    text: str
    language: Optional[str] = "en"

class VoiceTranscribeRequest(BaseModel):
    audio: str
    mimeType: Optional[str] = "audio/webm"
    language: Optional[str] = "en"

class EcoSnapVerifyRequest(BaseModel):
    image: str
    dimension: Optional[str] = "auto"
    mimeType: Optional[str] = "image/jpeg"

class BillScanRequest(BaseModel):
    image: str
    mimeType: Optional[str] = "image/jpeg"

class PredictionRequest(BaseModel):
    historicalData: List[dict]
    userId: Optional[str] = None

class BenchmarkRequest(BaseModel):
    carbon: float
    water: float
    score: float

class PredictionRequest(BaseModel):
    historicalData: List[Dict]
    targetMonths: int = Field(default=3, ge=1, le=12)

class ComparisonRequest(BaseModel):
    carbon: float
    water: float
    region: str = "global"

class NotificationSettings(BaseModel):
    userId: str
    emailNotifications: bool = True
    pushNotifications: bool = True
    weeklyReports: bool = True

class AuthRegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=6, max_length=128)

class AuthLoginRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=1, max_length=128)

class ForgotPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=150)

class VerifyOtpRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=150)
    otp: str = Field(..., min_length=6, max_length=6)

class ResetPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=150)
    otp: str = Field(..., min_length=6, max_length=6)
    newPassword: str = Field(..., min_length=6, max_length=128)

class ProgressUpdateRequest(BaseModel):
    streakCount: int = Field(default=0, ge=0)
    streakToday: bool = False
    streakFreeze: int = Field(default=1, ge=0)
    ecoPoints: int = Field(default=0, ge=0)
    squadName: str = "Campus GreenSquad"
    newSnap: Optional[Dict[str, Any]] = None

class GoalItem(BaseModel):
    id: Optional[Any] = None
    title: str = Field(..., min_length=1, max_length=160)
    current: float = 0
    target: float = 100
    completed: bool = False

class GoalsUpdateRequest(BaseModel):
    goals: List[GoalItem]

class WhatIfUpdateRequest(BaseModel):
    plan: Dict[str, Any]

class OffsetPledgeRequest(BaseModel):
    projectNames: str = Field(..., min_length=2, max_length=300)
    tonsOffset: float = Field(..., gt=0, le=500)
    amountInr: float = Field(default=0, ge=0)
    mode: str = "verified-pledge"
    pointsSpent: int = Field(default=0, ge=0)

AUTH_TOKEN_SECRET = os.getenv("AUTH_TOKEN_SECRET", "greenpulse-local-auth-secret-change-in-prod")
init_db()

def _hash_password(password: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt.encode("utf-8"), 120000).hex()

def _hash_otp(email: str, otp: str) -> str:
    return hmac.new(
        AUTH_TOKEN_SECRET.encode("utf-8"),
        f"{email}:{otp}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

def _create_auth_token(user_id: int, email: str) -> str:
    payload = f"{user_id}:{email}:{int(time.time())}"
    sig = hmac.new(AUTH_TOKEN_SECRET.encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{payload}:{sig}"

def _verify_auth_token(token: str) -> Optional[Tuple[int, str]]:
    try:
        parts = token.split(":")
        if len(parts) != 4:
            return None
        uid_str, email, ts_str, sig = parts
        payload = f"{uid_str}:{email}:{ts_str}"
        expected = hmac.new(AUTH_TOKEN_SECRET.encode("utf-8"), payload.encode("utf-8"), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        return int(uid_str), email
    except Exception:
        return None

# In-memory storage for advanced features (replace with database in production)
user_goals = {}
user_notifications = {}
carbon_insights_cache = {}

@app.get("/")
def read_root() -> Dict[str, Any]:
    return {
        "message": "Welcome to GreenPulse AI API",
        "version": "1.0.0",
        "status": "active",
        "endpoints": {
            "calculate": "/api/calculate-impact",
            "ai-advisor": "/api/ai-advisor",
            "challenges": "/api/challenges",
            "dashboard": "/api/dashboard/{user_id}",
            "predictions": "/api/predict-impact",
            "benchmark": "/api/benchmark",
            "analytics": "/api/analytics"
        }
    }

def _get_optional_auth_user(request: Request) -> Optional[Tuple[int, str]]:
    """Extract and verify Bearer auth token if present; return (user_id, email) or None."""
    auth_header = request.headers.get("authorization", "")
    token = auth_header.replace("Bearer ", "").strip() if auth_header.startswith("Bearer ") else ""
    if not token:
        return None
    return _verify_auth_token(token)

def _require_auth_user(request: Request) -> Tuple[int, str]:
    """Require a valid Bearer token or raise HTTP 401."""
    verified = _get_optional_auth_user(request)
    if not verified:
        raise HTTPException(status_code=401, detail="Session expired or invalid. Please sign in again.")
    return verified

@app.get("/health")
def health_check() -> Dict[str, Any]:
    """Health check endpoint for monitoring and database keepalive"""
    return {
        "status": "healthy",
        "database": db_backend_name(),
        "db_connected": db_ping(),
        "timestamp": datetime.now().isoformat()
    }

@app.get("/api/test")
def test_api() -> Dict[str, str]:
    """Test endpoint to verify API is working"""
    return {
        "status": "success",
        "message": "API is working correctly!",
        "timestamp": datetime.now().isoformat()
    }

@app.post("/api/auth/register")
def register_user(req: AuthRegisterRequest) -> Dict[str, Any]:
    """Create a new GreenPulse account with salted PBKDF2 password hash"""
    clean_email = req.email.strip().lower()
    clean_name = req.name.strip()
    if "@" not in clean_email or "." not in clean_email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")
    if len(clean_name) < 2:
        raise HTTPException(status_code=400, detail="Full name must be at least 2 characters.")

    salt = secrets.token_hex(16)
    pw_hash = _hash_password(req.password, salt)

    try:
        user = create_user(clean_name, clean_email, pw_hash, salt)
    except DuplicateEmailError:
        raise HTTPException(status_code=400, detail="An account with this email already exists. Please sign in.")

    token = _create_auth_token(int(user["id"]), clean_email)
    return {"user": user, "token": token}

@app.post("/api/auth/login")
def login_user(req: AuthLoginRequest) -> Dict[str, Any]:
    """Authenticate an existing GreenPulse user and update login audit columns"""
    clean_email = req.email.strip().lower()
    row = get_user_by_email(clean_email)
    if not row:
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    candidate_hash = _hash_password(req.password, row["salt"])
    if not hmac.compare_digest(candidate_hash, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    user_id = int(row["id"])
    record_user_login(user_id)
    token = _create_auth_token(user_id, row["email"])
    return {
        "user": {"id": str(user_id), "name": row["name"], "email": row["email"]},
        "token": token,
    }

@app.get("/api/auth/me")
def get_current_user(request: Request) -> Dict[str, Any]:
    """Verify session token and return authenticated user profile"""
    user_id, email = _require_auth_user(request)
    user = get_user_by_id(user_id, email)
    if not user:
        raise HTTPException(status_code=401, detail="Account not found.")
    return {"user": user}

@app.post("/api/auth/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, request: Request) -> Dict[str, Any]:
    """Generate a 6-digit OTP and send it to the user's registered email address."""
    clean_email = payload.email.strip().lower()
    user = get_user_by_email(clean_email)
    if not user:
        raise HTTPException(status_code=404, detail="No registered account found with that email address.")

    otp = f"{secrets.randbelow(900000) + 100000}"
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()
    create_password_reset_otp(int(user["id"]), clean_email, _hash_otp(clean_email, otp), expires_at)

    mail_result = send_otp_email(clean_email, otp, user.get("name", ""))
    if mail_result.get("sent"):
        return {
            "status": "sent",
            "provider": mail_result.get("provider"),
            "message": f"6-digit OTP sent to {clean_email}. Check your inbox (valid for 10 minutes).",
        }

    client_host = request.client.host if request.client else ""
    is_local_debug = (
        os.getenv("DEBUG", "").strip().lower() == "true"
        and client_host in ("127.0.0.1", "::1", "localhost", "testclient")
    )
    if is_local_debug and mail_result.get("provider") == "none":
        return {
            "status": "dev_fallback",
            "provider": "local-preview",
            "message": "Email SMTP is not configured in backend/.env yet — use the local preview OTP below (add SMTP_USER & SMTP_PASS for real email delivery).",
            "devOtp": otp,
        }

    raise HTTPException(
        status_code=503,
        detail=f"Unable to send OTP email ({mail_result.get('error', 'SMTP not configured')}).",
    )

@app.post("/api/auth/verify-otp")
def verify_reset_otp(payload: VerifyOtpRequest) -> Dict[str, Any]:
    """Verify whether the provided 6-digit OTP matches and is still valid."""
    clean_email = payload.email.strip().lower()
    clean_otp = payload.otp.strip()
    match = verify_password_reset_otp(clean_email, _hash_otp(clean_email, clean_otp))
    if not match:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP. Please request a new code.")
    return {"valid": True}

@app.post("/api/auth/reset-password")
def reset_password(payload: ResetPasswordRequest) -> Dict[str, Any]:
    """Reset the user's password after verifying their 6-digit email OTP."""
    clean_email = payload.email.strip().lower()
    clean_otp = payload.otp.strip()
    if len(payload.newPassword.strip()) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters long.")

    new_salt = secrets.token_hex(16)
    new_hash = _hash_password(payload.newPassword, new_salt)
    ok = complete_password_reset(clean_email, _hash_otp(clean_email, clean_otp), new_hash, new_salt)
    if not ok:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP. Please request a new code.")

    return {
        "status": "reset_ok",
        "message": "Password reset successfully! You can now sign in with your new password.",
    }

@app.get("/api/user/state")
def get_user_state(request: Request) -> Dict[str, Any]:
    """Load persisted impact history, EcoSnap streak/points, goals, and What-If plan for the signed-in user."""
    user_id, email = _require_auth_user(request)
    return get_full_user_state(user_id, email)

@app.post("/api/user/progress")
def save_user_progress(payload: ProgressUpdateRequest, request: Request) -> Dict[str, Any]:
    """Save streak count, EcoPoints, GreenSquad name, and optional EcoSnap proof to database."""
    user_id, email = _require_auth_user(request)
    progress = upsert_user_progress(
        user_id=user_id,
        user_email=email,
        streak_count=payload.streakCount,
        streak_today=payload.streakToday,
        streak_freeze=payload.streakFreeze,
        eco_points=payload.ecoPoints,
        squad_name=payload.squadName,
    )
    snap_id = None
    image_url = None
    if payload.newSnap:
        snap = payload.newSnap
        raw_img = snap.get("image")
        if isinstance(raw_img, str) and raw_img:
            image_url = upload_image_to_supabase(raw_img, folder="ecosnaps", user_email=email)
        snap_id = save_eco_snap(
            user_id=user_id,
            user_email=email,
            day_number=int(snap.get("day") or payload.streakCount or 1),
            dimension=str(snap.get("dimension") or "Habit Proof"),
            habit_caption=str(snap.get("caption") or ""),
            co2_saved=str(snap.get("co2Saved") or ""),
            points_earned=int(snap.get("pointsEarned") or 50),
            verified_status=str(snap.get("status") or "Verified Real Proof"),
            image_url=image_url,
        )
    return {"progress": progress, "snapId": snap_id, "imageUrl": image_url}

@app.delete("/api/user/snaps/{snap_id}/photo")
def delete_snap_photo(snap_id: int, request: Request) -> Dict[str, Any]:
    """Delete an uploaded EcoSnap photo from Supabase Storage and clear its URL in the DB."""
    user_id, _ = _require_auth_user(request)
    cleared = clear_eco_snap_photo(user_id, snap_id)
    if not cleared:
        raise HTTPException(status_code=404, detail="Snap record not found.")
    return {"deleted": True, "snapId": snap_id}

@app.put("/api/user/goals")
def save_user_goals(payload: GoalsUpdateRequest, request: Request) -> Dict[str, Any]:
    """Persist user Dashboard sustainability goals to database."""
    user_id, email = _require_auth_user(request)
    saved = replace_user_goals(user_id, email, [g.model_dump() for g in payload.goals])
    return {"goals": saved}

@app.post("/api/user/whatif")
def save_user_whatif(payload: WhatIfUpdateRequest, request: Request) -> Dict[str, Any]:
    """Persist user What-If Simulator plan to database."""
    user_id, email = _require_auth_user(request)
    saved = upsert_whatif_plan(user_id, email, payload.plan)
    return {"whatifPlan": saved}

@app.post("/api/user/offsets")
def create_offset_pledge(payload: OffsetPledgeRequest, request: Request) -> Dict[str, Any]:
    """Record a verified Carbon Offset pledge or free EcoPoints redemption for the logged-in user."""
    user_id, email = _require_auth_user(request)
    cert_code = f"GP-OFF-{int(time.time()) % 1000000}-{secrets.token_hex(2).upper()}"
    try:
        pledge = save_offset_pledge(
            user_id=user_id,
            user_email=email,
            certificate_code=cert_code,
            project_names=payload.projectNames.strip(),
            tons_offset=round(payload.tonsOffset, 3),
            amount_inr=round(payload.amountInr, 2),
            mode=payload.mode,
            points_spent=payload.pointsSpent if payload.mode == "ecopoints-redeem" else 0,
        )
    except ValueError as err:
        raise HTTPException(status_code=400, detail=str(err))
    return {"pledge": pledge, "remainingEcoPoints": pledge.get("remainingEcoPoints")}

@app.get("/api/leaderboard")
def get_community_leaderboard() -> Dict[str, Any]:
    """Return top GreenSquad leaderboard aggregated from database progress."""
    return {"squads": get_leaderboard_rows(limit=10)}

@app.get("/api/admin/overview")
def admin_overview(request: Request) -> Dict[str, Any]:
    """View registered user accounts, login counts, timestamps, and activity summary."""
    admin_key = (os.getenv("ADMIN_API_KEY") or "").strip()
    admin_emails = {
        e.strip().lower() for e in (os.getenv("ADMIN_EMAILS") or "").split(",") if e.strip()
    }
    header_key = (request.headers.get("x-admin-key") or "").strip()

    authorized = bool(admin_key and hmac.compare_digest(header_key, admin_key))
    if not authorized:
        auth_user = _get_optional_auth_user(request)
        if auth_user:
            uid, email = auth_user
            if email.lower() in admin_emails or (not admin_key and not admin_emails and uid == 1):
                authorized = True

    if not authorized:
        raise HTTPException(
            status_code=403,
            detail="Admin access required. Sign in as admin or pass X-Admin-Key.",
        )

    return get_admin_overview()

@app.post("/api/calculate-impact", response_model=ImpactResult)
def calculate_impact(data: ImpactCalculation, request: Request) -> ImpactResult:
    """Calculate environmental impact based on user habits"""
    
    try:
        # Carbon calculation (kg CO2 per month)
        carbon_transport = (data.carMiles or 0) * 0.4 * 4  # per month
        carbon_flights = (data.flights or 0) * 90 / 12  # annual to monthly
        carbon_electricity = (data.electricity or 0) * 0.5
        carbon_heating = (data.heating or 0) * 5.3
        
        # Diet impact
        diet_factors = {
            "vegan": 1.5,
            "vegetarian": 1.7,
            "mixed": 2.5,
            "meat-heavy": 3.3
        }
        carbon_diet = diet_factors.get(data.diet, 2.5) * 30
        
        total_carbon = carbon_transport + carbon_flights + carbon_electricity + carbon_heating + carbon_diet
        
        # Water calculation (liters per month)
        water_shower = (data.showerMinutes or 0) * 9 * 30
        water_laundry = (data.laundry or 0) * 40 * 4
        water_diet = diet_factors.get(data.diet, 2.5) * 1000
        
        total_water = water_shower + water_laundry + water_diet
        
        # Score calculation (0-100, higher is better)
        carbon_penalty = min(total_carbon / 10, 50)
        water_penalty = min(total_water / 1000, 30)
        recycling_bonus = {"always": 10, "often": 7, "sometimes": 3, "rarely": 0}.get(data.recycling, 0)
        
        score = max(0, 100 - carbon_penalty - water_penalty + recycling_bonus)
        
        # Rating
        if score >= 80:
            rating = "Excellent"
        elif score >= 60:
            rating = "Good"
        elif score >= 40:
            rating = "Fair"
        else:
            rating = "Needs Improvement"
        
        # Recommendations
        recommendations = []
        if carbon_transport > 50:
            recommendations.append("Consider using public transport or carpooling to reduce transport emissions")
        if carbon_electricity > 150:
            recommendations.append("Switch to LED bulbs and energy-efficient appliances")
        if water_shower > 3000:
            recommendations.append("Reduce shower time to 5-7 minutes to save water")
        if data.diet == "meat-heavy":
            recommendations.append("Try incorporating more plant-based meals")
        if data.recycling in ["sometimes", "rarely"]:
            recommendations.append("Improve recycling habits to reduce waste")
        
        if not recommendations:
            recommendations.append("Great job! Keep up the sustainable lifestyle!")
        
        result = ImpactResult(
            carbon=round(total_carbon, 1),
            water=round(total_water, 0),
            score=round(score, 1),
            rating=rating,
            recommendations=recommendations[:3]
        )

        auth_user = _get_optional_auth_user(request)
        if auth_user:
            uid, uemail = auth_user
            save_impact_record(
                user_id=uid,
                user_email=uemail,
                carbon=result.carbon,
                water=result.water,
                score=result.score,
                rating=result.rating,
                electricity_kwh=data.electricity or 0,
                bill_amount_inr=data.billAmountInr or 0,
                details=data.details or {
                    "carMiles": data.carMiles,
                    "publicTransport": data.publicTransport,
                    "flights": data.flights,
                    "diet": data.diet,
                    "recycling": data.recycling,
                },
            )

        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Calculation error: {str(e)}")

@app.post("/api/ai-advisor")
async def ai_advisor(query: AIQuery, request: Request) -> Dict[str, Any]:
    """AI-powered eco advisor with dynamic LLM (Gemini) + contextual fallback"""
    auth_user = _get_optional_auth_user(request)
    ai_result = await ask_ai_advisor(
        query.message,
        query.language or "en",
        history=query.history,
        topic_mode=query.topicMode,
        user_context=query.userContext,
    )
    if ai_result.get("content"):
        if auth_user:
            save_chat_message(
                user_id=auth_user[0],
                user_email=auth_user[1],
                language=query.language or "en",
                user_message=query.message,
                ai_response=ai_result["content"],
                source=str(ai_result.get("source") or "gemini"),
            )
        return {
            "message": ai_result["content"],
            "tips": ["Ask follow-up questions", "Save money on bills", "Track daily streak"],
            "impact": "Dynamic AI EcoAdvice",
            "source": ai_result.get("source"),
            "language": ai_result.get("language")
        }
    
    message = query.message.lower()
    
    # Contextual rule-based fallback when no LLM key is configured
    if "carbon" in message or "footprint" in message:
        response = {
            "message": "To reduce your carbon footprint:\n\n1. 🚲 Switch to cycling or public transport\n2. 💡 Use LED bulbs and energy-efficient appliances\n3. 🌱 Eat more plant-based meals\n4. ♻️ Recycle and compost\n5. 🏠 Improve home insulation",
            "tips": ["Use renewable energy", "Fly less", "Buy local produce"],
            "impact": "These changes can reduce emissions by 30-40%"
        }
    elif "water" in message:
        response = {
            "message": "Water conservation tips:\n\n1. 🚿 Take shorter showers (5-7 min)\n2. 🚰 Fix leaky faucets\n3. 🌱 Use drought-resistant plants\n4. 🍽️ Run dishwasher only when full\n5. 💧 Collect rainwater",
            "tips": ["Install low-flow fixtures", "Reuse greywater", "Water plants in evening"],
            "impact": "Save up to 500L per week"
        }
    else:
        response = {
            "message": "I am the GreenPulse EcoAdvisor, focused strictly on sustainability, cutting electricity and fuel bills, carbon footprints, water saving, and GreenPulse features. Please ask an eco-friendly or GreenPulse question!",
            "tips": ["Ask how to cut AC bills", "Ask about the 100-day plant streak", "Check your Calculator score"],
            "impact": "GreenPulse Sustainability Scope Only"
        }

    if auth_user:
        save_chat_message(
            user_id=auth_user[0],
            user_email=auth_user[1],
            language=query.language or "en",
            user_message=query.message,
            ai_response=response["message"],
            source="fallback",
        )
    
    return response

@app.post("/api/voice/speak")
async def voice_speak(request: VoiceSpeakRequest) -> Dict[str, Any]:
    """Generate speech audio for EcoAdvisor using Murf AI (supports English and Telugu)"""
    result = await generate_speech(request.text, request.language or "en")
    if not result.get("audioFile"):
        raise HTTPException(
            status_code=500,
            detail=result.get("error", "Speech generation failed")
        )
    return result

@app.post("/api/voice/transcribe")
async def voice_transcribe(request: VoiceTranscribeRequest) -> Dict[str, Any]:
    """Transcribe browser-recorded audio using Gemini multimodal STT (Telugu and English)"""
    result = await transcribe_audio(
        request.audio,
        request.mimeType or "audio/webm",
        request.language or "en"
    )
    if result.get("error") and not result.get("transcript"):
        raise HTTPException(
            status_code=500,
            detail=result.get("error", "Transcription failed")
        )
    return result

@app.post("/api/ecosnap/verify")
async def ecosnap_verify(request: EcoSnapVerifyRequest) -> Dict[str, Any]:
    """Verify EcoSnap camera/photo image using Gemini Vision object detection"""
    return await verify_ecosnap_image(
        request.image,
        request.dimension or "auto",
        request.mimeType or "image/jpeg"
    )

@app.post("/api/bill/scan")
async def bill_scan(bill_req: BillScanRequest, request: Request) -> Dict[str, Any]:
    """Extract kWh units, amount, and rupee-saving plan from an electricity bill photo"""
    result = await scan_electricity_bill(
        bill_req.image,
        bill_req.mimeType or "image/jpeg"
    )
    auth_user = _get_optional_auth_user(request)
    if auth_user and bill_req.image:
        image_url = upload_image_to_supabase(
            bill_req.image,
            mime_type=bill_req.mimeType or "image/jpeg",
            folder="bills",
            user_email=auth_user[1],
        )
        if image_url:
            result["billImageUrl"] = image_url
    return result

@app.get("/api/challenges")
def get_challenges() -> Dict[str, List[Dict[str, Any]]]:
    """Get available eco challenges"""
    return {
        "active": [
            {
                "id": 1,
                "title": "Plastic-Free Week",
                "description": "Avoid single-use plastics for 7 days",
                "progress": 0,
                "goal": 7,
                "points": 250,
                "participants": 1250
            },
            {
                "id": 2,
                "title": "Zero Food Waste",
                "description": "Compost and reduce food waste",
                "progress": 0,
                "goal": 10,
                "points": 300,
                "participants": 890
            }
        ],
        "completed": []
    }

@app.get("/api/dashboard/{user_id}")
def get_dashboard(user_id: str) -> Dict[str, Any]:
    """Get user dashboard data"""
    return {
        "monthlyData": [
            {"month": "Jan", "carbon": 320, "water": 4200, "score": 65},
            {"month": "Feb", "carbon": 280, "water": 3900, "score": 72},
            {"month": "Mar", "carbon": 250, "water": 3600, "score": 78},
            {"month": "Apr", "carbon": 220, "water": 3300, "score": 82},
            {"month": "May", "carbon": 200, "water": 3000, "score": 85},
            {"month": "Jun", "carbon": 180, "water": 2800, "score": 88}
        ],
        "currentStats": {
            "carbon": 180,
            "water": 2800,
            "score": 88,
            "points": 1250
        },
        "badges": [
            {"name": "Eco Starter", "unlocked": True},
            {"name": "Water Saver", "unlocked": True},
            {"name": "Green Warrior", "unlocked": True},
            {"name": "Carbon Cutter", "unlocked": False},
            {"name": "Planet Hero", "unlocked": False}
        ]
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

# Advanced prediction endpoint using linear regression
@app.post("/api/predict-impact")
def predict_impact(data: PredictionRequest) -> Dict[str, Any]:
    """
    Predict future carbon footprint using machine learning algorithms
    Uses linear regression with trend analysis
    """
    try:
        historical = data.historicalData
        if not historical or len(historical) < 3:
            raise HTTPException(status_code=400, detail="Insufficient historical data")
        
        # Extract carbon values
        carbon_values = [entry.get('carbon', 0) for entry in historical]
        n = len(carbon_values)
        
        # Calculate linear regression
        x_values = list(range(n))
        sum_x = sum(x_values)
        sum_y = sum(carbon_values)
        sum_xy = sum(x * y for x, y in zip(x_values, carbon_values))
        sum_xx = sum(x * x for x in x_values)
        
        # Regression coefficients
        slope = (n * sum_xy - sum_x * sum_y) / (n * sum_xx - sum_x * sum_x)
        intercept = (sum_y - slope * sum_x) / n
        
        # Predict next 6 months
        predictions = []
        months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        
        for i in range(6):
            x = n + i
            predicted_carbon = slope * x + intercept
            
            # Apply improvement factor (5% reduction per month)
            improvement_factor = 0.95 ** (i + 1)
            predicted_carbon *= improvement_factor
            
            # Ensure realistic bounds
            predicted_carbon = max(100, min(500, predicted_carbon))
            
            # Calculate predicted score
            last_score = historical[-1].get('score', 70)
            score_improvement = (carbon_values[-1] - predicted_carbon) / 10
            predicted_score = min(100, max(0, last_score + score_improvement))
            
            predictions.append({
                "month": months[i] if i < len(months) else f"Month+{i+1}",
                "carbon": round(predicted_carbon, 1),
                "score": round(predicted_score, 1),
                "confidence": round(85 - (i * 5), 1)  # Confidence decreases over time
            })
        
        # Calculate savings
        current_carbon = carbon_values[-1]
        future_carbon = predictions[-1]["carbon"]
        total_savings = current_carbon - future_carbon
        percentage_reduction = (total_savings / current_carbon) * 100
        
        return {
            "predictions": predictions,
            "insights": {
                "totalSavings": round(total_savings, 1),
                "percentageReduction": round(percentage_reduction, 1),
                "trend": "improving" if slope < 0 else "stable" if abs(slope) < 1 else "concerning",
                "recommendedActions": [
                    "Continue reducing car usage",
                    "Switch to renewable energy sources",
                    "Adopt plant-based diet options"
                ] if slope >= 0 else ["Keep up the great work!"]
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")

# Benchmark comparison endpoint
@app.post("/api/benchmark")
def get_benchmark(data: BenchmarkRequest) -> Dict[str, Any]:
    """
    Compare user's metrics against global, national, and efficient household averages
    """
    try:
        # Global and regional averages (kg CO2/month)
        benchmarks = {
            "global": {
                "carbon": 350,
                "water": 4500,
                "score": 60
            },
            "national": {
                "carbon": 310,
                "water": 4200,
                "score": 65
            },
            "efficient": {
                "carbon": 150,
                "water": 2500,
                "score": 85
            }
        }
        
        comparisons = {}
        for key, benchmark in benchmarks.items():
            carbon_diff = ((data.carbon - benchmark["carbon"]) / benchmark["carbon"]) * 100
            water_diff = ((data.water - benchmark["water"]) / benchmark["water"]) * 100
            score_diff = data.score - benchmark["score"]
            
            comparisons[key] = {
                "carbonDifference": round(carbon_diff, 1),
                "waterDifference": round(water_diff, 1),
                "scoreDifference": round(score_diff, 1),
                "rating": "better" if carbon_diff < 0 else "worse"
            }
        
        # Overall ranking
        if data.carbon < benchmarks["efficient"]["carbon"]:
            rank = "Top 10%"
            message = "Excellent! You're among the most eco-friendly users."
        elif data.carbon < benchmarks["national"]["carbon"]:
            rank = "Top 30%"
            message = "Great job! You're better than the national average."
        elif data.carbon < benchmarks["global"]["carbon"]:
            rank = "Top 50%"
            message = "Good progress! You're better than the global average."
        else:
            rank = "Bottom 50%"
            message = "There's room for improvement. Let's work on reducing your footprint."
        
        return {
            "comparisons": comparisons,
            "ranking": {
                "percentile": rank,
                "message": message,
                "treesEquivalent": round(data.carbon / 21, 1),  # Average tree absorbs 21kg CO2/year
                "householdsEquivalent": round(data.carbon / 250, 2)
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Benchmark error: {str(e)}")

# Analytics endpoint with advanced metrics
@app.get("/api/analytics")
def get_analytics() -> Dict[str, Any]:
    """
    Get platform-wide analytics and statistics
    """
    return {
        "platformStats": {
            "totalUsers": 15420,
            "totalCarbonSaved": 234567,  # kg CO2
            "averageScore": 72.5,
            "activeChallenges": 12,
            "challengesCompleted": 8934
        },
        "topPerformers": [
            {"name": "Anonymous User", "score": 95, "carbonSaved": 450},
            {"name": "Eco Warrior", "score": 92, "carbonSaved": 420},
            {"name": "Green Hero", "score": 89, "carbonSaved": 380}
        ],
        "trending": {
            "mostPopularChallenge": "Plastic-Free Week",
            "averageReduction": "15%",
            "topCategory": "Transportation"
        }
    }

# Enhanced AI advisor with context awareness
@app.post("/api/ai-advisor-advanced")
def ai_advisor_advanced(query: AIQuery) -> Dict[str, Any]:
    """
    Advanced AI advisor with contextual responses and personalized recommendations
    """
    message = query.message.lower()
    
    # Analyze user intent
    intents = {
        "reduction": ["reduce", "lower", "decrease", "cut", "minimize"],
        "tips": ["tips", "advice", "suggestion", "help", "how"],
        "comparison": ["compare", "benchmark", "average", "others"],
        "specific": ["transport", "energy", "water", "food", "diet", "waste"]
    }
    
    detected_intent = "general"
    for intent, keywords in intents.items():
        if any(keyword in message for keyword in keywords):
            detected_intent = intent
            break
    
    # Context-aware responses
    responses = {
        "reduction": {
            "message": "🎯 Personalized Reduction Strategy:\n\n1. **Quick Wins (0-30 days)**\n   • Switch to LED bulbs (save 15kg CO₂/month)\n   • Use reusable bags & bottles\n   • Reduce shower time by 2 minutes\n\n2. **Medium Impact (1-3 months)**\n   • Public transport 2x/week (save 40kg CO₂/month)\n   • Plant-based meals 3x/week\n   • Improve home insulation\n\n3. **Long-term Changes (3+ months)**\n   • Install solar panels\n   • Switch to electric vehicle\n   • Home energy audit",
            "estimatedSavings": "120-180 kg CO₂/month",
            "difficulty": "Medium"
        },
        "tips": {
            "message": "💡 Smart Sustainability Tips:\n\n**Transportation** 🚲\n• Bike/walk for trips < 2 miles\n• Carpool or use public transit\n• Combine errands to reduce trips\n\n**Energy** ⚡\n• Unplug devices when not in use\n• Use programmable thermostat\n• Air dry clothes when possible\n\n**Food** 🍽️\n• Buy local & seasonal produce\n• Reduce food waste by 50%\n• Try 'Meatless Mondays'\n\n**Water** 💧\n• Fix leaks immediately\n• Install low-flow fixtures\n• Collect rainwater for plants",
            "estimatedSavings": "80-120 kg CO₂/month",
            "difficulty": "Easy"
        },
        "comparison": {
            "message": "📊 How You Stack Up:\n\n**Global Average**: 350 kg CO₂/month\n**Your Target**: Below 200 kg CO₂/month\n\n**What this means**:\n• You could save equivalent to 7 trees/year\n• Reduce carbon by ~40%\n• Join top 20% of users\n\n**Action Items**:\n1. Track daily habits consistently\n2. Set weekly reduction goals\n3. Join community challenges",
            "estimatedSavings": "Variable",
            "difficulty": "Medium"
        },
        "general": {
            "message": "🤖 GreenPulse AI Assistant:\n\nI can help you with:\n\n• **Carbon Reduction** - Personalized strategies\n• **Smart Tips** - Quick & effective actions\n• **Benchmarking** - Compare your performance\n• **Category-Specific** - Transport, energy, diet, etc.\n\nAsk me anything about reducing your environmental impact!",
            "estimatedSavings": "Start tracking to see estimates",
            "difficulty": "All levels"
        }
    }
    
    response = responses.get(detected_intent, responses["general"])
    
    return {
        **response,
        "intent": detected_intent,
        "timestamp": datetime.now().isoformat(),
        "followUp": "Would you like specific recommendations for any category?"
    }
