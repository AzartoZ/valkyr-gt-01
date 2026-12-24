"""Application configuration loaded exclusively from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_dotenv_if_present(env_path: Path) -> None:
    if not env_path.is_file():
        return
    try:
        content = env_path.read_text(encoding="utf-8")
    except OSError:
        return

    for raw_line in content.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()
        if not key:
            continue
        if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
            value = value[1:-1]
        os.environ.setdefault(key, value)


def _get_env_first(*keys: str, default: str = "") -> str:
    for key in keys:
        val = os.environ.get(key)
        if val is not None and val != "":
            return val.strip()
    return default


def _get_int_first(*keys: str, default: int, minimum: int = 1) -> int:
    raw = _get_env_first(*keys, default=str(default))
    try:
        parsed = int(raw)
    except ValueError:
        return default
    return max(minimum, parsed)


def _get_bool_first(*keys: str, default: bool = False) -> bool:
    raw = _get_env_first(*keys, default="")
    if not raw:
        return default
    return raw.lower() in {"1", "true", "yes", "on"}


def _resolve_path(raw_path: str) -> Path:
    path = Path(raw_path)
    if not path.is_absolute():
        return (BASE_DIR / path).resolve()
    return path


@dataclass(frozen=True)
class Settings:
    app_env: str
    app_host: str
    app_port: int
    public_site_url: str
    database_path: Path
    outbox_dir: Path
    static_dir: Path
    contact_to_email: str
    email_provider: str
    mail_from: str
    resend_api_key: str
    smtp_host: str
    smtp_port: int
    smtp_user: str
    smtp_pass: str
    admin_token: str
    allowed_origins: tuple[str, ...]
    rate_limit_max: int
    rate_limit_window_sec: int
    trust_proxy_headers: bool = False
    trusted_proxy_ips: tuple[str, ...] = ()
    max_body_bytes: int = 32_768

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"


def load_settings(*, load_dotenv: bool = True) -> Settings:
    if load_dotenv:
        _load_dotenv_if_present(BASE_DIR / ".env")

    app_env = _get_env_first("APP_ENV", default="development").lower()
    app_host = _get_env_first("APP_HOST", default="127.0.0.1")
    app_port = _get_int_first("APP_PORT", default=8002, minimum=1)
    public_site_url = _get_env_first(
        "PUBLIC_SITE_URL", default="https://valkyr-studio.rs"
    ).rstrip("/")

    database_path = _resolve_path(
        _get_env_first("DATABASE_PATH", default="data/valkyr_gt01.db")
    )
    outbox_dir = _resolve_path(
        _get_env_first("OUTBOX_DIR", default=str(database_path.parent / "outbox"))
    )
    static_dir = (BASE_DIR / "static").resolve()

    contact_to_email = _get_env_first(
        "CONTACT_TO_EMAIL", default="studio@valkyr-studio.rs"
    )
    email_provider = _get_env_first(
        "EMAIL_PROVIDER", "MAIL_PROVIDER", default="local"
    ).lower()
    mail_from = _get_env_first(
        "MAIL_FROM", default="noreply@valkyr-studio.rs"
    )
    resend_api_key = _get_env_first("RESEND_API_KEY", default="")
    smtp_host = _get_env_first("SMTP_HOST", default="")
    smtp_port = _get_int_first("SMTP_PORT", default=587, minimum=1)
    smtp_user = _get_env_first("SMTP_USER", default="")
    smtp_pass = _get_env_first("SMTP_PASS", default="")

    admin_token = _get_env_first("ADMIN_TOKEN", "ADMIN_API_TOKEN", default="")

    raw_origins = _get_env_first("ALLOWED_ORIGINS", default="")
    allowed_origins = tuple(
        origin.strip().rstrip("/")
        for origin in raw_origins.split(",")
        if origin.strip()
    )

    rate_limit_max = _get_int_first(
        "RATE_LIMIT_MAX", "RATE_LIMIT_MAX_REQUESTS", default=5, minimum=1
    )
    rate_limit_window_sec = _get_int_first(
        "RATE_LIMIT_WINDOW_SEC", "RATE_LIMIT_WINDOW_SECONDS", default=600, minimum=1
    )
    trust_proxy_headers = _get_bool_first("TRUST_PROXY_HEADERS", default=False)
    raw_trusted_proxies = _get_env_first("TRUSTED_PROXY_IPS", default="")
    trusted_proxy_ips = tuple(
        ip.strip() for ip in raw_trusted_proxies.split(",") if ip.strip()
    )

    return Settings(
        app_env=app_env,
        app_host=app_host,
        app_port=app_port,
        public_site_url=public_site_url,
        database_path=database_path,
        outbox_dir=outbox_dir,
        static_dir=static_dir,
        contact_to_email=contact_to_email,
        email_provider=email_provider,
        mail_from=mail_from,
        resend_api_key=resend_api_key,
        smtp_host=smtp_host,
        smtp_port=smtp_port,
        smtp_user=smtp_user,
        smtp_pass=smtp_pass,
        admin_token=admin_token,
        allowed_origins=allowed_origins,
        rate_limit_max=rate_limit_max,
        rate_limit_window_sec=rate_limit_window_sec,
        trust_proxy_headers=trust_proxy_headers,
        trusted_proxy_ips=trusted_proxy_ips,
    )
