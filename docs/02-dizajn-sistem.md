# Design & Motion Spec: VALKYR GT-01 — 3D Studio & Tehnička Studija

- **Slug:** `valkyr-gt-01`
- **Datum:** `2026-12-24`
- **Izvor:** `brief.md`, `architecture.md`
- **Status:** `ready_for_build`

---

## 1. Vizuelni pravac

- **Utisak / karakter brenda (3 prideva):** `skulpturalan, arhitektonski čist, tehnički autoritativan`
- **Koncept („Daylight Architectural Automotive Studio & Nocturne Telemetry“):**
  Zadržavamo prepoznatljivi kontrast originalne studije **VALKYR GT-01**: svetao dnevni fotografski studio (`#e7eaee` → `#dde1e7`) u kome tamno-grafitna karbonska skulptura automobila, oštra `Cinzel` / `Space Grotesk` / `JetBrains Mono` tipografija i detalji od brušene bronze dobijaju maksimalnu čitljivost, uz dramatičan prelaz u tamni noćni 3D bulevar (`#090c12`) kada korisnik pokrene `▶ Kreni`.
- **Pravilo prvih 5 sekundi (iznad pregiba):**
  Posetilac odmah vidi: (1) *šta je projekat* (`Koncept Hiperautomobil · 2026 — VALKYR GT-01`), (2) *ključne performanse* (`920 KS · 2.4 s · 356 km/h`), (3) *živ interaktivni 360° 3D model* sa nepresečenim kontrolnim dokom i (4) *jasne akcije* (`▶ Kreni` za 3D vožnju + `Zakaži prezentaciju / Upit` u navigaciji).
- **Šta izbegavamo i ispravljamo u odnosu na Google Sites verziju:**
  - **Bez 6.86 MB Base64 HTML-a:** Sve 4 makro fotografije su eksterni `WebP` fajlovi (`66–135 KB`) sa `aspect-ratio: 4 / 3` i eksplicitnim `width="1152" height="864"` (0 CLS skokova).
  - **Bez odsečenog `.studio-dock` panela:** Umesto 19 kontrola naguranih u jednu pilulu koja puca na manjim visinama/širinama, Studio Dock je organizovan u **kompaktnu dvorednu/grupisanu staklenu konzolu** (Red 1: kadrovi kamere + `▶ Kreni`; Red 2: boje/lak + svetla/krilo/rotacija/zum; na mobilnom `390px` horizontalno skrolabilna traka kadrova + kompaktna fioka boja bez prelivanja ekrana!).
  - **Ispravljen WCAG AA kontrast:** Svetla bronza `#9e7b56` i bleda siva `#767f8e` imale su kontrast `~3.2:1` na `#e7eaee`. Za tekstualne oznake uvodimo `--accent-bronze-text: #6E5030` (`5.82:1` na `#e7eaee`, `7.25:1` na belom) i `--ink-muted: #505967` (`5.85:1` na `#e7eaee`), dok `#9e7b56` ostaje za dekorativne linije, tačke i progres barove.

---

## 2. Design Tokens (`static/css/tokens.css`)

### Boje (proveren WCAG AA kontrast >= 4.5:1)

| Token | Hex / Vrednost | Namena | Proveren kontrast |
| :--- | :--- | :--- | :--- |
| `--bg-light` | `#E7EAEE` | Glavna svetla studijska pozadina | — |
| `--bg-mid` | `#DDE1E7` | Prelazni ton studijske pozadine | — |
| `--bg-surface` | `rgba(255, 255, 255, 0.82)` | Staklene HUD kartice i Studio Dock | — |
| `--bg-card` | `#FFFFFF` | Kartice detalja, telemetrije, specifikacija i forme | — |
| `--bg-dark` | `#151920` | Tamna KPI traka, footer i cinema HUD | `15.4:1` sa `#F4F6F8` (AAA) |
| `--ink-primary` | `#16191F` | Glavni naslovi, vrednosti i aktivna dugmad | `14.1:1` na `#E7EAEE` / `17.4:1` na `#FFFFFF` (AAA) |
| `--ink-secondary` | `#3F4652` | Paragrafi i opisi | `7.52:1` na `#E7EAEE` / `9.30:1` na `#FFFFFF` (AAA) |
| `--ink-muted` | `#505967` | Meta oznake, jedinice i sekundarne labele | `5.85:1` na `#E7EAEE` / `7.22:1` na `#FFFFFF` (AA+/AAA) |
| `--accent-bronze` | `#9E7B56` | Dekorativne ivice, aktivni okviri boja, pin tačke i barovi | Dekorativni / UI grafički akcent (`>= 3.2:1`) |
| `--accent-bronze-text` | `#6E5030` | **WCAG AA bronza za tekst** (eyebrow, kicker, „Uvećaj ↗“) | `5.82:1` na `#E7EAEE` / `7.25:1` na `#FFFFFF` (AA+/AAA) |
| `--color-error` | `#B42318` | Validacione greške u formi `#upit` | `6.12:1` na `#FFFFFF` (AA+) |
| `--color-success` | `#116530` | Potvrda uspešno primljenog studijskog upita | `6.85:1` na `#FFFFFF` (AA+) |

```css
:root {
  --bg-light: #E7EAEE;
  --bg-mid: #DDE1E7;
  --bg-surface: rgba(255, 255, 255, 0.84);
  --bg-card: #FFFFFF;
  --bg-dark: #151920;
  --ink-primary: #16191F;
  --ink-secondary: #3F4652;
  --ink-muted: #505967;
  --ink-on-dark: #F4F6F8;
  --ink-on-dark-muted: #B8C0CC;
  --accent: #2C313A;
  --accent-bronze: #9E7B56;
  --accent-bronze-text: #6E5030;
  --line: rgba(22, 25, 31, 0.13);
  --line-strong: rgba(22, 25, 31, 0.28);
  --color-error: #B42318;
  --color-error-bg: #FEF3F2;
  --color-success: #116530;
  --color-success-bg: #ECFDF3;

  --font-display: 'Cinzel', 'Cormorant Garamond', Georgia, serif;
  --font-editorial: 'Cormorant Garamond', Georgia, serif;
  --font-sans: 'Space Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;

  --topbar-height: 72px;
  --container-max: 1240px;
  --radius-lg: 20px;
  --radius-md: 12px;
  --radius-sm: 8px;
  --shadow-soft: 0 22px 54px rgba(20, 24, 32, 0.10);
  --focus-ring: 0 0 0 3px rgba(110, 80, 48, 0.38);
}
```

### Tipografija i SR dijakritika
- Google Fonts sa `latin-ext` podrškom i `display=swap`: `Space Grotesk` (svi srpski znakovi `č ć ž š đ`), `Cormorant Garamond`, `Cinzel` i `JetBrains Mono`.
- Jezička doslednost: 100% ekavica na svim karticama i u Lightbox opisima (`neovešanu masu`, `oslanjanje`, `osvetljenje`).

---

## 3. Struktura stranica i sekcija (Wireframe redosled)

### `/` — Glavna 3D Studio stranica (`static/index.html`)
1. **Skip Link + Scroll Progress Rail + Fixed Topbar (`72px`):**
   - Brend `VALKYR · GT-01 Studio`, 7 navigacionih linkova (`3D Studija`, `Detalji`, `Režimi`, `Specifikacije`, `Simulator`, `Recenzije`, `Studio Upit`), akciona dugmad `▶ Kreni` i `360° Reset`, plus mobilni hamburger meni (`44×44px`, `Escape` zatvaranje) ispod `1080px`.
2. **Sticky 3D WebGL Studio Stage (`#top` / `#showcaseWrapper`):**
   - Gornji HUD: `Koncept Hiperautomobil · 2026`, `<h1>VALKYR GT-01</h1>` (odmah vidljiv), podnaslov i 3 mini-statistike (`920 KS`, `2.4 s`, `356 km/h`).
   - Središnji `<canvas id="car-canvas">` sa unapređenom skulpturalnom Three.js geometrijom hiperautomobila (glatkiji profil karoserije, izvajani blatobrani, kočione čeljusti, aktivno zadnje krilo, Matrix farovi i zadnja OLED traka) + graciozni statički vizuelni fallback ako WebGL nije podržan.
   - **Redizajnirani 3D Studio Dock (`.studio-dock`):** Kompaktni dvoredni stakleni panel unutar sigurnih margina (`bottom: 14px`, nikad odsečen):
     - *Gornji red:* 5 kamera (`Pregled`, `Aero`, `Motor`, `Točak`, `Svetla`) + `▶ Kreni` + `Zatraži konfiguraciju ↓`.
     - *Donji red:* 6 kružnih boja (`Grafit`, `Titanijum`, `Obsidijan`, `Ponoćno plava`, `Smaragdna`, `Bordo`) + custom `<input type="color">` + ciklus laka (`Metalik`/`Saten`/`Mat`) + prekidači `Svetla`, `Krilo`, `Rotacija` i `Zum +/−`.
3. **4 Scroll-Linked 3D Poglavlja (`#poglavlja`):**
   - `01 / Aerodinamika`, `02 / Motor & Pogon`, `03 / Gume & Kočnice`, `04 / Svetlosni potpis` — levo poglavlje kartica, desno prateća WebP mini-kartica + press utisak, u sredini 3D model sa dinamičkim 3D-na-2D SVG strelicama i `.spec-pin` oznakama. Na mobilnom (`< 820px`) kartice se uredno slažu ispod/preko 3D prikaza bez preklapanja teksta.
4. **Tamna KPI Traka (`.kpi-ribbon`):** `920 KS`, `2.4 s`, `356 km/h`, `1.440 kg`, `840 kg` (`5` kolona desktop → `2–3` tablet/mobile).
5. **Makro studija detalja & Lightbox (`#detalji`):** `2×2` grid (`1` kolona na mobilnom) sa 4 eksterna `WebP` rendera (`width="1152" height="864"`, `loading="lazy"`) i pristupačnim `<div id="lightbox" role="dialog" aria-modal="true">` sa tastaturnom navigacijom (`Escape`, `ArrowLeft`, `ArrowRight`).
6. **Dinamički režimi vožnje (`#rezimi`):** Prekidač `Comfort` | `Sport` | `Track` (`role="tablist"`) koji ažurira 4 telemetrijske kartice i 3D visinu oslanjanja/krilo.
7. **Tehničke specifikacije (`#specifikacije`):** `2×2` mreža kategorija (`Pogonski sklop`, `Performanse`, `Dimenzije & Masa`, `Točkovi & Oslanjanje`) — svih 24 specifikacije.
8. **Simulator performansi & V8 Zvučni studio (`#simulator`):** Levo klizač brzine (`100–350 km/h` sa `<label for="speedSlider">`), desno Web Audio V8 kontrola (`▶ Turiraj V8`, `Ambijent: ON/OFF`, izbor numere).
9. **Recenzije i Inženjerski naglasci (`#recenzije`):** Filter dugmad (`Sve`, `Performanse`, `Dizajn`, `Tehnologija`) za 6 kartica recenzija + 3 inženjerske kartice (`01 Šasija`, `02 Termika`, `03 Kokpit`).
10. **Studio Upit & Rezervacija Prezentacije (`#upit`):**
    - Levo: Živi pregled trenutno izabrane 3D konfiguracije posetioca (aktivna boja sa kolor uzorkom, završna obrada laka i režim vožnje) + objašnjenje šta obuhvata privatna 3D prezentacija ili narudžbina custom 3D WebGL studija.
    - Desno: Forma povezana na `POST /api/inquiries` (`full_name`, `email`, `organization` opciono, `inquiry_type`, automatski popunjena/izmenjiva konfiguracija `selected_paint` / `selected_finish` / `selected_mode`, `message`, `consent` checkbox sa linkom ka `/politika-privatnosti` i skriveni `website` honeypot).
11. **Fullscreen Noćna 3D Vožnja (`#cinemaOverlay`):** Lazy-initialized drugi WebGL renderer koji se kreira/pokreće samo na `▶ Kreni` i zaustavlja na `× Zatvori` ili `Escape`.
12. **Footer:** `VALKYR GT-01`, brzi linkovi, link ka `/politika-privatnosti` i dinamička godina (`data-current-year`).

### `/politika-privatnosti` (`static/politika-privatnosti.html`)
- Arhitektonski čista stranica politike privatnosti u istom studijskom identitetu (`Cinzel` + `Space Grotesk`), sa objašnjenjem obrade podataka iz forme `#upit`, čuvanja u lokalnoj bazi i pravima korisnika.

---

## 4. Komponente i stanja (States)

- **Kontrole i dugmad:** Sve primarne kontrole i navigacioni linkovi imaju dodirnu zonu `>= 44px` na mobilnim uređajima i jasan `:focus-visible` prsten (`--focus-ring`).
- **Forma (`#studio-inquiry-form`):** `<label for="...">` na svakom polju, klijentska i serverska (`422`) validacija na srpskom jeziku, `loading` stanje tokom slanja i `success` kartica sa referentnim kodom (`VK-YYYYMMDD-...`).
- **Lightbox i Cinema Overlay:** `role="dialog"`, `aria-modal="true"`, `Escape` zatvaranje i vraćanje fokusa na dugme koje je otvorilo modal.

---

## 5. Motion & 3D Spec

| Element | Trigger | Efekat | Trajanje / Easing | `prefers-reduced-motion` pravilo |
| :--- | :--- | :--- | :--- | :--- |
| Hero `<h1>` i mini-statistike | Initial paint | **Odmah vidljivi (`opacity: 1`)** | `0ms` | Uvek odmah vidljivi |
| 3D Studio WebGL (`#car-canvas`) | Drag / Preset / Scroll | Interpolacija orbite kamere, visine šasije i ugla krila (`requestAnimationFrame`, pauza kad je tab skriven ili ispod 3D zone) | Glatki damping | Auto-rotacija **isključena** podrazumevano; prelazi kamere brzi i mirni |
| 3D SVG Callout linije i `.spec-pin` | Aktivno poglavlje | `opacity` + `translateY(10px -> 0)` | `400ms cubic-bezier(0.22, 1, 0.36, 1)` | Trenutni prikaz bez pulsirajućih prstenova |
| Noćna 3D vožnja (`#cinemaCanvas`) | Klik na `▶ Kreni` | **Lazy-init** WebGL scene noćnog bulevara, 5 kamera i AI saobraćaja; pauza/gašenje pri zatvaranju | Samo dok je modal otvoren | Smanjena brzina kamere, bez naglog shake efekta |
| Kartice i slike u galeriji | Hover / Focus | `translateY(-4px)` / `scale(1.03)` | `250ms ease-out` | Bez skaliranja i pomeranja |

---

## 6. Slike i medijski zahtevi

- `static/media/detail-01-wheel-brakes.webp` (`1152×864`, `95.3 KB`)
- `static/media/detail-02-v8-engine.webp` (`1152×864`, `135.7 KB`)
- `static/media/detail-03-matrix-laser.webp` (`1152×864`, `78.1 KB`)
- `static/media/detail-04-rear-oled-diffuser.webp` (`1152×864`, `66.6 KB`)
- `static/media/og-image.webp` (`1200×630`, `< 90 KB`) + `static/favicon.svg`
- Sve `<img>` oznake imaju eksplicitne `width="1152" height="864"`, `loading="lazy"`, `decoding="async"` i precizne srpske `alt` opise.
