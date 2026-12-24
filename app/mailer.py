"""Safe email delivery adapter supporting Resend, SMTP, and local outbox fallback."""

from __future__ import annotations

import json
import logging
import smtplib
from email.message import EmailMessage
from typing import Any

import httpx

from app.config import Settings
from app.database import utc_now_iso
from app.security import escape_html, sanitize_header_value

logger = logging.getLogger("valkyr_gt01.mailer")

INQUIRY_TYPE_LABELS = {
    "private_presentation": "Privatna 3D prezentacija koncepta",
    "custom_3d_studio": "Izrada interaktivnog 3D WebGL studija",
    "press_media": "Press & medijska dokumentacija",
    "technical_inquiry": "Tehnički / inženjerski upit",
}


class EmailService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def send_inquiry_notification(self, record: dict[str, Any]) -> str:
        type_label = INQUIRY_TYPE_LABELS.get(record["inquiry_type"], record["inquiry_type"])
        subject = sanitize_header_value(
            f"[VALKYR GT-01] Novi studijski upit ({record['id']}) — {type_label}",
            field_name="subject",
        )
        reply_to = sanitize_header_value(record["email"], field_name="reply_to")

        text_body = (
            f"Primljen je novi studijski upit sa VALKYR GT-01 3D platforme.\n\n"
            f"ID upita: {record['id']}\n"
            f"Vreme (UTC): {record['created_at']}\n"
            f"Ime i prezime: {record['full_name']}\n"
            f"Email: {record['email']}\n"
            f"Organizacija: {record.get('organization') or 'Nije navedeno'}\n"
            f"Tip upita: {type_label}\n"
            f"3D Konfiguracija: {record['selected_paint']} | {record['selected_finish']} | Režim: {record['selected_mode']}\n\n"
            f"Poruka:\n{record['message']}\n"
        )

        html_body = (
            "<!doctype html><html lang='sr'><body style='font-family:sans-serif;color:#16191F;'>"
            "<h2>Novi studijski upit — VALKYR GT-01</h2>"
            "<table cellpadding='6' cellspacing='0' border='0'>"
            f"<tr><td><strong>ID upita:</strong></td><td>{escape_html(record['id'])}</td></tr>"
            f"<tr><td><strong>Vreme (UTC):</strong></td><td>{escape_html(record['created_at'])}</td></tr>"
            f"<tr><td><strong>Ime i prezime:</strong></td><td>{escape_html(record['full_name'])}</td></tr>"
            f"<tr><td><strong>Email:</strong></td><td>{escape_html(record['email'])}</td></tr>"
            f"<tr><td><strong>Organizacija:</strong></td><td>{escape_html(record.get('organization') or 'Nije navedeno')}</td></tr>"
            f"<tr><td><strong>Tip upita:</strong></td><td>{escape_html(type_label)}</td></tr>"
            f"<tr><td><strong>3D Konfiguracija:</strong></td><td>{escape_html(record['selected_paint'])} &middot; {escape_html(record['selected_finish'])} &middot; {escape_html(record['selected_mode'])}</td></tr>"
            "</table>"
            f"<p><strong>Poruka:</strong><br>{escape_html(record['message']).replace(chr(10), '<br>')}</p>"
            "</body></html>"
        )

        return self._deliver(
            record_id=record["id"],
            subject=subject,
            text_body=text_body,
            html_body=html_body,
            reply_to=reply_to,
        )

    def _deliver(
        self,
        *,
        record_id: str,
        subject: str,
        text_body: str,
        html_body: str,
        reply_to: str | None,
    ) -> str:
        mail_from = sanitize_header_value(self.settings.mail_from, field_name="from")
        mail_to = sanitize_header_value(self.settings.contact_to_email, field_name="to")

        provider = self.settings.email_provider
        if provider == "resend" and self.settings.resend_api_key:
            try:
                self._send_via_resend(
                    mail_from=mail_from,
                    mail_to=mail_to,
                    reply_to=reply_to,
                    subject=subject,
                    text_body=text_body,
                    html_body=html_body,
                )
                return "resend"
            except Exception:
                logger.warning("Resend delivery failed for %s; falling back to local outbox.", record_id)
                self._write_local_outbox(
                    record_id=record_id,
                    mail_from=mail_from,
                    mail_to=mail_to,
                    reply_to=reply_to,
                    subject=subject,
                    text_body=text_body,
                    html_body=html_body,
                    delivery_mode="resend_fallback_outbox",
                )
                return "outbox_fallback"

        if provider == "smtp" and self.settings.smtp_host:
            try:
                self._send_via_smtp(
                    mail_from=mail_from,
                    mail_to=mail_to,
                    reply_to=reply_to,
                    subject=subject,
                    text_body=text_body,
                    html_body=html_body,
                )
                return "smtp"
            except Exception:
                logger.warning("SMTP delivery failed for %s; falling back to local outbox.", record_id)
                self._write_local_outbox(
                    record_id=record_id,
                    mail_from=mail_from,
                    mail_to=mail_to,
                    reply_to=reply_to,
                    subject=subject,
                    text_body=text_body,
                    html_body=html_body,
                    delivery_mode="smtp_fallback_outbox",
                )
                return "outbox_fallback"

        self._write_local_outbox(
            record_id=record_id,
            mail_from=mail_from,
            mail_to=mail_to,
            reply_to=reply_to,
            subject=subject,
            text_body=text_body,
            html_body=html_body,
            delivery_mode="local_outbox",
        )
        return "local_outbox"

    def _send_via_resend(
        self,
        *,
        mail_from: str,
        mail_to: str,
        reply_to: str | None,
        subject: str,
        text_body: str,
        html_body: str,
    ) -> None:
        payload: dict[str, Any] = {
            "from": mail_from,
            "to": [mail_to],
            "subject": subject,
            "text": text_body,
            "html": html_body,
        }
        if reply_to:
            payload["reply_to"] = reply_to
        headers = {
            "Authorization": f"Bearer {self.settings.resend_api_key}",
            "Content-Type": "application/json",
        }
        with httpx.Client(timeout=10.0) as client:
            resp = client.post("https://api.resend.com/emails", json=payload, headers=headers)
            resp.raise_for_status()

    def _send_via_smtp(
        self,
        *,
        mail_from: str,
        mail_to: str,
        reply_to: str | None,
        subject: str,
        text_body: str,
        html_body: str,
    ) -> None:
        msg = EmailMessage()
        msg["From"] = mail_from
        msg["To"] = mail_to
        msg["Subject"] = subject
        if reply_to:
            msg["Reply-To"] = reply_to
        msg.set_content(text_body)
        msg.add_alternative(html_body, subtype="html")
        with smtplib.SMTP(self.settings.smtp_host, self.settings.smtp_port, timeout=10.0) as server:
            server.ehlo()
            if server.has_extn("starttls"):
                server.starttls()
                server.ehlo()
            if self.settings.smtp_user and self.settings.smtp_pass:
                server.login(self.settings.smtp_user, self.settings.smtp_pass)
            server.send_message(msg)

    def _write_local_outbox(
        self,
        *,
        record_id: str,
        mail_from: str,
        mail_to: str,
        reply_to: str | None,
        subject: str,
        text_body: str,
        html_body: str,
        delivery_mode: str,
    ) -> None:
        self.settings.outbox_dir.mkdir(parents=True, exist_ok=True)
        safe_name = "".join(ch for ch in record_id if ch.isalnum() or ch in ("-", "_")) or "mail"
        outbox_file = self.settings.outbox_dir / f"{safe_name}.json"
        envelope = {
            "record_id": record_id,
            "logged_at": utc_now_iso(),
            "delivery_mode": delivery_mode,
            "from": mail_from,
            "to": mail_to,
            "reply_to": reply_to,
            "subject": subject,
            "text": text_body,
            "html": html_body,
        }
        outbox_file.write_text(json.dumps(envelope, ensure_ascii=False, indent=2), encoding="utf-8")
