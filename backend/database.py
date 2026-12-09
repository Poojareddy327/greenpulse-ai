"""
GreenPulse AI Database Layer
Supports Supabase PostgreSQL (via DATABASE_URL) in production and
automatic local SQLite (backend/greenpulse.db) fallback for local dev/tests.
"""

from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Tuple
import base64
import json
import os
import secrets
import sqlite3

from dotenv import load_dotenv
import httpx

try:
    import psycopg2
    import psycopg2.extras
    import psycopg2.pool
except ImportError:
    psycopg2 = None

_PG_POOL = None
_PG_POOL_URL = None

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

SQLITE_DB_PATH = BASE_DIR / "greenpulse.db"
PLACEHOLDER_PG_URL = "postgresql://user:password@localhost:5432/greenpulse"


def _resolve_database_url() -> Optional[str]:
    """Return a valid Postgres DATABASE_URL when configured, else None for SQLite."""
    if os.getenv("GREENPULSE_FORCE_SQLITE") == "1":
        return None
    raw = (os.getenv("DATABASE_URL") or "").strip()
    if not raw or raw == PLACEHOLDER_PG_URL:
        return None
    if raw.startswith("postgres://"):
        raw = "postgresql://" + raw[len("postgres://") :]
    if not raw.startswith("postgresql://"):
        return None
    if "localhost" not in raw and "127.0.0.1" not in raw and "sslmode=" not in raw:
        sep = "&" if "?" in raw else "?"
        raw = f"{raw}{sep}sslmode=require"
    return raw


def is_postgres() -> bool:
    """Return True when active connection targets PostgreSQL (Supabase/Neon/Postgres)."""
    return _resolve_database_url() is not None and psycopg2 is not None


def db_backend_name() -> str:
    """Human-readable active database backend identifier."""
    return "postgresql (supabase)" if is_postgres() else "sqlite"


def _get_pg_pool(pg_url: str):
    """Lazily initialize or return the shared PostgreSQL connection pool."""
    global _PG_POOL, _PG_POOL_URL
    if _PG_POOL is not None and _PG_POOL_URL == pg_url and not _PG_POOL.closed:
        return _PG_POOL
    if _PG_POOL is not None and not _PG_POOL.closed:
        _PG_POOL.closeall()
    _PG_POOL = psycopg2.pool.ThreadedConnectionPool(
        minconn=1,
        maxconn=5,
        dsn=pg_url,
        connect_timeout=10,
    )
    _PG_POOL_URL = pg_url
    return _PG_POOL


@contextmanager
def get_connection():
    """Yield an active DB connection (pooled for Postgres) and commit/rollback safely."""
    pg_url = _resolve_database_url()
    if pg_url and psycopg2 is not None:
        pool = _get_pg_pool(pg_url)
        conn = pool.getconn()
        # Verify pooled socket is still open; replace if Supabase idle-closed it
        if conn.closed:
            pool.putconn(conn, close=True)
            conn = pool.getconn()
        discard = False
        try:
            yield conn
            conn.commit()
        except psycopg2.OperationalError:
            discard = True
            raise
        except Exception:
            if not conn.closed:
                conn.rollback()
            raise
        finally:
            pool.putconn(conn, close=discard or bool(conn.closed))
    else:
        conn = sqlite3.connect(SQLITE_DB_PATH)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()


def _adapt_sql(sql: str) -> str:
    """Convert SQLite '?' positional placeholders to psycopg2 '%s' when using Postgres."""
    return sql.replace("?", "%s") if is_postgres() else sql


def _execute(
    conn: Any,
    sql: str,
    params: Tuple[Any, ...] = (),
    fetchone: bool = False,
    fetchall: bool = False,
) -> Any:
    """Execute a parameterized query uniformly across SQLite and PostgreSQL."""
    adapted = _adapt_sql(sql)
    if is_postgres():
        with conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor) as cur:
            cur.execute(adapted, params)
            if fetchone:
                row = cur.fetchone()
                return dict(row) if row else None
            if fetchall:
                return [dict(r) for r in cur.fetchall()]
            return cur.rowcount
    else:
        cur = conn.cursor()
        cur.execute(adapted, params)
        if fetchone:
            row = cur.fetchone()
            return dict(row) if row else None
        if fetchall:
            return [dict(r) for r in cur.fetchall()]
        return cur.lastrowid


def _insert_returning_id(conn: Any, sql: str, params: Tuple[Any, ...]) -> int:
    """Insert a row and return its generated integer primary key."""
    if is_postgres():
        adapted = _adapt_sql(sql).rstrip().rstrip(";") + " RETURNING id"
        with conn.cursor() as cur:
            cur.execute(adapted, params)
            return int(cur.fetchone()[0])
    cur = conn.cursor()
    cur.execute(sql, params)
    return int(cur.lastrowid)


def _ensure_sqlite_column(conn: Any, table: str, column: str, col_def: str) -> None:
    """Safely add a column to an existing SQLite table if missing."""
    cur = conn.cursor()
    cur.execute(f"PRAGMA table_info({table})")
    existing = {row[1] for row in cur.fetchall()}
    if column not in existing:
        cur.execute(f"ALTER TABLE {table} ADD COLUMN {column} {col_def}")


def init_db() -> None:
    """Create all GreenPulse tables cleanly in SQLite or Supabase PostgreSQL."""
    pg = is_postgres()
    pk = "SERIAL PRIMARY KEY" if pg else "INTEGER PRIMARY KEY AUTOINCREMENT"
    real = "DOUBLE PRECISION" if pg else "REAL"

    ddl_statements = [
        f"""
        CREATE TABLE IF NOT EXISTS users (
            id {pk},
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            salt TEXT NOT NULL,
            login_count INTEGER NOT NULL DEFAULT 1,
            last_login_at TEXT,
            created_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS impact_records (
            id {pk},
            user_id INTEGER,
            user_email TEXT,
            carbon {real} NOT NULL,
            water {real} NOT NULL,
            score {real} NOT NULL,
            rating TEXT,
            electricity_kwh {real} DEFAULT 0,
            bill_amount_inr {real} DEFAULT 0,
            details_json TEXT,
            created_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS user_progress (
            id {pk},
            user_id INTEGER UNIQUE,
            user_email TEXT UNIQUE NOT NULL,
            streak_count INTEGER DEFAULT 0,
            streak_today INTEGER DEFAULT 0,
            streak_freeze INTEGER DEFAULT 1,
            eco_points INTEGER DEFAULT 0,
            squad_name TEXT DEFAULT 'Campus GreenSquad',
            updated_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS eco_snaps (
            id {pk},
            user_id INTEGER,
            user_email TEXT,
            day_number INTEGER DEFAULT 1,
            dimension TEXT NOT NULL,
            habit_caption TEXT,
            co2_saved TEXT,
            points_earned INTEGER DEFAULT 0,
            verified_status TEXT DEFAULT 'Verified Real Proof',
            image_url TEXT,
            created_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS user_goals (
            id {pk},
            user_id INTEGER,
            user_email TEXT NOT NULL,
            client_goal_id TEXT,
            title TEXT NOT NULL,
            current_value {real} DEFAULT 0,
            target_value {real} DEFAULT 100,
            completed INTEGER DEFAULT 0,
            updated_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS whatif_plans (
            id {pk},
            user_id INTEGER UNIQUE,
            user_email TEXT UNIQUE NOT NULL,
            projected_score {real} DEFAULT 0,
            yearly_savings_inr {real} DEFAULT 0,
            yearly_co2_cut_kg {real} DEFAULT 0,
            plan_json TEXT,
            updated_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS chat_messages (
            id {pk},
            user_id INTEGER,
            user_email TEXT,
            language TEXT DEFAULT 'en',
            user_message TEXT NOT NULL,
            ai_response TEXT NOT NULL,
            source TEXT,
            created_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS password_resets (
            id {pk},
            user_id INTEGER NOT NULL,
            email TEXT NOT NULL,
            otp_hash TEXT NOT NULL,
            expires_at TEXT NOT NULL,
            used INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        )
        """,
        f"""
        CREATE TABLE IF NOT EXISTS offset_pledges (
            id {pk},
            user_id INTEGER NOT NULL,
            user_email TEXT NOT NULL,
            certificate_code TEXT NOT NULL,
            project_names TEXT NOT NULL,
            tons_offset {real} NOT NULL,
            amount_inr {real} NOT NULL,
            mode TEXT DEFAULT 'verified-pledge',
            created_at TEXT NOT NULL
        )
        """,
    ]

    with get_connection() as conn:
        for stmt in ddl_statements:
            _execute(conn, stmt)
        if not pg:
            _ensure_sqlite_column(conn, "users", "login_count", "INTEGER NOT NULL DEFAULT 1")
            _ensure_sqlite_column(conn, "users", "last_login_at", "TEXT")
        else:
            _execute(conn, "ALTER TABLE users ADD COLUMN IF NOT EXISTS login_count INTEGER NOT NULL DEFAULT 1")
            _execute(conn, "ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TEXT")


def _utc_now_iso() -> str:
    """Return current UTC timestamp in ISO-8601 format."""
    return datetime.now(timezone.utc).isoformat()


def db_ping() -> bool:
    """Verify database connectivity cleanly (also keeps Supabase active on /health checks)."""
    try:
        with get_connection() as conn:
            row = _execute(conn, "SELECT 1 AS ok", fetchone=True)
            return bool(row and row.get("ok") == 1)
    except Exception:
        return False


# ---------------------------------------------------------------------------
# User Account Queries
# ---------------------------------------------------------------------------

class DuplicateEmailError(Exception):
    """Raised when registering an email address that already exists."""


def create_user(name: str, email: str, password_hash: str, salt: str) -> Dict[str, Any]:
    """Insert a newly registered user and initialize default progress row."""
    now = _utc_now_iso()
    try:
        with get_connection() as conn:
            user_id = _insert_returning_id(
                conn,
                "INSERT INTO users (name, email, password_hash, salt, login_count, last_login_at, created_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?)",
                (name, email, password_hash, salt, 1, now, now),
            )
            _execute(
                conn,
                "INSERT INTO user_progress (user_id, user_email, streak_count, streak_today, streak_freeze, eco_points, squad_name, updated_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (user_id, email, 0, 0, 1, 0, "Campus GreenSquad", now),
            )
    except Exception as exc:
        if isinstance(exc, sqlite3.IntegrityError) or (
            psycopg2 is not None and isinstance(exc, psycopg2.IntegrityError)
        ):
            raise DuplicateEmailError("An account with this email already exists.") from exc
        raise
    return {"id": str(user_id), "name": name, "email": email}


def get_user_by_email(email: str) -> Optional[Dict[str, Any]]:
    """Fetch full user auth record by normalized lowercase email."""
    with get_connection() as conn:
        return _execute(
            conn,
            "SELECT id, name, email, password_hash, salt, login_count, last_login_at, created_at FROM users WHERE email = ?",
            (email,),
            fetchone=True,
        )


def get_user_by_id(user_id: int, email: str) -> Optional[Dict[str, Any]]:
    """Fetch public user profile by id and email."""
    with get_connection() as conn:
        row = _execute(
            conn,
            "SELECT id, name, email, login_count, last_login_at, created_at FROM users WHERE id = ? AND email = ?",
            (user_id, email),
            fetchone=True,
        )
        if not row:
            return None
        return {
            "id": str(row["id"]),
            "name": row["name"],
            "email": row["email"],
            "loginCount": row.get("login_count", 1),
            "lastLoginAt": row.get("last_login_at"),
            "createdAt": row.get("created_at"),
        }


def record_user_login(user_id: int) -> None:
    """Update last_login_at and increment login_count on successful sign-in."""
    now = _utc_now_iso()
    with get_connection() as conn:
        _execute(
            conn,
            "UPDATE users SET login_count = COALESCE(login_count, 0) + 1, last_login_at = ? WHERE id = ?",
            (now, user_id),
        )


def create_password_reset_otp(user_id: int, email: str, otp_hash: str, expires_at: str) -> None:
    """Invalidate any prior active OTPs for email and store a fresh hashed OTP."""
    now = _utc_now_iso()
    with get_connection() as conn:
        _execute(conn, "UPDATE password_resets SET used = 1 WHERE email = ? AND used = 0", (email,))
        _execute(
            conn,
            "INSERT INTO password_resets (user_id, email, otp_hash, expires_at, used, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (user_id, email, otp_hash, expires_at, 0, now),
        )


def verify_password_reset_otp(email: str, otp_hash: str) -> Optional[Dict[str, Any]]:
    """Return latest matching unused non-expired OTP row, or None."""
    with get_connection() as conn:
        row = _execute(
            conn,
            "SELECT id, user_id, email, expires_at, used FROM password_resets "
            "WHERE email = ? AND otp_hash = ? AND used = 0 ORDER BY id DESC LIMIT 1",
            (email, otp_hash),
            fetchone=True,
        )
    if not row:
        return None
    try:
        exp_dt = datetime.fromisoformat(row["expires_at"])
        if exp_dt.tzinfo is None:
            exp_dt = exp_dt.replace(tzinfo=timezone.utc)
        if exp_dt <= datetime.now(timezone.utc):
            return None
    except Exception:
        return None
    return row


def complete_password_reset(email: str, otp_hash: str, new_password_hash: str, new_salt: str) -> bool:
    """Verify OTP validity, update user's password hash & salt, and mark OTP used."""
    match = verify_password_reset_otp(email, otp_hash)
    if not match:
        return False
    with get_connection() as conn:
        _execute(
            conn,
            "UPDATE users SET password_hash = ?, salt = ? WHERE id = ? AND email = ?",
            (new_password_hash, new_salt, int(match["user_id"]), email),
        )
        _execute(conn, "UPDATE password_resets SET used = 1 WHERE email = ?", (email,))
    return True


# ---------------------------------------------------------------------------
# Impact, Progress, EcoSnaps, Goals, What-If & Chat Persistence
# ---------------------------------------------------------------------------

def save_impact_record(
    user_id: Optional[int],
    user_email: Optional[str],
    carbon: float,
    water: float,
    score: float,
    rating: str,
    electricity_kwh: float = 0.0,
    bill_amount_inr: float = 0.0,
    details: Optional[Dict[str, Any]] = None,
) -> int:
    """Persist a carbon calculation snapshot for analytics and history."""
    now = _utc_now_iso()
    details_json = json.dumps(details or {})
    with get_connection() as conn:
        return _insert_returning_id(
            conn,
            "INSERT INTO impact_records (user_id, user_email, carbon, water, score, rating, electricity_kwh, bill_amount_inr, details_json, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (
                user_id,
                user_email,
                float(carbon),
                float(water),
                float(score),
                rating,
                float(electricity_kwh or 0),
                float(bill_amount_inr or 0),
                details_json,
                now,
            ),
        )


def get_user_impacts(user_id: int, limit: int = 20) -> List[Dict[str, Any]]:
    """Return recent saved carbon calculations for a user."""
    with get_connection() as conn:
        return _execute(
            conn,
            "SELECT id, carbon, water, score, rating, electricity_kwh, bill_amount_inr, details_json, created_at "
            "FROM impact_records WHERE user_id = ? ORDER BY id DESC LIMIT ?",
            (user_id, limit),
            fetchall=True,
        )


def upsert_user_progress(
    user_id: int,
    user_email: str,
    streak_count: int,
    streak_today: bool,
    streak_freeze: int,
    eco_points: int,
    squad_name: str,
) -> Dict[str, Any]:
    """Insert or update user's gamification streaks, points, and GreenSquad."""
    now = _utc_now_iso()
    clean_squad = (squad_name or "Campus GreenSquad").strip()[:80]
    with get_connection() as conn:
        existing = _execute(
            conn,
            "SELECT id FROM user_progress WHERE user_id = ? OR user_email = ?",
            (user_id, user_email),
            fetchone=True,
        )
        if existing:
            _execute(
                conn,
                "UPDATE user_progress SET streak_count = ?, streak_today = ?, streak_freeze = ?, eco_points = ?, squad_name = ?, updated_at = ? "
                "WHERE id = ?",
                (int(streak_count), 1 if streak_today else 0, int(streak_freeze), int(eco_points), clean_squad, now, existing["id"]),
            )
        else:
            _execute(
                conn,
                "INSERT INTO user_progress (user_id, user_email, streak_count, streak_today, streak_freeze, eco_points, squad_name, updated_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (user_id, user_email, int(streak_count), 1 if streak_today else 0, int(streak_freeze), int(eco_points), clean_squad, now),
            )
    return {
        "streakCount": int(streak_count),
        "streakToday": bool(streak_today),
        "streakFreeze": int(streak_freeze),
        "ecoPoints": int(eco_points),
        "squadName": clean_squad,
        "updatedAt": now,
    }


def get_user_progress(user_id: int, user_email: str) -> Dict[str, Any]:
    """Fetch user's streak/points/squad record or defaults."""
    with get_connection() as conn:
        row = _execute(
            conn,
            "SELECT streak_count, streak_today, streak_freeze, eco_points, squad_name, updated_at "
            "FROM user_progress WHERE user_id = ? OR user_email = ?",
            (user_id, user_email),
            fetchone=True,
        )
    if not row:
        return {
            "streakCount": 0,
            "streakToday": False,
            "streakFreeze": 1,
            "ecoPoints": 0,
            "squadName": "Campus GreenSquad",
            "updatedAt": None,
        }
    return {
        "streakCount": int(row["streak_count"] or 0),
        "streakToday": bool(row["streak_today"]),
        "streakFreeze": int(row["streak_freeze"] if row["streak_freeze"] is not None else 1),
        "ecoPoints": int(row["eco_points"] or 0),
        "squadName": row["squad_name"] or "Campus GreenSquad",
        "updatedAt": row["updated_at"],
    }


def save_eco_snap(
    user_id: Optional[int],
    user_email: Optional[str],
    day_number: int,
    dimension: str,
    habit_caption: str,
    co2_saved: str,
    points_earned: int,
    verified_status: str = "Verified Real Proof",
    image_url: Optional[str] = None,
) -> int:
    """Persist a verified EcoSnap completion event."""
    now = _utc_now_iso()
    with get_connection() as conn:
        return _insert_returning_id(
            conn,
            "INSERT INTO eco_snaps (user_id, user_email, day_number, dimension, habit_caption, co2_saved, points_earned, verified_status, image_url, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (user_id, user_email, int(day_number), dimension, habit_caption, co2_saved, int(points_earned), verified_status, image_url, now),
        )


def clear_eco_snap_photo(user_id: int, snap_id: int) -> bool:
    """Delete stored photo for a user's EcoSnap from Supabase Storage and clear image_url."""
    with get_connection() as conn:
        row = _execute(
            conn,
            "SELECT id, image_url FROM eco_snaps WHERE id = ? AND user_id = ?",
            (snap_id, user_id),
            fetchone=True,
        )
        if not row:
            return False
        image_url = row.get("image_url")
        _execute(
            conn,
            "UPDATE eco_snaps SET image_url = NULL WHERE id = ? AND user_id = ?",
            (snap_id, user_id),
        )
    if image_url:
        delete_image_from_supabase(image_url)
    return True


def get_user_snaps(user_id: int, limit: int = 30) -> List[Dict[str, Any]]:
    """Fetch a user's recent EcoSnap records."""
    with get_connection() as conn:
        return _execute(
            conn,
            "SELECT id, day_number, dimension, habit_caption, co2_saved, points_earned, verified_status, image_url, created_at "
            "FROM eco_snaps WHERE user_id = ? ORDER BY id DESC LIMIT ?",
            (user_id, limit),
            fetchall=True,
        )


def replace_user_goals(user_id: int, user_email: str, goals: Iterable[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Sync the authenticated user's Dashboard sustainability goals."""
    now = _utc_now_iso()
    saved: List[Dict[str, Any]] = []
    with get_connection() as conn:
        _execute(conn, "DELETE FROM user_goals WHERE user_id = ?", (user_id,))
        for g in goals:
            title = str(g.get("title") or "").strip()[:160]
            if not title:
                continue
            client_goal_id = str(g.get("id") or "")
            current_val = float(g.get("current") or 0)
            target_val = float(g.get("target") or 100)
            completed = 1 if g.get("completed") else 0
            _execute(
                conn,
                "INSERT INTO user_goals (user_id, user_email, client_goal_id, title, current_value, target_value, completed, updated_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (user_id, user_email, client_goal_id, title, current_val, target_val, completed, now),
            )
            saved.append(
                {
                    "id": g.get("id") or client_goal_id,
                    "title": title,
                    "current": current_val,
                    "target": target_val,
                    "completed": bool(completed),
                }
            )
    return saved


def get_user_goals(user_id: int) -> List[Dict[str, Any]]:
    """Return user's saved Dashboard goals."""
    with get_connection() as conn:
        rows = _execute(
            conn,
            "SELECT id, client_goal_id, title, current_value, target_value, completed FROM user_goals WHERE user_id = ? ORDER BY id ASC",
            (user_id,),
            fetchall=True,
        )
    return [
        {
            "id": int(r["client_goal_id"]) if str(r["client_goal_id"] or "").isdigit() else (r["client_goal_id"] or r["id"]),
            "title": r["title"],
            "current": r["current_value"],
            "target": r["target_value"],
            "completed": bool(r["completed"]),
        }
        for r in rows
    ]


def upsert_whatif_plan(user_id: int, user_email: str, plan: Dict[str, Any]) -> Dict[str, Any]:
    """Save or update a user's active What-If Simulator reduction plan."""
    now = _utc_now_iso()
    plan_json = json.dumps(plan)
    projected_score = float(plan.get("projectedScore") or 0)
    yearly_savings = float(plan.get("yearlySavingsInr") or 0)
    yearly_co2 = float(plan.get("yearlyCo2CutKg") or 0)

    with get_connection() as conn:
        existing = _execute(
            conn,
            "SELECT id FROM whatif_plans WHERE user_id = ? OR user_email = ?",
            (user_id, user_email),
            fetchone=True,
        )
        if existing:
            _execute(
                conn,
                "UPDATE whatif_plans SET projected_score = ?, yearly_savings_inr = ?, yearly_co2_cut_kg = ?, plan_json = ?, updated_at = ? "
                "WHERE id = ?",
                (projected_score, yearly_savings, yearly_co2, plan_json, now, existing["id"]),
            )
        else:
            _execute(
                conn,
                "INSERT INTO whatif_plans (user_id, user_email, projected_score, yearly_savings_inr, yearly_co2_cut_kg, plan_json, updated_at) "
                "VALUES (?, ?, ?, ?, ?, ?, ?)",
                (user_id, user_email, projected_score, yearly_savings, yearly_co2, plan_json, now),
            )
    return plan


def get_user_whatif_plan(user_id: int) -> Optional[Dict[str, Any]]:
    """Fetch a user's saved What-If plan if present."""
    with get_connection() as conn:
        row = _execute(
            conn,
            "SELECT plan_json FROM whatif_plans WHERE user_id = ?",
            (user_id,),
            fetchone=True,
        )
    if not row or not row.get("plan_json"):
        return None
    try:
        return json.loads(row["plan_json"])
    except Exception:
        return None


def save_offset_pledge(
    user_id: int,
    user_email: str,
    certificate_code: str,
    project_names: str,
    tons_offset: float,
    amount_inr: float,
    mode: str = "verified-pledge",
    points_spent: int = 0,
) -> Dict[str, Any]:
    """Persist a Carbon Offset pledge (optionally redeeming EcoPoints) into the database."""
    now = _utc_now_iso()
    remaining_points: Optional[int] = None
    with get_connection() as conn:
        if points_spent > 0:
            prog = _execute(
                conn,
                "SELECT id, COALESCE(eco_points, 0) AS eco_points FROM user_progress WHERE user_id = ? OR user_email = ?",
                (user_id, user_email),
                fetchone=True,
            )
            current_pts = int(prog["eco_points"]) if prog else 0
            if current_pts < points_spent:
                raise ValueError(f"Insufficient EcoPoints ({current_pts} available, {points_spent} required).")
            remaining_points = current_pts - points_spent
            _execute(
                conn,
                "UPDATE user_progress SET eco_points = ?, updated_at = ? WHERE id = ?",
                (remaining_points, now, prog["id"]),
            )

        pledge_id = _insert_returning_id(
            conn,
            "INSERT INTO offset_pledges (user_id, user_email, certificate_code, project_names, tons_offset, amount_inr, mode, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (
                user_id,
                user_email,
                certificate_code[:40],
                project_names[:300],
                float(tons_offset),
                float(amount_inr),
                mode[:32],
                now,
            ),
        )
    return {
        "id": pledge_id,
        "certificateCode": certificate_code,
        "projectNames": project_names,
        "tonsOffset": float(tons_offset),
        "amountInr": float(amount_inr),
        "mode": mode,
        "pointsSpent": int(points_spent),
        "remainingEcoPoints": remaining_points,
        "createdAt": now,
    }


def get_full_user_state(user_id: int, user_email: str) -> Dict[str, Any]:
    """Load complete user dashboard/activity state over a single pooled connection."""
    with get_connection() as conn:
        impacts = _execute(
            conn,
            "SELECT id, carbon, water, score, rating, electricity_kwh, bill_amount_inr, details_json, created_at "
            "FROM impact_records WHERE user_id = ? ORDER BY id DESC LIMIT 20",
            (user_id,),
            fetchall=True,
        )
        prog_row = _execute(
            conn,
            "SELECT streak_count, streak_today, streak_freeze, eco_points, squad_name, updated_at "
            "FROM user_progress WHERE user_id = ? OR user_email = ?",
            (user_id, user_email),
            fetchone=True,
        )
        snaps = _execute(
            conn,
            "SELECT id, day_number, dimension, habit_caption, co2_saved, points_earned, verified_status, image_url, created_at "
            "FROM eco_snaps WHERE user_id = ? ORDER BY id DESC LIMIT 30",
            (user_id,),
            fetchall=True,
        )
        goal_rows = _execute(
            conn,
            "SELECT id, client_goal_id, title, current_value, target_value, completed FROM user_goals WHERE user_id = ? ORDER BY id ASC",
            (user_id,),
            fetchall=True,
        )
        whatif_row = _execute(
            conn,
            "SELECT plan_json FROM whatif_plans WHERE user_id = ?",
            (user_id,),
            fetchone=True,
        )
        chat_rows = _execute(
            conn,
            "SELECT id, language, user_message, ai_response, source, created_at "
            "FROM chat_messages WHERE user_id = ? ORDER BY id DESC LIMIT 20",
            (user_id,),
            fetchall=True,
        )
        offset_rows = _execute(
            conn,
            "SELECT id, certificate_code, project_names, tons_offset, amount_inr, mode, created_at "
            "FROM offset_pledges WHERE user_id = ? ORDER BY id DESC LIMIT 20",
            (user_id,),
            fetchall=True,
        )

    progress = (
        {
            "streakCount": int(prog_row["streak_count"] or 0),
            "streakToday": bool(prog_row["streak_today"]),
            "streakFreeze": int(prog_row["streak_freeze"] if prog_row["streak_freeze"] is not None else 1),
            "ecoPoints": int(prog_row["eco_points"] or 0),
            "squadName": prog_row["squad_name"] or "Campus GreenSquad",
            "updatedAt": prog_row["updated_at"],
        }
        if prog_row
        else {
            "streakCount": 0,
            "streakToday": False,
            "streakFreeze": 1,
            "ecoPoints": 0,
            "squadName": "Campus GreenSquad",
            "updatedAt": None,
        }
    )
    goals = [
        {
            "id": int(r["client_goal_id"]) if str(r["client_goal_id"] or "").isdigit() else (r["client_goal_id"] or r["id"]),
            "title": r["title"],
            "current": r["current_value"],
            "target": r["target_value"],
            "completed": bool(r["completed"]),
        }
        for r in goal_rows
    ]
    whatif_plan = None
    if whatif_row and whatif_row.get("plan_json"):
        try:
            whatif_plan = json.loads(whatif_row["plan_json"])
        except Exception:
            whatif_plan = None

    return {
        "latestImpact": impacts[0] if impacts else None,
        "impactHistory": impacts,
        "progress": progress,
        "snaps": snaps,
        "goals": goals,
        "whatifPlan": whatif_plan,
        "chatHistory": list(reversed(chat_rows)),
        "offsetHistory": [
            {
                "id": o["id"],
                "certificateCode": o["certificate_code"],
                "projectNames": o["project_names"],
                "tonsOffset": float(o["tons_offset"]),
                "amountInr": float(o["amount_inr"]),
                "mode": o["mode"],
                "createdAt": o["created_at"],
            }
            for o in offset_rows
        ],
    }


def save_chat_message(
    user_id: Optional[int],
    user_email: Optional[str],
    language: str,
    user_message: str,
    ai_response: str,
    source: str,
) -> None:
    """Persist EcoAdvisor Q&A turns in the database."""
    now = _utc_now_iso()
    with get_connection() as conn:
        _execute(
            conn,
            "INSERT INTO chat_messages (user_id, user_email, language, user_message, ai_response, source, created_at) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            (user_id, user_email, language[:16], user_message[:2000], ai_response[:4000], source[:64], now),
        )


def get_user_chats(user_id: int, limit: int = 20) -> List[Dict[str, Any]]:
    """Fetch recent EcoAdvisor conversation turns for a user."""
    with get_connection() as conn:
        rows = _execute(
            conn,
            "SELECT id, language, user_message, ai_response, source, created_at "
            "FROM chat_messages WHERE user_id = ? ORDER BY id DESC LIMIT ?",
            (user_id, limit),
            fetchall=True,
        )
    return list(reversed(rows))


def get_admin_overview() -> Dict[str, Any]:
    """Return clear read-only user activity & platform totals (never returns password hashes)."""
    with get_connection() as conn:
        users = _execute(
            conn,
            """
            SELECT
                u.id,
                u.name,
                u.email,
                COALESCE(u.login_count, 1) AS login_count,
                u.last_login_at,
                u.created_at,
                COALESCE(p.eco_points, 0) AS eco_points,
                COALESCE(p.streak_count, 0) AS streak_count,
                COALESCE(p.squad_name, 'Campus GreenSquad') AS squad_name,
                (SELECT ir.carbon FROM impact_records ir WHERE ir.user_id = u.id ORDER BY ir.id DESC LIMIT 1) AS latest_carbon,
                (SELECT ir.score FROM impact_records ir WHERE ir.user_id = u.id ORDER BY ir.id DESC LIMIT 1) AS latest_score,
                (SELECT COUNT(*) FROM impact_records ir WHERE ir.user_id = u.id) AS calculation_count,
                (SELECT COUNT(*) FROM eco_snaps es WHERE es.user_id = u.id) AS snap_count,
                (SELECT COUNT(*) FROM chat_messages cm WHERE cm.user_id = u.id) AS chat_count
            FROM users u
            LEFT JOIN user_progress p ON p.user_id = u.id
            ORDER BY u.id DESC
            """,
            fetchall=True,
        )
        totals_impacts = _execute(conn, "SELECT COUNT(*) AS cnt FROM impact_records", fetchone=True) or {}
        totals_snaps = _execute(conn, "SELECT COUNT(*) AS cnt FROM eco_snaps", fetchone=True) or {}
        totals_chats = _execute(conn, "SELECT COUNT(*) AS cnt FROM chat_messages", fetchone=True) or {}

    return {
        "databaseBackend": db_backend_name(),
        "totalUsers": len(users),
        "totalCalculations": int(totals_impacts.get("cnt") or 0),
        "totalEcoSnaps": int(totals_snaps.get("cnt") or 0),
        "totalChats": int(totals_chats.get("cnt") or 0),
        "users": users,
    }


def get_leaderboard_rows(limit: int = 10) -> List[Dict[str, Any]]:
    """Aggregate squad points and streaks across registered users."""
    with get_connection() as conn:
        return _execute(
            conn,
            """
            SELECT
                COALESCE(squad_name, 'Campus GreenSquad') AS name,
                COUNT(*) AS members,
                MAX(COALESCE(streak_count, 0)) AS top_streak,
                SUM(COALESCE(eco_points, 0)) AS points
            FROM user_progress
            GROUP BY COALESCE(squad_name, 'Campus GreenSquad')
            ORDER BY points DESC, top_streak DESC
            LIMIT ?
            """,
            (limit,),
            fetchall=True,
        )


# ---------------------------------------------------------------------------
# Optional Supabase Storage Upload (for Bill & EcoSnap Images)
# ---------------------------------------------------------------------------

def _supabase_auth_headers(service_key: str) -> Dict[str, str]:
    """Build auth headers compatible with both sb_secret_ and legacy service_role keys."""
    headers = {"apikey": service_key}
    if not service_key.startswith("sb_secret_"):
        headers["Authorization"] = f"Bearer {service_key}"
    return headers


def delete_image_from_supabase(public_url: str) -> bool:
    """Delete an uploaded image from Supabase Storage using its public URL."""
    supabase_url = (os.getenv("SUPABASE_URL") or "").strip().rstrip("/")
    service_key = (os.getenv("SUPABASE_SERVICE_ROLE_KEY") or "").strip()
    if not supabase_url or not service_key or not public_url:
        return False
    marker = "/storage/v1/object/public/"
    if marker not in public_url:
        return False
    try:
        rel = public_url.split(marker, 1)[1]
        bucket, obj_path = rel.split("/", 1)
        headers = {
            **_supabase_auth_headers(service_key),
            "Content-Type": "application/json",
        }
        with httpx.Client(timeout=10.0) as client:
            resp = client.request(
                "DELETE",
                f"{supabase_url}/storage/v1/object/{bucket}",
                json={"prefixes": [obj_path]},
                headers=headers,
            )
        return resp.status_code in (200, 201, 204)
    except Exception:
        return False


def upload_image_to_supabase(
    image_b64: str,
    mime_type: str = "image/jpeg",
    folder: str = "uploads",
    user_email: Optional[str] = None,
) -> Optional[str]:
    """Upload base64 image to Supabase Storage bucket when configured; return URL or None."""
    supabase_url = (os.getenv("SUPABASE_URL") or "").strip().rstrip("/")
    service_key = (os.getenv("SUPABASE_SERVICE_ROLE_KEY") or "").strip()
    bucket = (os.getenv("SUPABASE_STORAGE_BUCKET") or "greenpulse-uploads").strip()
    if not supabase_url or not service_key or not image_b64:
        return None
    if image_b64.startswith("http://") or image_b64.startswith("https://"):
        return image_b64

    try:
        resolved_mime = mime_type or "image/jpeg"
        if image_b64.startswith("data:") and ";" in image_b64:
            header_part, raw_b64 = image_b64.split(",", 1)
            resolved_mime = header_part.split(":", 1)[1].split(";", 1)[0] or resolved_mime
        else:
            raw_b64 = image_b64.split(",", 1)[1] if "," in image_b64 else image_b64

        binary = base64.b64decode(raw_b64)
        ext = "png" if "png" in resolved_mime.lower() else "webp" if "webp" in resolved_mime.lower() else "jpg"
        safe_owner = (user_email or "guest").replace("@", "_at_").replace(".", "_")[:40]
        obj_path = f"{folder}/{safe_owner}_{int(datetime.now(timezone.utc).timestamp())}_{secrets.token_hex(4)}.{ext}"
        upload_url = f"{supabase_url}/storage/v1/object/{bucket}/{obj_path}"
        auth_headers = _supabase_auth_headers(service_key)
        headers = {
            **auth_headers,
            "Content-Type": resolved_mime,
            "x-upsert": "true",
        }
        with httpx.Client(timeout=12.0) as client:
            resp = client.post(upload_url, content=binary, headers=headers)
            if resp.status_code in (400, 404):
                # Ensure public bucket exists on first upload, then retry once
                client.post(
                    f"{supabase_url}/storage/v1/bucket",
                    json={"id": bucket, "name": bucket, "public": True},
                    headers={
                        **auth_headers,
                        "Content-Type": "application/json",
                    },
                )
                resp = client.post(upload_url, content=binary, headers=headers)
        if resp.status_code in (200, 201):
            return f"{supabase_url}/storage/v1/object/public/{bucket}/{obj_path}"
    except Exception:
        return None
    return None
