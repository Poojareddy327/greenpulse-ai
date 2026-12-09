"""
GreenPulse AI Email OTP Delivery Service
Supports SMTP (e.g., Gmail App Password) and Resend HTTP API.
"""

from email.message import EmailMessage
import os
import smtplib
from typing import Any, Dict

import httpx


def _build_otp_html(user_name: str, otp_code: str) -> str:
    """Generate clean Warm Latte + Forest Green branded OTP email HTML."""
    safe_name = user_name or "there"
    return f"""
    <div style="font-family: 'Segoe UI', Arial, sans-serif; background:#FAF4EC; padding:24px; color:#2C1B10;">
      <div style="max-width:480px; margin:0 auto; background:#FFFFFF; border:1px solid #CDB69A; border-radius:16px; padding:24px;">
        <h2 style="margin:0 0 8px; color:#2D6A4F;">GreenPulse AI Password Reset</h2>
        <p style="margin:0 0 16px; font-size:14px; color:#5F4533;">
          Hi {safe_name}, use the 6-digit verification code below to reset your GreenPulse AI password.
          This code expires in <strong>10 minutes</strong>.
        </p>
        <div style="text-align:center; padding:16px; background:#EFE2D1; border-radius:12px; margin:16px 0;">
          <span style="font-size:28px; font-weight:800; letter-spacing:8px; color:#2D6A4F;">{otp_code}</span>
        </div>
        <p style="margin:12px 0 0; font-size:12px; color:#5F4533;">
          If you didn't request this reset, you can safely ignore this email.
        </p>
      </div>
    </div>
    """


def send_otp_email(to_email: str, otp_code: str, user_name: str = "") -> Dict[str, Any]:
    """Send a 6-digit password reset OTP email via SMTP or Resend if configured."""
    smtp_user = (os.getenv("SMTP_USER") or "").strip()
    smtp_pass = (os.getenv("SMTP_PASS") or "").strip()
    smtp_host = (os.getenv("SMTP_HOST") or "smtp.gmail.com").strip()
    smtp_port = int(os.getenv("SMTP_PORT") or "587")
    smtp_from = (os.getenv("SMTP_FROM") or smtp_user).strip()

    plain_body = (
        f"Hi {user_name or 'there'},\n\n"
        f"Your GreenPulse AI password reset OTP is: {otp_code}\n"
        f"It expires in 10 minutes.\n\n"
        f"If you did not request this, please ignore this email."
    )
    html_body = _build_otp_html(user_name, otp_code)

    if smtp_user and smtp_pass:
        try:
            msg = EmailMessage()
            msg["Subject"] = "GreenPulse AI — Password Reset OTP"
            msg["From"] = f"GreenPulse AI <{smtp_from}>"
            msg["To"] = to_email
            msg.set_content(plain_body)
            msg.add_alternative(html_body, subtype="html")

            if smtp_port == 465:
                with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=15) as server:
                    server.login(smtp_user, smtp_pass)
                    server.send_message(msg)
            else:
                with smtplib.SMTP(smtp_host, smtp_port, timeout=15) as server:
                    server.starttls()
                    server.login(smtp_user, smtp_pass)
                    server.send_message(msg)
            return {"sent": True, "provider": "smtp"}
        except Exception as exc:
            return {"sent": False, "provider": "smtp", "error": str(exc)}

    resend_key = (os.getenv("RESEND_API_KEY") or "").strip()
    resend_from = (os.getenv("RESEND_FROM") or "GreenPulse AI <onboarding@resend.dev>").strip()
    if resend_key:
        try:
            with httpx.Client(timeout=12.0) as client:
                resp = client.post(
                    "https://api.resend.com/emails",
                    headers={"Authorization": f"Bearer {resend_key}", "Content-Type": "application/json"},
                    json={
                        "from": resend_from,
                        "to": [to_email],
                        "subject": "GreenPulse AI — Password Reset OTP",
                        "text": plain_body,
                        "html": html_body,
                    },
                )
            if resp.status_code in (200, 201):
                return {"sent": True, "provider": "resend"}
            return {"sent": False, "provider": "resend", "error": resp.text}
        except Exception as exc:
            return {"sent": False, "provider": "resend", "error": str(exc)}

    return {"sent": False, "provider": "none", "error": "No email SMTP or Resend credentials configured."}
