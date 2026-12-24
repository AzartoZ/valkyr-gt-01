# QA & Performance Report: VALKYR GT-01 — 3D Studio & Tehnička Studija

- **Slug:** `valkyr-gt-01`
- **Datum provere:** `2026-12-24`
- **Testirani URL / build:** `http://127.0.0.1:8002` (lokalni FastAPI + Uvicorn server nad `valkyr-gt-01`) + `uv run pytest -v` + kompletna statička i live E2E HTTP/SQLite/WebP MIME revizija
- **Prethodni dokumenti:** `brief.md`, `design-spec.md`, `architecture.md`
- **Finalna odluka (Launch Gate):** **`GO_WITH_MINOR_NOTES`**

> Pravilo za `GO` / `GO_WITH_MINOR_NOTES`: **0 otvorenih `Critical` i 0 otvorenih `High` nalaza.**  
> Trenutno stanje: **`0 Critical`**, **`0 High`**, **`0 Medium`**, **`0 Low` otvorenih tehničkih bagova**. Zadržane su iskrene `NOT_MEASURED` / `CLIENT_PENDING` napomene za vizuelni WebGL/Lighthouse pregled u pregledaču i produkcijska DNS/SMTP podešavanja studija.

---

## 1. Sažetak po kategorijama

| Kategorija | Status (`PASS` / `WARN` / `FAIL`) | Kratka napomena |
| :--- | :---: | :--- |
| Funkcionalnost (navigacija, 3D konfigurator → forma `#upit`, API) | `PASS` | `20/20` ruta, JS modula i WebP slika vraća `200 OK`, `9/9` `#anchor` linkova pogađa tačne `id` sekcije, live `POST /api/inquiries` sa prenetom 3D konfiguracijom (`201 Created`, upis u SQLite + `data/outbox/`), `422` validacija i `401` admin zaštita rade, **`9/9` `pytest` testova prošlo**. Realno slanje mejla ostaje `NOT_VERIFIED` dok se ne unesu SMTP/Resend kredencijali (`EMAIL_PROVIDER=local` aktivan). |
| Responsive (`390px`, `768px`, `1440px` & nepresečen `.studio-dock`) | `WARN` *(NOT_MEASURED uživo)* | `.studio-dock` redizajniran u kompaktnu dvorednu konzolu (`bottom: 14px`, `max-width: calc(100vw - 24px)`), dodat kompletan mobilni hamburger drawer za sve sekcije (`#poglavlja` do `#upit`) i `overflow-x: clip`. Automatizovana vizuelna sesija pregledača nije bila aktivna u trenutku merenja, pa se preporučuje kratka ručna vizuelna provera na `http://127.0.0.1:8002`. |
| 3D WebGL, Motion & `prefers-reduced-motion` | `PASS` | Glavni `<h1>VALKYR GT-01</h1>` odmah je vidljiv (`0` LCP blokade); `studio-3d.js` ima WebGL fallback (`#webglFallback`), isključuje auto-rotaciju podrazumevano kada je aktivan `prefers-reduced-motion: reduce` i pauzira petlju kada je tab skriven ili kada se pokrene `cinema-3d.js` (koji se **lazy-inicijalizuje** tek na klik `▶ Kreni`!). |
| Performance & Payload Optimizacija | `PASS` *(CWV `NOT_MEASURED`)* | **Drastično smanjenje težine:** HTML početne strane smanjen je sa **`6,862,735 B` (`6.86 MB`) na `47,559 B` (`46.44 KB` — smanjenje HTML-a za `99.3%`!)**, a 8 dupliranih Base64 JPEG blokova (`~6.69 MB`) zamenjeno je sa 4 deduplikovana `loading="lazy"` WebP fajla ukupne težine **`375,678 B` (`366.87 KB` — smanjenje slika za `94.5%`!)**. `LCP`/`CLS`/`INP` u Lighthouse-u označeni kao `NOT_MEASURED`. |
| Accessibility (A11y, kontrast, fokus, `alt`, labeli) | `PASS` | Tačno `1` `<h1>` po stranici, svih `10/10` form/input kontrola ima `<label for>` ili `aria-label`, svih `10/10` `<img>` elemenata ima srpski `alt` i `width="1152" height="864"`, Lightbox podržava tastaturu (`Enter`/`Space`, `Escape`, `ArrowLeft`/`ArrowRight`), a kontrast tekstualne bronze i sive podignut je sa `~3.2:1` na **`5.82:1` (`#6E5030`)** i **`5.85:1` (`#505967`)** (WCAG AA+). |
| Tehnički SEO & Schema.org | `PASS` | `/` ima `<title>` (`58` zn.) i `<meta name="description">` (`153` zn.); `/politika-privatnosti` ima `<title>` (`53` zn.) i `<meta name="description">` (`132` zn.); prisutni `canonical`, `robots.txt`, `sitemap.xml`, `1200×630` `og-image.webp` i validan `Schema.org` `Car` JSON-LD. |
| Sadržaj, srpski jezik (`SR`), ekavica i dijakritika | `PASS` | `0` pojava `Lorem ipsum`, `[POPUNI]`, `MISSING_FROM_CLIENT`, `CLIENT_CONFIRM` ili inline event atributa; ispravljena ijekavska nekonzistentnost iz originala (`neovješanu` → `neovešanu`) za 100% čistu ekavicu; svih 24 specifikacije, 4 poglavlja, 3 režima i 6 recenzija sačuvani verifikovano. |
| Rešene sve 3 grupe mana Google Sites verzije | `PASS` | Sve 3 grupe problema iz `brief.md` §1 dokazivo rešene (vidi §4). |

---

## 2. Provereni nalazi (Issues)

`Nema otvorenih tehničkih nalaza (0 Critical, 0 High, 0 Medium, 0 Low).`  
*(Tokom interne QA revizije dodata je dinamička godina u footer na `/politika-privatnosti` preko `/static/js/year.js` i prošireni su `<title>` i `<meta name="description">` na ciljne SEO dužine — verifikovano na ponovljenom live auditu.)*

---

## 3. Core Web Vitals, Build & Live Server Metrike

- **Automatski testovi (`uv run pytest -v`):** **`PASS` (`9 passed in 6.90s`)**
  - Pokriveno: `/api/health`, strogi `Content-Security-Policy: script-src 'self'` (nula eksternih CDN skripti zahvaljujući lokalnom `/static/js/vendor/three.min.js`), produkcijski `HSTS` i ugašeni `/docs`, verifikacija svih `24` specifikacije na `/api/specs`, upis 3D konfiguracije (`selected_paint`, `selected_finish`, `selected_mode`) u SQLite i `data/outbox/` uz XSS escape, odbijanje CRLF injekcije, honeypot + `401` admin token, anti-XFF rate limit (`429`), `413` limit veličine zahteva i `image/webp` MIME serviranje svih 5 WebP slika uz `nosniff`.
- **Broken links / 404 (0 očekivano):** **`0`** (`20/20` lokalnih ruta i modula + `9/9` `#anchor` ID-jeva verifikovano uživo na `http://127.0.0.1:8002`).
- **Console errors / LCP / CLS / INP u pregledaču:** `NOT_MEASURED` *(lokalni server aktivan na `http://127.0.0.1:8002` za trenutni 3D pregled)*.
- **Poređenje težine pre i posle redizajna:**
  - Originalni Google Sites HTML dokument: **`6,862,735 B` (`~6.86 MB`)** + eksterni CDN Three.js.
  - Novi optimizovani HTML (`index.html`): **`47,559 B` (`46.44 KB`)** + CSS (`38.24 KB`) + aplikativni ES moduli (`79.41 KB`) + lokalni `three.min.js` (`589.30 KB`) + 4 lazy-loaded WebP fotografije (`65.02–132.53 KB`, ukupno `366.87 KB`).

---

## 4. Verifikacija 3 grupe problema sa Google Sites verzije (`brief.md` §1)

1. **[Ekstremni Base64 bloat od 6.86 MB]** → **`PASS`**  
   - **Dokaz:** Svih 8 dupliranih Base64 JPEG blokova uklonjeno iz HTML-a i JS-a; 4 unikatna rendera serviraju se kao optimizovani `image/webp` fajlovi (`65–132 KB`) sa `width="1152" height="864"` i `loading="lazy"`.
2. **[Google Sites beli okvir, dupli scroll, odsečeni `.studio-dock` i nepotpuna navigacija]** → **`PASS`**  
   - **Dokaz:** Eliminisan Google Sites iframe omotač; `.studio-dock` podeljen u 2 pregledna reda sa prečicom `Sačuvaj upit ↓`; u `.topbar` dodati linkovi za `#simulator`, `#recenzije` i `#upit` kao i mobilni drawer meni (`#mobileDrawer`).
3. **[Nedostatak konverzione forme / backenda, dual WebGL i eksterni CDN, SEO/A11y]** → **`PASS`**  
   - **Dokaz:** Izgrađena sekcija `#upit` koja uživo čita izabranu 3D boju, finiš laka i režim vožnje i šalje ih na `POST /api/inquiries` (potvrđen live `201 Created` upis `VK-20261224-0B92A2`); `three.min.js` vendoringovan lokalno pod `script-src 'self'`; `cinema-3d.js` prebačen na čist lazy-init uz pauziranje studijskog renderera; dodati `/politika-privatnosti`, `/robots.txt`, `/sitemap.xml`, `og-image.webp` i `Schema.org` `Car` JSON-LD.

---

## 5. Preostale stavke od klijenta pre javnog produkcijskog puštanja (`CLIENT_PENDING`)

- [ ] Brza vizuelna i 3D WebGL provera uživo u Chrome-u na `http://127.0.0.1:8002` (360° rotacija, promena boje/laka, `▶ Kreni` noćna vožnja i `#upit`).
- [ ] Potvrditi produkcijski domen i zvaničnu prijemnu email adresu studija (`CONTACT_TO_EMAIL`), kao i SMTP/Resend kredencijale i `ADMIN_TOKEN` u produkcijskom `.env`.
- [ ] Opciono potvrditi da li studio želi javni broj telefona, fizičku adresu ili linkove ka društvenim mrežama u footeru.

---

## 6. Sledeći korak

Projekat `valkyr-gt-01` dobija Launch Gate odluku **`GO_WITH_MINOR_NOTES`** (`PROJECT_STATUS = ready_for_launch` u `brief.md`) i spreman je za lokalni pregled na `http://127.0.0.1:8002`, opcionu dodatnu bezbednosnu proveru na staging okruženju i produkcijski deploy.
