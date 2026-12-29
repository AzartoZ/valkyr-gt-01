"""Comprehensive API, validation, WebP MIME, and security tests for VALKYR GT-01."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.config import BASE_DIR, Settings
from app.main import create_app


def _make_settings(
    tmp_path: Path,
    *,
    app_env: str = "development",
    admin_token: str = "test-valkyr-admin-token-777",
    rate_limit_max: int = 5,
    rate_limit_window_sec: int = 600,
    trust_proxy_headers: bool = False,
    trusted_proxy_ips: tuple[str, ...] = (),
    static_dir: Path | None = None,
    max_body_bytes: int = 32_768,
) -> Settings:
    return Settings(
        app_env=app_env,
        app_host="127.0.0.1",
        app_port=8002,
        public_site_url="https://valkyr-studio.rs",
        database_path=tmp_path / "data" / "test_valkyr.db",
        outbox_dir=tmp_path / "data" / "outbox",
        static_dir=static_dir or (BASE_DIR / "static"),
        contact_to_email="studio@valkyr-studio.rs",
        email_provider="local",
        mail_from="noreply@valkyr-studio.rs",
        resend_api_key="",
        smtp_host="",
        smtp_port=587,
        smtp_user="",
        smtp_pass="",
        admin_token=admin_token,
        allowed_origins=(),
        rate_limit_max=rate_limit_max,
        rate_limit_window_sec=rate_limit_window_sec,
        trust_proxy_headers=trust_proxy_headers,
        trusted_proxy_ips=trusted_proxy_ips,
        max_body_bytes=max_body_bytes,
    )


@pytest.fixture()
def settings(tmp_path: Path) -> Settings:
    return _make_settings(tmp_path)


@pytest.fixture()
def client(settings: Settings):
    app = create_app(settings=settings)
    with TestClient(app) as test_client:
        yield test_client


def _valid_payload(**overrides):
    base = {
        "full_name": "Nikola Jovanović",
        "email": "nikola@atelier.rs",
        "organization": "Forma Automotive",
        "inquiry_type": "private_presentation",
        "selected_paint": "Smaragdno zelena (#203d34)",
        "selected_finish": "Saten",
        "selected_mode": "Track",
        "message": "Želimo privatnu 3D studijsku prezentaciju koncepta Valkyr GT-01.",
        "consent": True,
        "website": "",
    }
    base.update(overrides)
    return base


def test_health_and_strict_csp(client: TestClient) -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["service"] == "valkyr-gt01-api"
    assert resp.headers["x-content-type-options"] == "nosniff"
    csp = resp.headers["content-security-policy"]
    assert "script-src 'self'" in csp
    assert "cdnjs" not in csp


def test_production_hsts_and_disabled_docs(tmp_path: Path) -> None:
    prod_client = TestClient(create_app(_make_settings(tmp_path, app_env="production")))
    resp = prod_client.get("/api/health")
    assert resp.status_code == 200
    assert resp.headers["strict-transport-security"] == "max-age=31536000; includeSubDomains"
    assert prod_client.get("/docs").status_code == 404


def test_specs_verified_24_items(client: TestClient) -> None:
    resp = client.get("/api/specs")
    assert resp.status_code == 200
    data = resp.json()
    assert data["model"] == "VALKYR GT-01"
    assert len(data["specifications"]) == 4
    total = sum(len(cat["items"]) for cat in data["specifications"])
    assert total == 24
    assert len(data["paint_presets"]) == 6


def test_create_studio_inquiry_persists_3d_config_and_escapes_xss(
    client: TestClient, settings: Settings
) -> None:
    payload = _valid_payload(message="Upit za 3D studio <img src=x onerror=alert(1)> test.")
    resp = client.post("/api/inquiries", json=payload)
    assert resp.status_code == 201
    body = resp.json()
    assert body["ok"] is True
    assert body["inquiry_id"].startswith("VK-")

    outbox_file = settings.outbox_dir / f"{body['inquiry_id']}.json"
    assert outbox_file.is_file()
    envelope = json.loads(outbox_file.read_text(encoding="utf-8"))
    assert "Smaragdno zelena (#203d34)" in envelope["text"]
    assert "<img" not in envelope["html"]
    assert "&lt;img" in envelope["html"]


def test_validation_and_crlf_rejection(client: TestClient) -> None:
    bad = client.post(
        "/api/inquiries",
        json=_valid_payload(full_name="", email="neispravan", consent=False),
    )
    assert bad.status_code == 422

    crlf = client.post(
        "/api/inquiries",
        json=_valid_payload(full_name="Test\r\nBcc: victim@example.com"),
    )
    assert crlf.status_code == 422


def test_honeypot_and_admin_auth(client: TestClient, settings: Settings) -> None:
    hp = client.post("/api/inquiries", json=_valid_payload(website="http://bot.invalid"))
    assert hp.status_code == 201

    assert client.get("/api/admin/inquiries").status_code == 401
    ok = client.get("/api/admin/inquiries", headers={"X-Admin-Token": settings.admin_token})
    assert ok.status_code == 200
    assert ok.json()["inquiries"] == []


def test_rate_limiting_ignores_spoofed_xff(tmp_path: Path) -> None:
    limited = TestClient(create_app(_make_settings(tmp_path, rate_limit_max=2)))
    assert limited.post("/api/inquiries", json=_valid_payload(), headers={"X-Forwarded-For": "8.8.8.8"}).status_code == 201
    assert limited.post("/api/inquiries", json=_valid_payload(), headers={"X-Forwarded-For": "8.8.4.4"}).status_code == 201
    assert limited.post("/api/inquiries", json=_valid_payload(), headers={"X-Forwarded-For": "1.1.1.1"}).status_code == 429


def test_body_size_limit_413(tmp_path: Path) -> None:
    tiny = TestClient(create_app(_make_settings(tmp_path, max_body_bytes=256)))
    assert tiny.post("/api/inquiries", json=_valid_payload(message="X" * 1000)).status_code == 413


def test_static_pages_and_webp_media_mime_types(client: TestClient) -> None:
    for route in [
        "/",
        "/politika-privatnosti",
        "/robots.txt",
        "/sitemap.xml",
        "/static/js/vendor/three.min.js",
        "/static/js/glb-loader.js",
        "/static/js/car-materials.js",
    ]:
        r = client.get(route)
        assert r.status_code == 200, f"Route {route} failed with {r.status_code}"

    for media_name in [
        "detail-01-wheel-brakes.webp",
        "detail-02-v8-engine.webp",
        "detail-03-matrix-laser.webp",
        "detail-04-rear-oled-diffuser.webp",
        "og-image.webp",
    ]:
        mr = client.get(f"/static/media/{media_name}")
        assert mr.status_code == 200
        assert mr.headers["content-type"].startswith("image/webp")
        assert mr.headers["x-content-type-options"] == "nosniff"

    glb = client.get("/static/media/valkyr-gt01.glb")
    assert glb.status_code == 200
    assert glb.headers["content-type"].startswith("model/gltf-binary")
    assert glb.headers["x-content-type-options"] == "nosniff"
    assert glb.content[:4] == b"glTF"
