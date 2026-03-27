"""
Real email delivery via SMTP (Gmail, Outlook, etc.).
Configure with environment variables — see backend/.env.example
"""
import os
import smtplib
import ssl
from email.message import EmailMessage
from typing import Any


def smtp_configured() -> bool:
    host = os.getenv("SMTP_HOST")
    port = os.getenv("SMTP_PORT")
    from_addr = os.getenv("SMTP_FROM_EMAIL")
    return bool(host and port and from_addr)


def get_smtp_status() -> dict[str, Any]:
    """Safe status for UI (no secrets)."""
    user_set = bool(os.getenv("SMTP_USERNAME"))
    pass_set = bool(os.getenv("SMTP_PASSWORD"))
    return {
        "smtp_configured": smtp_configured(),
        "smtp_host": os.getenv("SMTP_HOST"),
        "smtp_port": os.getenv("SMTP_PORT"),
        "from_email": os.getenv("SMTP_FROM_EMAIL"),
        "credentials_set": user_set and pass_set,
        "use_tls": os.getenv("SMTP_USE_TLS", "true").lower() == "true",
        "hint": (
            "Create backend/.env from .env.example, set SMTP_* vars, restart the backend."
            if not smtp_configured()
            else None
        ),
    }


def send_share_email(
    recipient_name: str,
    recipient_email: str,
    filename: str,
    permission: str,
    download_url: str,
    file_bytes: bytes | None = None,
    content_type: str | None = None,
    note: str | None = None,
) -> tuple[bool, str | None]:
    """
    Send email with file attached. Uses SMTP_* environment variables.
    Supports port 587 (STARTTLS) and 465 (SSL).
    """
    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = os.getenv("SMTP_PORT")
    smtp_from = os.getenv("SMTP_FROM_EMAIL")
    smtp_user = os.getenv("SMTP_USERNAME")
    smtp_pass = os.getenv("SMTP_PASSWORD")
    smtp_use_tls = os.getenv("SMTP_USE_TLS", "true").lower() == "true"

    if not smtp_host or not smtp_port or not smtp_from:
        return False, "SMTP not configured. Add SMTP_HOST, SMTP_PORT, and SMTP_FROM_EMAIL to backend/.env and restart."

    if not smtp_user or not smtp_pass:
        return False, "SMTP credentials missing. Set SMTP_USERNAME and SMTP_PASSWORD in backend/.env (required for real delivery)."

    try:
        port_int = int(smtp_port)
    except ValueError:
        return False, f"Invalid SMTP_PORT: {smtp_port}"

    message = EmailMessage()
    message["Subject"] = f"File shared with you: {filename}"
    message["From"] = smtp_from
    message["To"] = recipient_email

    body_lines = [
        f"Hi {recipient_name},",
        "",
        f'A file has been shared with you: "{filename}"',
        f"Access permission: {permission}",
        "",
        "The file is attached to this email.",
        f"Backup download link: {download_url}",
    ]
    if note:
        body_lines.extend(["", f"Note from sender: {note}"])
    body_lines.extend(["", "— Sent via SmartShare"])
    message.set_content("\n".join(body_lines))

    if file_bytes:
        guessed = (content_type or "application/octet-stream").strip()
        if "/" in guessed:
            maintype, subtype = guessed.split("/", 1)
        else:
            maintype, subtype = "application", "octet-stream"
        message.add_attachment(
            file_bytes,
            maintype=maintype,
            subtype=subtype,
            filename=filename,
        )

    try:
        if port_int == 465:
            context = ssl.create_default_context()
            with smtplib.SMTP_SSL(smtp_host, port_int, context=context, timeout=30) as server:
                server.login(smtp_user, smtp_pass)
                server.send_message(message)
        else:
            with smtplib.SMTP(smtp_host, port_int, timeout=30) as server:
                server.ehlo()
                if smtp_use_tls:
                    server.starttls(context=ssl.create_default_context())
                    server.ehlo()
                server.login(smtp_user, smtp_pass)
                server.send_message(message)
        return True, None
    except smtplib.SMTPAuthenticationError as exc:
        return False, f"SMTP login failed: {exc}. For Gmail use an App Password and SMTP_USERNAME = your full email."
    except Exception as exc:
        return False, f"SMTP error: {exc}"
