import os

os.environ["GREENPULSE_FORCE_SQLITE"] = "1"

import pytest
from fastapi.testclient import TestClient

import database
from main import app


@pytest.fixture()
def isolated_db(tmp_path, monkeypatch):
    """Run each DB test against an isolated temporary SQLite database."""
    db_file = tmp_path / "test_greenpulse.db"
    monkeypatch.setenv("GREENPULSE_FORCE_SQLITE", "1")
    monkeypatch.setenv("ADMIN_API_KEY", "test-admin-secret")
    monkeypatch.setattr(database, "SQLITE_DB_PATH", db_file)
    database.init_db()
    return db_file


def test_health_reports_database_status(isolated_db):
    client = TestClient(app)
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"
    assert data["db_connected"] is True
    assert data["database"] == "sqlite"


def test_full_user_lifecycle_and_persistence(isolated_db):
    client = TestClient(app)

    # 1. Register user
    reg = client.post(
        "/api/auth/register",
        json={"name": "Pooja Test", "email": "pooja@example.com", "password": "SafePassWord9!"},
    )
    assert reg.status_code == 200
    reg_data = reg.json()
    token = reg_data["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Duplicate registration fails cleanly
    dup = client.post(
        "/api/auth/register",
        json={"name": "Pooja Test", "email": "pooja@example.com", "password": "SafePassWord9!"},
    )
    assert dup.status_code == 400

    # 2. Login increments login_count and updates last_login_at
    login = client.post(
        "/api/auth/login",
        json={"email": "pooja@example.com", "password": "SafePassWord9!"},
    )
    assert login.status_code == 200
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["user"]["loginCount"] == 2
    assert me.json()["user"]["lastLoginAt"] is not None

    # 3. Calculate impact persists to impact_records
    calc = client.post(
        "/api/calculate-impact",
        headers=headers,
        json={"carMiles": 25, "electricity": 220, "billAmountInr": 1850, "diet": "vegetarian", "recycling": "always"},
    )
    assert calc.status_code == 200

    # 4. Progress & EcoSnap persist
    prog = client.post(
        "/api/user/progress",
        headers=headers,
        json={
            "streakCount": 5,
            "streakToday": True,
            "streakFreeze": 1,
            "ecoPoints": 250,
            "squadName": "Hyderabad Eco Squad",
            "newSnap": {
                "day": 5,
                "dimension": "Plastic-Free",
                "caption": "Reusable bottle",
                "co2Saved": "0.5 kg CO2",
                "pointsEarned": 50,
            },
        },
    )
    assert prog.status_code == 200
    assert prog.json()["snapId"] is not None

    # 5. Goals & What-If persist
    goals = client.put(
        "/api/user/goals",
        headers=headers,
        json={"goals": [{"id": 1, "title": "Save 20% electricity", "current": 10, "target": 20, "completed": False}]},
    )
    assert goals.status_code == 200

    whatif = client.post(
        "/api/user/whatif",
        headers=headers,
        json={"plan": {"projectedScore": 91, "yearlySavingsInr": 14400, "yearlyCo2CutKg": 420}},
    )
    assert whatif.status_code == 200

    offset = client.post(
        "/api/user/offsets",
        headers=headers,
        json={
            "projectNames": "Haritha Haram Tree Plantation",
            "tonsOffset": 0.1,
            "amountInr": 0,
            "mode": "ecopoints-redeem",
            "pointsSpent": 100,
        },
    )
    assert offset.status_code == 200
    assert offset.json()["pledge"]["certificateCode"].startswith("GP-OFF-")
    assert offset.json()["remainingEcoPoints"] == 150

    # Insufficient EcoPoints fails cleanly
    too_much = client.post(
        "/api/user/offsets",
        headers=headers,
        json={
            "projectNames": "Haritha Haram Tree Plantation",
            "tonsOffset": 5,
            "amountInr": 0,
            "mode": "ecopoints-redeem",
            "pointsSpent": 5000,
        },
    )
    assert too_much.status_code == 400

    # 6. /api/user/state returns complete synced database snapshot
    state = client.get("/api/user/state", headers=headers)
    assert state.status_code == 200
    body = state.json()
    assert body["latestImpact"]["electricity_kwh"] == 220
    assert body["latestImpact"]["bill_amount_inr"] == 1850
    assert body["progress"]["streakCount"] == 5
    assert body["progress"]["ecoPoints"] == 150
    assert body["progress"]["squadName"] == "Hyderabad Eco Squad"
    assert len(body["snaps"]) == 1
    assert len(body["goals"]) == 1
    assert body["whatifPlan"]["projectedScore"] == 91
    assert len(body["offsetHistory"]) == 1

    # Delete stored snap photo cleanly
    snap_id = body["snaps"][0]["id"]
    del_photo = client.delete(f"/api/user/snaps/{snap_id}/photo", headers=headers)
    assert del_photo.status_code == 200
    assert del_photo.json()["deleted"] is True
    after_del = client.get("/api/user/state", headers=headers).json()
    assert after_del["snaps"][0]["image_url"] is None

    # 7. Admin overview requires auth/key and returns safe user audit fields without password hashes
    unauth = client.get("/api/admin/overview")
    assert unauth.status_code == 403

    admin = client.get("/api/admin/overview", headers={"X-Admin-Key": "test-admin-secret"})
    assert admin.status_code == 200
    overview = admin.json()
    assert overview["totalUsers"] == 1
    assert overview["totalCalculations"] == 1
    assert overview["totalEcoSnaps"] == 1
    user_row = overview["users"][0]
    assert user_row["email"] == "pooja@example.com"
    assert user_row["login_count"] == 2
    assert "password_hash" not in user_row
    assert "salt" not in user_row


def test_forgot_password_otp_and_reset_flow(isolated_db, monkeypatch):
    client = TestClient(app)
    monkeypatch.setenv("DEBUG", "true")

    # Register user with original password
    reg = client.post(
        "/api/auth/register",
        json={"name": "Reset User", "email": "reset@example.com", "password": "OldPassword1!"},
    )
    assert reg.status_code == 200

    # Unknown email returns 404
    missing = client.post("/api/auth/forgot-password", json={"email": "unknown@example.com"})
    assert missing.status_code == 404

    # Request OTP for registered email
    forgot = client.post("/api/auth/forgot-password", json={"email": "reset@example.com"})
    assert forgot.status_code == 200
    otp = forgot.json().get("devOtp")
    assert otp and len(otp) == 6

    # Wrong OTP fails
    bad_verify = client.post("/api/auth/verify-otp", json={"email": "reset@example.com", "otp": "000000"})
    assert bad_verify.status_code == 400

    # Valid OTP verifies cleanly
    good_verify = client.post("/api/auth/verify-otp", json={"email": "reset@example.com", "otp": otp})
    assert good_verify.status_code == 200

    # Complete reset
    reset = client.post(
        "/api/auth/reset-password",
        json={"email": "reset@example.com", "otp": otp, "newPassword": "NewPassword9!"},
    )
    assert reset.status_code == 200

    # Old password rejected, new password succeeds, reused OTP rejected
    old_login = client.post("/api/auth/login", json={"email": "reset@example.com", "password": "OldPassword1!"})
    assert old_login.status_code == 401
    new_login = client.post("/api/auth/login", json={"email": "reset@example.com", "password": "NewPassword9!"})
    assert new_login.status_code == 200
    reuse_otp = client.post(
        "/api/auth/reset-password",
        json={"email": "reset@example.com", "otp": otp, "newPassword": "AnotherPass1!"},
    )
    assert reuse_otp.status_code == 400
