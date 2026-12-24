# Architecture & Deploy Plan: VALKYR GT-01 — 3D Studio & Tehnička Studija

- **Slug:** `valkyr-gt-01`
- **Datum:** `2026-12-24`
- **Izvor:** `brief.md`
- **Repo / App folder (`APP_PATH`):** `valkyr-gt-01`
- **Lokalni razvojni port:** `http://127.0.0.1:8002`
- **Status (`ARCH_STATUS`):** `implemented`

---

## 1. Tech Stack i obrazloženje

- **Frontend & 3D Engine:** Modularni **HTML5 + CSS3** (`tokens.css`, `styles.css`, WCAG AA kontrast, `Cinzel` + `Cormorant Garamond` + `Space Grotesk` + `JetBrains Mono` sa `latin-ext` podrškom) + lokalno vendored **Three.js** (`static/js/vendor/three.min.js`, nula eksternih JS CDN-ova) + **Vanilla ES Modules** (`audio-v8.js`, `studio-3d.js`, `cinema-3d.js`, `inquiry.js`, `main.js`).
- **Optimizacija medija:** Sve 4 originalne Base64 JPEG fotografije izdvojene i konvertovane u `WebP` (`static/media/detail-01-wheel-brakes.webp`..`detail-04-rear-oled-diffuser.webp`, ukupno `~367 KB` umesto `6.69 MB` inline Base64 teksta) + `static/media/og-image.webp` (`1200×630`).
- **Backend / API:** **Python 3.12** (`uv`) + **FastAPI** + **Uvicorn** + **Pydantic v2** (srpske poruke o validaciji, CRLF i XSS zaštita, honeypot, IP sliding-window rate limiter, ASGI `BodySizeLimitMiddleware`, HTTP security headeri).
- **Baza / Storage:** **SQLite** (`data/valkyr_gt01.db` u WAL režimu, isključivo parametrizovani upiti) za čuvanje studijskih i konfiguracionih upita (`studio_inquiries`).
- **Email / Forme servis:** `app/mailer.py` sa podrškom za **Resend API**, **SMTP** i bezbedni lokalni `data/outbox/` JSON fallback (`EMAIL_PROVIDER=local` podrazumevano).
- **Zašto baš ovaj stack:** Zadržava kompletnu interaktivnu 3D WebGL i Web Audio magiju originalnog koncepta uz 94%+ manji HTML/media payload, strogi `script-src 'self'` CSP i punokrvni FastAPI + SQLite backend za prijem konfiguracionih upita.

---

## 2. Struktura koda i razgraničenje vlasništva fajlova

```text
valkyr-gt-01/
├── pyproject.toml                   # [backend-sloj] Python 3.12 + uv zavisnosti
├── .env.example                     # [backend-sloj] Dokumentovane env promenljive
├── .gitignore                       # [backend-sloj] Ignoriše .venv, .env, data/*.db, data/outbox/
├── README.md                        # [dokumentacija] Uputstvo za pokretanje i testiranje
├── data/                            # [runtime] SQLite baza (valkyr_gt01.db) i data/outbox/
├── app/                             # [backend-sloj] FastAPI aplikacija
│   ├── __init__.py
│   ├── main.py                      # Rute (/, /politika-privatnosti, /robots.txt, /sitemap.xml, /api/*, /static)
│   ├── config.py                    # Env podešavanja (podrazumevani port 8002)
│   ├── database.py                  # SQLite tabela studio_inquiries
│   ├── schemas.py                   # Pydantic v2 StudioInquiryRequest sa srpskim validacionim porukama
│   ├── security.py                  # SecurityHeadersMiddleware, BodySizeLimitMiddleware, RateLimiter, Admin auth
│   ├── mailer.py                    # Resend / SMTP / local_outbox email adapter
│   └── specs_data.py                # Verifikovanih 24 specifikacija, 3 režima vožnje, 6 boja, 4 poglavlja i 6 recenzija
├── tests/                           # [test-sloj] Pytest + FastAPI TestClient testovi
│   └── test_api.py
├── deploy/                          # [infra-sloj] Produkcijski deploy šabloni
│   ├── Dockerfile
│   ├── nginx.conf.example
│   └── _headers.example
└── static/                          # [frontend-sloj] Kompletan klijentski interfejs, 3D/Audio moduli i WebP mediji
    ├── index.html                   # Glavna stranica (SEO, OG, Schema.org Product/Car JSON-LD)
    ├── politika-privatnosti.html    # Stranica politike privatnosti
    ├── robots.txt
    ├── sitemap.xml
    ├── favicon.svg                  # Vektorski VALKYR GT-01 monogram
    ├── css/
    │   ├── tokens.css               # Design tokeni (studijska svetla paleta, WCAG AA bronza i grafit)
    │   └── styles.css               # Sticky 3D stage, nepresečeni Studio Dock, galerija, simulator, cinema HUD, responsive
    ├── js/
    │   ├── vendor/
    │   │   └── three.min.js         # Lokalno hostovan Three.js (nula eksternih skript CDN-ova)
    │   ├── audio-v8.js              # Proceduralni Web Audio V8 motor + 3 ambijentalne numere
    │   ├── studio-3d.js             # Unapređena 3D WebGL studijska scena, kamera, boje/lakovi, krilo, SVG pinovi
    │   ├── cinema-3d.js             # Lazy-init 3D noćni grad, AI saobraćaj i preticanje, 5 kadrova i telemetrija
    │   ├── inquiry.js               # Povezivanje 3D konfiguratora sa formom #upit i fetch POST /api/inquiries
    │   └── main.js                  # Navigacija, mobile drawer, lightbox, režimi vožnje, simulator brzine, filter recenzija
    └── media/
        ├── detail-01-wheel-brakes.webp
        ├── detail-02-v8-engine.webp
        ├── detail-03-matrix-laser.webp
        ├── detail-04-rear-oled-diffuser.webp
        └── og-image.webp            # 1200x630 Open Graph kartica
```

---

## 3. API / Backend ugovori

### 3.1 `GET /api/health`
- Vraća `200 OK`: `{ "ok": true, "service": "valkyr-gt01-api", "status": "healthy", "db": "ok" }`.

### 3.2 `GET /api/specs`
- Vraća sve verifikovane podatke koncepta (`hero_stats`, `drive_modes`, `paint_presets`, `chapters`, `specifications` — 4 grupe / 24 stavke, `reviews` — 6 stavki).

### 3.3 `POST /api/inquiries`
- **Namena:** Slanje upita za privatnu 3D prezentaciju, narudžbinu 3D WebGL studija ili press materijal, uz sačuvanu aktivnu konfiguraciju iz 3D studija.
- **Payload (JSON):**
  ```json
  {
    "full_name": "Nikola Jovanović",
    "email": "nikola@studio.rs",
    "organization": "Forma Design",
    "inquiry_type": "private_presentation",
    "selected_paint": "Grafit tamno siva (#2e333c)",
    "selected_finish": "Metalik",
    "selected_mode": "Sport",
    "message": "Zainteresovani smo za privatnu prezentaciju 3D studija i tehničku dokumentaciju.",
    "consent": true,
    "website": ""
  }
  ```
- **Dozvoljeni `inquiry_type`:** `"private_presentation"` | `"custom_3d_studio"` | `"press_media"` | `"technical_inquiry"`
- **Bezbednost:** `website` honeypot (tihi `201 Created` bez upisa), IP rate limit (`5` / `600s` → `429`), CRLF zabrana, HTML escape u emailu, limit tela `32 KB` (`413`), obavezan `consent === true`.
- **Odgovori:**
  - `201 Created`: `{ "ok": true, "inquiry_id": "VK-YYYYMMDD-XXXXXX", "message": "..." }`
  - `422 Unprocessable Entity`: `{ "ok": false, "error": "validation_error", "message": "...", "errors": { ... } }`
  - `429 Too Many Requests`: `{ "ok": false, "error": "rate_limited", "message": "..." }`

### 3.4 `GET /api/admin/inquiries`
- Zaštićen `X-Admin-Token` zaglavljem (`secrets.compare_digest`); vraća `401 Unauthorized` bez validnog tokena.

---

## 4. Environment Variables (`.env.example`)

| Promenljiva | Gde se koristi | Opis | Obavezna |
| :--- | :--- | :--- | :---: |
| `APP_ENV` | Backend | `development` ili `production` | Da |
| `APP_HOST` | Backend | Host bind (`127.0.0.1` lokalno) | Ne |
| `APP_PORT` | Backend | Port (`8002` podrazumevano) | Ne |
| `PUBLIC_SITE_URL` | SEO / Backend | Kanonski URL (`https://valkyr-studio.rs` ili produkcijski domen) | Da |
| `DATABASE_PATH` | Backend | Putanja SQLite baze (`data/valkyr_gt01.db`) | Da |
| `CONTACT_TO_EMAIL` | Mailer | Prijemni email studija | Da |
| `EMAIL_PROVIDER` | Mailer | `local`, `resend` ili `smtp` | Da |
| `MAIL_FROM` | Mailer | Verifikovana pošiljalac adresa | Da |
| `RESEND_API_KEY` | Mailer | API ključ za Resend | Opciono |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Mailer | SMTP parametri | Opciono |
| `ADMIN_TOKEN` | Security | Tajni token za `GET /api/admin/inquiries` | Da (u prod) |
| `TRUST_PROXY_HEADERS` / `TRUSTED_PROXY_IPS` | Security | Isključeno lokalno (`false`) | Ne |

---

## 5. Osnovna bezbednost & HTTP headers (Baseline)

- [ ] Eksplicitna registracija MIME tipova (`image/webp`, `image/svg+xml`, `video/webm`, `model/gltf-binary`) pre `StaticFiles`
- [ ] `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- [ ] Strogi `Content-Security-Policy` sa **lokalnim** `script-src 'self'` (zahvaljujući lokalno hostovanom `three.min.js`!), `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`, `font-src 'self' https://fonts.gstatic.com`, `img-src 'self' data: blob:`, `connect-src 'self'`, `frame-ancestors 'self'`
- [ ] `Strict-Transport-Security` u produkciji i ugašeni `/docs` i `/openapi.json` u produkciji

---

## 6. Deploy, DNS, Backup i Rollback

- **Lokalno pokretanje:** `uv run uvicorn app.main:app --host 127.0.0.1 --port 8002`
- **Automatski testovi:** `uv run pytest -v`
- **DNS napomena:** Pri povezivanju domena menjati samo `A` / `AAAA` / `CNAME` zapise za `@` i `www` — **nikada ne brisati niti menjati `MX`, `SPF`, `DKIM` i `DMARC` zapise klijenta!**
- **Backup & Rollback:** Dnevni SQLite backup + verzionisani Docker image za povratak na prethodnu verziju za `< 60s`.
