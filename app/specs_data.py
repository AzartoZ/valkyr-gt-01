"""Verified technical specifications and studio configuration presets for VALKYR GT-01."""

from __future__ import annotations

from typing import Any


def get_specs_data() -> dict[str, Any]:
    return {
        "model": "VALKYR GT-01",
        "subtitle": "Koncept Hiperautomobil · 2026",
        "hero_stats": [
            {"value": "920 KS", "label": "Hibridni V8"},
            {"value": "2.4 s", "label": "0–100 km/h"},
            {"value": "356 km/h", "label": "Maks. brzina"},
            {"value": "1.440 kg", "label": "Masa vozila"},
            {"value": "840 kg", "label": "Aero potisak"},
        ],
        "paint_presets": [
            {"hex": "#2e333c", "name": "Grafit tamno siva"},
            {"hex": "#5a6370", "name": "Titanijum srebrna"},
            {"hex": "#181b20", "name": "Obsidijan crna"},
            {"hex": "#1e3454", "name": "Ponoćno plava"},
            {"hex": "#203d34", "name": "Smaragdno zelena"},
            {"hex": "#5c1f29", "name": "Bordo karbon"},
        ],
        "finishes": ["Metalik", "Saten", "Mat"],
        "drive_modes": {
            "comfort": {"power": "680 KS", "ride_height": "122 mm", "wing_angle": "4°", "shift_ms": "110 ms"},
            "sport": {"power": "840 KS", "ride_height": "102 mm", "wing_angle": "11°", "shift_ms": "68 ms"},
            "track": {"power": "920 KS", "ride_height": "78 mm", "wing_angle": "22°", "shift_ms": "39 ms"},
        },
        "specifications": [
            {
                "category": "Pogonski sklop",
                "items": [
                    {"label": "Arhitektura motora", "value": "4.0L V8 Twin-Turbo + e-motor"},
                    {"label": "Maksimalna snaga", "value": "920 KS (677 kW)"},
                    {"label": "Obrtni moment", "value": "980 Nm @ 3.000–6.200 o/min"},
                    {"label": "Menjač", "value": "8-stepeni DCT, poluge na volanu"},
                    {"label": "Pogon", "value": "AWD sa vektorisanjem momenta"},
                    {"label": "Baterija (hibrid)", "value": "6.8 kWh Li-ion, 800 V"},
                ],
            },
            {
                "category": "Performanse",
                "items": [
                    {"label": "Ubrzanje 0–100 km/h", "value": "2.4 s"},
                    {"label": "Ubrzanje 0–200 km/h", "value": "6.9 s"},
                    {"label": "Maksimalna brzina", "value": "356 km/h"},
                    {"label": "Kočenje 100–0 km/h", "value": "28.6 m"},
                    {"label": "Električni domet", "value": "28 km (tihi režim)"},
                    {"label": "Odnos snage i mase", "value": "639 KS / toni"},
                ],
            },
            {
                "category": "Dimenzije & Masa",
                "items": [
                    {"label": "Dužina", "value": "4.580 mm"},
                    {"label": "Širina (bez retrovizora)", "value": "2.010 mm"},
                    {"label": "Visina", "value": "1.185 mm"},
                    {"label": "Međuosovinsko rastojanje", "value": "2.710 mm"},
                    {"label": "Masa praznog vozila", "value": "1.440 kg"},
                    {"label": "Šasija", "value": "Karbonski monokok"},
                ],
            },
            {
                "category": "Točkovi & Oslanjanje",
                "items": [
                    {"label": "Prednje gume", "value": "265/35 ZR20"},
                    {"label": "Zadnje gume", "value": "335/30 ZR21"},
                    {"label": "Prednje kočnice", "value": "420 mm CCM, 6-klipne"},
                    {"label": "Zadnje kočnice", "value": "390 mm CCM, 4-klipne"},
                    {"label": "Oslanjanje", "value": "Push-rod aktivni amortizeri"},
                    {"label": "Upravljanje", "value": "Elektro-hidraulično + zadnja osovina"},
                ],
            },
        ],
    }
