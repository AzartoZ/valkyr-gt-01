"""Strict Pydantic v2 request schema with Serbian validation messages for VALKYR GT-01."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict, EmailStr, TypeAdapter, ValidationError, field_validator

_EMAIL_ADAPTER = TypeAdapter(EmailStr)
_FORBIDDEN_HEADER_CHARS = ("\r", "\n", "\x00")
ALLOWED_INQUIRY_TYPES = {
    "private_presentation",
    "custom_3d_studio",
    "press_media",
    "technical_inquiry",
}


def _clean_single_line(
    value: Any,
    *,
    required: bool,
    min_len: int,
    max_len: int,
    label: str,
) -> str | None:
    if value is None:
        if required:
            raise ValueError(f"Polje „{label}“ je obavezno.")
        return None
    if not isinstance(value, str):
        raise ValueError(f"Polje „{label}“ mora biti tekst.")
    if any(ch in value for ch in _FORBIDDEN_HEADER_CHARS):
        raise ValueError("Polje sadrži nedozvoljene kontrolne znakove.")
    cleaned = value.strip()
    if not cleaned:
        if required:
            raise ValueError(f"Polje „{label}“ je obavezno.")
        return None
    if len(cleaned) < min_len:
        raise ValueError(f"Polje „{label}“ mora imati najmanje {min_len} znaka.")
    if len(cleaned) > max_len:
        raise ValueError(f"Polje „{label}“ može imati najviše {max_len} znakova.")
    return cleaned


class StudioInquiryRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")

    full_name: str
    email: str
    organization: str | None = None
    inquiry_type: str = "private_presentation"
    selected_paint: str = "Grafit tamno siva (#2e333c)"
    selected_finish: str = "Metalik"
    selected_mode: str = "Sport"
    message: str
    consent: bool
    website: str = ""

    @field_validator("full_name", mode="before")
    @classmethod
    def validate_full_name(cls, v: Any) -> str:
        res = _clean_single_line(v, required=True, min_len=2, max_len=120, label="Ime i prezime")
        assert res is not None
        return res

    @field_validator("email", mode="before")
    @classmethod
    def validate_email(cls, v: Any) -> str:
        cleaned = _clean_single_line(v, required=True, min_len=5, max_len=254, label="Email adresa")
        assert cleaned is not None
        try:
            return str(_EMAIL_ADAPTER.validate_python(cleaned))
        except ValidationError as exc:
            raise ValueError("Unesite ispravnu email adresu.") from exc

    @field_validator("organization", mode="before")
    @classmethod
    def validate_organization(cls, v: Any) -> str | None:
        return _clean_single_line(v, required=False, min_len=2, max_len=120, label="Organizacija / Studio")

    @field_validator("inquiry_type", mode="before")
    @classmethod
    def validate_inquiry_type(cls, v: Any) -> str:
        cleaned = _clean_single_line(v, required=True, min_len=3, max_len=60, label="Tip upita")
        assert cleaned is not None
        norm = cleaned.lower()
        if norm not in ALLOWED_INQUIRY_TYPES:
            raise ValueError("Izaberite važeću vrstu studijskog upita.")
        return norm

    @field_validator("selected_paint", mode="before")
    @classmethod
    def validate_paint(cls, v: Any) -> str:
        res = _clean_single_line(v, required=True, min_len=2, max_len=80, label="Izabrana boja")
        assert res is not None
        return res

    @field_validator("selected_finish", mode="before")
    @classmethod
    def validate_finish(cls, v: Any) -> str:
        res = _clean_single_line(v, required=True, min_len=2, max_len=40, label="Finiš laka")
        assert res is not None
        return res

    @field_validator("selected_mode", mode="before")
    @classmethod
    def validate_mode(cls, v: Any) -> str:
        res = _clean_single_line(v, required=True, min_len=2, max_len=40, label="Režim vožnje")
        assert res is not None
        return res

    @field_validator("message", mode="before")
    @classmethod
    def validate_message(cls, v: Any) -> str:
        if v is None or not isinstance(v, str) or not v.strip():
            raise ValueError("Polje „Poruka“ je obavezno.")
        if "\x00" in v:
            raise ValueError("Poruka sadrži nedozvoljene kontrolne znakove.")
        cleaned = v.strip()
        if len(cleaned) < 10:
            raise ValueError("Poruka mora imati najmanje 10 znakova.")
        if len(cleaned) > 3000:
            raise ValueError("Poruka može imati najviše 3000 znakova.")
        return cleaned

    @field_validator("consent", mode="before")
    @classmethod
    def validate_consent(cls, v: Any) -> bool:
        if v is not True:
            raise ValueError("Potrebna je saglasnost sa politikom privatnosti pre slanja.")
        return True

    @field_validator("website", mode="before")
    @classmethod
    def validate_honeypot(cls, v: Any) -> str:
        if v is None:
            return ""
        if not isinstance(v, str):
            return str(v)[:200]
        return v.strip()[:200]
