"""Security middleware, sliding-window IP rate limiter, token auth, and sanitization helpers."""

from __future__ import annotations

import html
import math
import secrets
import threading
import time
from collections import deque
from typing import Callable

from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp, Message, Receive, Scope, Send

CONTENT_SECURITY_POLICY = (
    "default-src 'self'; "
    "script-src 'self'; "
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
    "font-src 'self' https://fonts.gstatic.com; "
    "img-src 'self' data: blob:; "
    "connect-src 'self'; "
    "base-uri 'self'; "
    "form-action 'self'; "
    "frame-ancestors 'self'"
)


def escape_html(value: str | None) -> str:
    return html.escape(value or "", quote=True)


def sanitize_header_value(value: str, field_name: str = "header") -> str:
    if any(ch in value for ch in ("\r", "\n", "\x00")):
        raise ValueError(f"Nedozvoljeni kontrolni znakovi u polju {field_name}.")
    return value.strip()


def verify_admin_token(provided_token: str | None, expected_token: str) -> bool:
    if not expected_token or not provided_token:
        return False
    return secrets.compare_digest(
        provided_token.encode("utf-8"),
        expected_token.encode("utf-8"),
    )


def _is_valid_ip_header_token(value: str) -> bool:
    return bool(value) and len(value) <= 64 and not any(ch in value for ch in (" ", "\t", "\r", "\n", ","))


def get_client_ip(
    request: Request,
    *,
    trust_proxy_headers: bool = False,
    trusted_proxy_ips: tuple[str, ...] = (),
) -> str:
    peer_ip = request.client.host if (request.client and request.client.host) else "unknown"
    if not trust_proxy_headers:
        return peer_ip

    if trusted_proxy_ips and peer_ip not in trusted_proxy_ips:
        return peer_ip

    cf_ip = request.headers.get("cf-connecting-ip", "").strip()
    if _is_valid_ip_header_token(cf_ip):
        return cf_ip

    real_ip = request.headers.get("x-real-ip", "").strip()
    if _is_valid_ip_header_token(real_ip):
        return real_ip

    forwarded_for = request.headers.get("x-forwarded-for", "").strip()
    if forwarded_for:
        parts = [part.strip() for part in forwarded_for.split(",") if part.strip()]
        for candidate in reversed(parts):
            if trusted_proxy_ips and candidate in trusted_proxy_ips:
                continue
            if _is_valid_ip_header_token(candidate):
                return candidate
        if parts and _is_valid_ip_header_token(parts[-1]):
            return parts[-1]

    return peer_ip


class SlidingWindowRateLimiter:
    def __init__(self, max_requests: int, window_seconds: int) -> None:
        self.max_requests = max(1, int(max_requests))
        self.window_seconds = max(1, int(window_seconds))
        self._lock = threading.Lock()
        self._hits: dict[str, deque[float]] = {}

    def check(self, key: str) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._hits.setdefault(key, deque())
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= self.max_requests:
                oldest = bucket[0]
                retry_after = max(1, math.ceil(self.window_seconds - (now - oldest)))
                return False, retry_after

            bucket.append(now)

            if len(self._hits) > 2048:
                stale_keys = [
                    ip for ip, timestamps in self._hits.items()
                    if not timestamps or timestamps[-1] <= cutoff
                ]
                for ip in stale_keys:
                    self._hits.pop(ip, None)

            return True, 0

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


class BodySizeLimitMiddleware:
    def __init__(self, app: ASGIApp, *, max_body_bytes: int) -> None:
        self.app = app
        self.max_body_bytes = max_body_bytes

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        method = scope.get("method", "").upper()
        path = scope.get("path", "")
        if method != "POST" or not path.startswith("/api/"):
            await self.app(scope, receive, send)
            return

        content_length_raw: str | None = None
        for raw_key, raw_val in scope.get("headers", ()):
            if raw_key.lower() == b"content-length":
                content_length_raw = raw_val.decode("latin-1").strip()
                break

        if content_length_raw is not None:
            try:
                content_length = int(content_length_raw)
            except ValueError:
                response = JSONResponse(
                    status_code=400,
                    content={"ok": False, "error": "invalid_request", "message": "Neispravno zaglavlje dužine zahteva."},
                )
                await response(scope, receive, send)
                return
            if content_length < 0:
                response = JSONResponse(
                    status_code=400,
                    content={"ok": False, "error": "invalid_request", "message": "Neispravno zaglavlje dužine zahteva."},
                )
                await response(scope, receive, send)
                return
            if content_length > self.max_body_bytes:
                await self._send_413(scope, receive, send)
                return

        chunks: list[bytes] = []
        total_bytes = 0
        while True:
            message = await receive()
            msg_type = message.get("type")
            if msg_type == "http.disconnect":
                return
            if msg_type == "http.request":
                chunk = message.get("body", b"")
                total_bytes += len(chunk)
                if total_bytes > self.max_body_bytes:
                    await self._send_413(scope, receive, send)
                    return
                chunks.append(chunk)
                if not message.get("more_body", False):
                    break

        full_body = b"".join(chunks)
        body_replayed = False

        async def replay_receive() -> Message:
            nonlocal body_replayed
            if not body_replayed:
                body_replayed = True
                return {"type": "http.request", "body": full_body, "more_body": False}
            return await receive()

        await self.app(scope, replay_receive, send)

    async def _send_413(self, scope: Scope, receive: Receive, send: Send) -> None:
        response = JSONResponse(
            status_code=413,
            content={
                "ok": False,
                "error": "payload_too_large",
                "message": "Zahtev je prevelik. Skratite poruku i pokušajte ponovo.",
            },
        )
        await response(scope, receive, send)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    def __init__(
        self,
        app: ASGIApp,
        *,
        is_production: bool = False,
        trust_proxy_headers: bool = False,
    ) -> None:
        super().__init__(app)
        self.is_production = is_production
        self.trust_proxy_headers = trust_proxy_headers

    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        response: Response = await call_next(request)

        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        response.headers["Content-Security-Policy"] = CONTENT_SECURITY_POLICY

        forwarded_proto = (
            request.headers.get("x-forwarded-proto", "").lower()
            if self.trust_proxy_headers
            else ""
        )
        is_https = request.url.scheme == "https" or forwarded_proto == "https"
        if self.is_production or is_https:
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains"
            )

        if request.url.path.startswith("/api/admin"):
            response.headers["Cache-Control"] = "no-store"

        return response
