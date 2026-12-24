# Project Brief: VALKYR GT-01 — 3D Studio & Tehnička Studija

- **Slug:** `valkyr-gt-01`
- **Datum kreiranja:** `2026-12-24`
- **Status projekta:** `ready_for_launch` *(QA revizija prošla sa odlukom `GO_WITH_MINOR_NOTES` — HTML smanjen sa `6.86 MB` na `46.44 KB`, `9/9` pytest testova i live HTTP/WebP/SQLite provere prošle, 0 otvorenih tehničkih nalaza)*
- **Tržište / Jezik:** `Srbija` / `SR` *(srpski latinični tekst sa `latin-ext` podrškom za `č ć ž š đ`, uz autentične automobilske oznake režima `Comfort` / `Sport` / `Track` i nazive audio numera)*
- **Niša:** `automotive_3d_showcase` *(Interaktivni 3D WebGL automobilski studio & inženjerska koncept studija)*
- **Grad / Država:** `Srbija (Digitalni 3D Studio)` *(fizička adresa salona/studija: `MISSING_FROM_CLIENT`)*
- **Postojeći sajt:** Inicijalni Google Sites prototip
- **Izvor podataka:** Analiza i ekstrakcija izvornog HTML/CSS/JS prototipa

---

## 1. Cilj sajta i konverzija

- **Primarni cilj (1 glavna akcija):** Interaktivno 3D konfigurisanje koncepta **VALKYR GT-01** (izbor boje karoserije, završne obrade laka i režima vožnje) i slanje **upita za privatnu 3D/studijsku prezentaciju, press-kit ili narudžbinu 3D vizualizacije** (`#upit` → `POST /api/inquiries`, sa automatski prenetom izabranom 3D konfiguracijom).
- **Sekundarni cilj:** Istraživanje 4 tehnička poglavlja sa 3D-na-2D SVG strelicama (`Aerodinamika`, `Motor & Pogon`, `Gume & Kočnice`, `Svetlosni potpis`), pokretanje **noćne 3D kinematografske vožnje (`▶ Kreni`)** i testiranje simulatora brzine i Web Audio V8 zvučnog studija.
- **Ciljna publika:**
  - Automobilski entuzijasti, industrijski dizajneri, klijenti koji naručuju napredne interaktivne 3D/WebGL produkte prezentacije, kao i mediji/kolekcionari zainteresovani za koncept studiju VALKYR GT-01.
- **Ključni problemi Google Sites verzije koje OBAVEZNO rešavamo u redizajnu:**
  1. **[Ekstremna težina HTML-a — 6.86 MB zbog dupliranog Base64 koda]:** Sve 4 makro fotografije (`1152×864`, ~554–730 KB svaka) ugrađene su direktno u HTML kao Base64 stringovi **i duplirane drugi put** u `lightboxData` nizu (`8` Base64 blokova = `~6.69 MB` teksta u jednom HTML fajlu!). **Rešenje:** Izdvajanje i deduplikacija u 4 eksterna optimizovana `WebP` fajla u `static/media/` (`66–135 KB`, ukupno `~367 KB` — **smanjenje za >94%**), uz `width="1152" height="864"` i `loading="lazy"`.
  2. **[Google Sites iframe problemi, odsečen `.studio-dock` i nepotpuna navigacija]:** Google Sites dodaje suvišan beli gornji baner iznad `.topbar` navigacije i duple skrol trake, dok donji `.studio-dock` gura čak 19 kontrola u jedan red koji se prelama i **odseca na dnu ekrana**, a glavnoj navigaciji nedostaju linkovi ka `#simulator`, `#recenzije`, `#upit` i mobilni meni za telefone (`390px`). **Rešenje:** Samostalna web aplikacija bez iframe-a, ergonomski responzivni dvoredni/kompaktni 3D Studio Dock koji nikad ne izlazi van ekrana, kompletirana navigacija sa mobilnim drawerom i svim `>= 44px` dodirnim zonama.
  3. **[Nula konverzije / backenda, dva stalno aktivna WebGL renderera, eksterni CDN skript i nedostatak SEO/A11y]:** Originalni sajt nema nikakvu kontakt/upit sekciju niti politiku privatnosti, učitava `three.min.js` sa eksternog CDN-a, drži dva `THREE.WebGLRenderer` konteksta, ima slab kontrast bronzanih i sivih oznaka (`#9e7b56` i `#767f8e` na `#e7eaee` < `4.5:1`), nema `<meta name="description">`, Open Graph, `Schema.org`, dinamičku godinu u footeru ni `prefers-reduced-motion` zaštitu. **Rešenje:** Nova sekcija **Studio Upit & Konfiguracija (`#upit`)** povezana na FastAPI + SQLite (`POST /api/inquiries`), lokalno hostovan `three.min.js` (strogi `script-src 'self'` CSP!), unapređena skulpturalna 3D geometrija u studiju + **lazy-init** drugog WebGL renderera samo dok je otvoren kinematografski mod (`▶ Kreni`), WCAG AA kontrast (`>= 4.5:1`), kompletan SEO + JSON-LD i `/politika-privatnosti`.

---

## 2. Obim rada (Scope)

- **Tip sajta:** Interaktivni 3D WebGL showcase & tehnička studija sa ugrađenim konfiguratorom, kinematografskom 3D noćnom vožnjom, Web Audio V8 sintisajzerom, backend sistemom za studijske upite i stranicom politike privatnosti.
- **Spisak stranica / sekcija (Sitemap):**
  - `/` — **Glavna 3D Studio stranica (`lang="sr"`):**
    1. **Fixed Topbar:** Brend `VALKYR · GT-01 Studio`, navigacija (`3D Studija`, `Detalji`, `Režimi`, `Specifikacije`, `Simulator`, `Recenzije`, `Upit`), akcije `▶ Kreni` i `Slobodna 3D rotacija` + pristupačni mobilni meni.
    2. **Sticky 3D WebGL Studio & Ergonomski Studio Dock (`#top` / `#showcaseWrapper`):** `<h1>VALKYR GT-01</h1>`, podnaslov, 3 mini-statistike (`920 KS`, `2.4 s`, `356 km/h`), interaktivna 360° 3D scena i redizajnirani nepresečeni Studio Dock (5 kadrova kamere, svetla, aktivno krilo, auto-rotacija, zum, 6 fabričkih boja + custom color picker + 3 laka `Metalik`/`Saten`/`Mat`, `▶ Kreni`).
    3. **4 Scroll-Linked 3D Poglavlja sa 3D-na-2D SVG pinovima (`#poglavlja`):** `01 Aerodinamika`, `02 Motor & Pogon`, `03 Gume & Kočnice`, `04 Svetlosni potpis` (svako sa metrikama, mini WebP karticom za lightbox, citatom i interaktivnim 3D okidačem).
    4. **Tamna KPI traka:** `920 KS`, `2.4 s`, `356 km/h`, `1.440 kg`, `840 kg`.
    5. **Makro studija detalja & Lightbox (`#detalji`):** 4 kartice (`Točak & Kočnice`, `Twin-Turbo V8 sklop`, `Matrix Laser farovi`, `Zadnja svetla i izduv`) sa optimizovanim `WebP` slikama i tastaturno pristupačnim Lightbox modalom (`Escape`, strelice levo/desno).
    6. **Dinamički režimi vožnje (`#rezimi`):** `Comfort` | `Sport` | `Track` — uživo menja 4 telemetrijske kartice i spušta oslanjanje / podiže krilo na 3D modelu.
    7. **Tehničke specifikacije (`#specifikacije`):** 4 kategorije sa svih 24 verifikovana podatka.
    8. **Simulator performansi & V8 Zvučni studio (`#simulator`):** Klizač brzine (`100–350 km/h`) + Web Audio V8 turiranje (`1.100–8.800 o/min`) i 3 proceduralne ambijentalne numere (`Nocturne Drive`, `Glass Horizon`, `Graphite Pulse`).
    9. **Recenzije koncepta (`#recenzije`):** Filtriranje po `Sve`, `Performanse`, `Dizajn`, `Tehnologija` (6 kartica) + 3 kartice inženjerskih istaknutih rešenja (`01 Šasija`, `02 Termika`, `03 Kokpit`).
    10. **Studio Upit & Rezervacija Prezentacije (`#upit`):** Nova konverziona sekcija koja uživo prikazuje trenutno izabranu 3D konfiguraciju posetioca (boja, lak, režim vožnje) i šalje upit na `POST /api/inquiries` (tipovi upita: *Privatna 3D prezentacija koncepta*, *Naručivanje 3D WebGL studija za sopstveni brend*, *Press & medijski materijal*, *Tehnički upit*).
    11. **Fullscreen Noćna 3D Vožnja (`#cinemaOverlay`):** Lazy-initialized WebGL scena bulevara sa 5 kamera, AI preticanjem saobraćaja, živom telemetrijom i 6 rotirajućih tehničkih priča.
    12. **Footer:** Brend, opis studija, brzi linkovi, link ka `/politika-privatnosti` i dinamička godina.
  - `/politika-privatnosti` — Stranica politike privatnosti na srpskom jeziku.
  - `/robots.txt` i `/sitemap.xml` — Tehnički SEO fajlovi.
- **Van obima (Out of scope za v1):**
  - E-commerce prodaja / online depozit karticom
  - Korisnički nalozi i čuvanje konfiguracija u cloud profilu korisnika
  - Višejezična `EN`/`DE` verzija (originalni projekat je isključivo na srpskom `SR`)

---

## 3. Sadržaj i podaci od klijenta

> **Pravilo:** Svi tehnički podaci koncepta VALKYR GT-01 (24 specifikacije, 4 poglavlja, 6 boja, 3 režima, 6 konceptualnih press utisaka) preuzeti su doslovno iz originalnog izvornog prototipa. Nikakvi lažni brojevi telefona ili fizičke adrese salona se ne izmišljaju.

- **Naziv projekta / studija:** `VALKYR GT-01 — 3D Studio & Tehnička Studija`
- **Kontakt podaci studija:**
  - **Javni telefon i fizička adresa salona:** `MISSING_FROM_CLIENT` *(ne prikazivati izmišljene brojeve telefona ni ulice; sav javni kontakt na sajtu ide kroz verifikovanu formu `#upit` sa serverskim rutiranjem na `CONTACT_TO_EMAIL`)*
  - **Prijemni email u backendu (`CONTACT_TO_EMAIL`):** Podrazumevano konfigurisan u `.env.example` (lokalni `data/outbox/` dok klijent ne potvrdi zvanični produkcijski domen/email — `CLIENT_CONFIRM`).
- **Status vizuelnih materijala:** Sve 4 autentične `1152×864` makro fotografije iz originalnog sajta su sačuvane i konvertovane u `WebP` visoke oštrine (`static/media/detail-01-wheel-brakes.webp` do `detail-04-rear-oled-diffuser.webp`), uz dodatnu `1200×630` `og-image.webp` karticu i vektorski `favicon.svg`.
- **Ton komunikacije:** Precizan, arhitektonski i inženjerski srpski jezik (ekavica, uredna dijakritika `č ć ž š đ` — uklonjena jedina ijekavska nekonzistentnost „neovješanu“ → „neovešanu“ u opisu felne radi 100% dosledne ekavice).

---

## 4. Tehnički izbor i integracije

- **Izabrani stack:** Python 3.12 (`uv`) + **FastAPI** + **Uvicorn** + **SQLite** + modularni **HTML5 + CSS3 (`tokens.css`, `styles.css`) + lokalni Three.js (`static/js/vendor/three.min.js`) + Vanilla ES Modules (`audio-v8.js`, `studio-3d.js`, `cinema-3d.js`, `inquiry.js`, `main.js`)**. Detalji u `architecture.md`.
- **3D / napredni motion:** Real-time interaktivni Three.js WebGL studio + lazy-loaded noćni 3D bulevar + Web Audio V8 sintisajzer, uz graciozni poster/UI fallback ako WebGL nije dostupan i poštovanje `prefers-reduced-motion: reduce` (isključena auto-rotacija i pulsiranje, mirne tranzicije).
- **Lokalni preview port:** `http://127.0.0.1:8002`.

---

## 5. Kriterijumi prihvatanja (Definition of Done)

- [ ] HTML početne strane smanjen sa `6.86 MB` na `< 100 KB`, a sve 4 makro slike servirane kao optimizovani `WebP` (`image/webp` uz `nosniff`) bez dupliranja u JS-u.
- [ ] `.studio-dock` i kompletan sajt rade bez odsecanja i bez horizontalnog skrola na `390px`, `768px` i `1440px`.
- [ ] Lokalni `three.min.js` radi pod strogim `script-src 'self'` CSP-om bez ijedne console greške, a noćni 3D renderer se pali tek na klik `▶ Kreni` i pauzira po zatvaranju.
- [ ] Sekcija `#upit` prenosi aktivnu 3D konfiguraciju (boja, lak, režim) i uspešno upisuje validirane upite preko `POST /api/inquiries` u SQLite i `data/outbox/`.
- [ ] QA revizija je potvrdila status `GO` ili `GO_WITH_MINOR_NOTES` u `qa-report.md` (0 `Critical` i 0 `High` nalaza).

---

## 6. Otvorena pitanja za klijenta (ne blokiraju izradu MVP-a)

- [ ] **Produkcijski domen i email (`MISSING_FROM_CLIENT`):** Dostaviti ciljni domen i zvaničnu email adresu studija za `CONTACT_TO_EMAIL` i `/politika-privatnosti`.
- [ ] **Opcioni javni kontakt / društvene mreže (`MISSING_FROM_CLIENT`):** Potvrditi da li studio želi javni telefon, adresu izložbenog prostora ili Instagram/Behance/YouTube linkove u footeru.
- [ ] **Opcioni CAD/Blender `.glb` model (`CLIENT_CONFIRM`):** Ako klijent poseduje produkcijski CAD/Blender `.glb` fajl karoserije, `studio-3d.js` arhitektura omogućava laku zamenu proceduralne skulpture bez menjanja UI kontrola i telemetrije.
