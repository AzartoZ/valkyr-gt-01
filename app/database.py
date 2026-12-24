"""SQLite persistence layer for VALKYR GT-01 studio & configuration inquiries."""

from __future__ import annotations

import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def generate_record_id(prefix: str = "VK") -> str:
    date_part = datetime.now(timezone.utc).strftime("%Y%m%d")
    random_part = secrets.token_hex(3).upper()
    return f"{prefix}-{date_part}-{random_part}"


class Database:
    def __init__(self, db_path: Path) -> None:
        self.db_path = db_path

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(str(self.db_path), timeout=5.0)
        conn.row_factory = sqlite3.Row
        try:
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute("PRAGMA foreign_keys=ON;")
            conn.execute("PRAGMA busy_timeout=5000;")
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS studio_inquiries (
                    id TEXT PRIMARY KEY,
                    full_name TEXT NOT NULL,
                    email TEXT NOT NULL,
                    organization TEXT,
                    inquiry_type TEXT NOT NULL,
                    selected_paint TEXT NOT NULL,
                    selected_finish TEXT NOT NULL,
                    selected_mode TEXT NOT NULL,
                    message TEXT NOT NULL,
                    consent INTEGER NOT NULL DEFAULT 1,
                    client_ip TEXT,
                    status TEXT NOT NULL DEFAULT 'new',
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.execute(
                """
                CREATE INDEX IF NOT EXISTS idx_studio_inquiries_created_at
                ON studio_inquiries (created_at DESC)
                """
            )

    def check_health(self) -> bool:
        try:
            with self._connect() as conn:
                row = conn.execute("SELECT 1 AS ok").fetchone()
                return bool(row and row["ok"] == 1)
        except sqlite3.Error:
            return False

    def create_inquiry(
        self,
        *,
        full_name: str,
        email: str,
        organization: str | None,
        inquiry_type: str,
        selected_paint: str,
        selected_finish: str,
        selected_mode: str,
        message: str,
        consent: bool,
        client_ip: str | None,
    ) -> dict[str, Any]:
        record_id = generate_record_id("VK")
        created_at = utc_now_iso()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO studio_inquiries (
                    id, full_name, email, organization, inquiry_type,
                    selected_paint, selected_finish, selected_mode,
                    message, consent, client_ip, status, created_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    record_id,
                    full_name,
                    email,
                    organization,
                    inquiry_type,
                    selected_paint,
                    selected_finish,
                    selected_mode,
                    message,
                    1 if consent else 0,
                    client_ip,
                    "new",
                    created_at,
                ),
            )
        return {
            "id": record_id,
            "full_name": full_name,
            "email": email,
            "organization": organization,
            "inquiry_type": inquiry_type,
            "selected_paint": selected_paint,
            "selected_finish": selected_finish,
            "selected_mode": selected_mode,
            "message": message,
            "consent": consent,
            "status": "new",
            "created_at": created_at,
        }

    def list_inquiries(self, limit: int = 50) -> list[dict[str, Any]]:
        safe_limit = max(1, min(int(limit), 200))
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT
                    id, full_name, email, organization, inquiry_type,
                    selected_paint, selected_finish, selected_mode,
                    message, consent, status, created_at
                FROM studio_inquiries
                ORDER BY created_at DESC, rowid DESC
                LIMIT ?
                """,
                (safe_limit,),
            ).fetchall()
        return [
            {
                "id": row["id"],
                "full_name": row["full_name"],
                "email": row["email"],
                "organization": row["organization"],
                "inquiry_type": row["inquiry_type"],
                "selected_paint": row["selected_paint"],
                "selected_finish": row["selected_finish"],
                "selected_mode": row["selected_mode"],
                "message": row["message"],
                "consent": bool(row["consent"]),
                "status": row["status"],
                "created_at": row["created_at"],
            }
            for row in rows
        ]
