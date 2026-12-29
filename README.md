# VALKYR GT-01 — 3D Studio & Tehnička Studija

Interaktivna 3D WebGL studija i tehnička prezentacija koncepta **VALKYR GT-01** — sa real-time 360° konfiguratorom boje, laka i režima vožnje, 3D-na-2D SVG tehničkim poglavljima, noćnom kinematografskom 3D vožnjom, Web Audio V8 sintisajzerom i **Python 3.12 + FastAPI + SQLite** backendom za studijske upite.

> ### 🌐 Live 3D Preview (GitHub Pages)
> - **Pogledaj interaktivni 3D studio uživo u pregledaču:** **[https://azartoz.github.io/valkyr-gt-01/](https://azartoz.github.io/valkyr-gt-01/)**

---

## Inženjerska i Dizajnerska Dokumentacija (`./docs/`)

| Dokument | Sadržaj |
| :--- | :--- |
| **[`01-projektni-brief.md`](./docs/01-projektni-brief.md)** | Projektni obim, konverzioni tok 3D konfiguratora, mapa sekcija i kriterijumi prihvatanja |
| **[`02-dizajn-sistem.md`](./docs/02-dizajn-sistem.md)** | Arhitektonska studijska paleta, WCAG AA/AAA kontrast tokeni, tipografija i 3D/Motion specifikacija |
| **[`03-tehnicka-arhitektura.md`](./docs/03-tehnicka-arhitektura.md)** | Modularni Three.js + FastAPI + SQLite sistem, REST API šeme, CSP pravila i deploy konfiguracija |
| **[`04-qa-izvestaj.md`](./docs/04-qa-izvestaj.md)** | Rezultati `pytest` testova (`9/9 PASSED`), optimizacija težine (`6.86 MB → 46.4 KB` HTML) i pre-launch lista |

---

## Ključne tehničke karakteristike

- **Drastična optimizacija performansi (`-99.3%` HTML / `-94.5%` mediji):** HTML početne strane smanjen sa `6.86 MB` na `46.44 KB`, uz izdvajanje makro rendera u deduplikovane `loading="lazy"` WebP fajlove (`~367 KB` ukupno) i lazy-inicijalizaciju drugog WebGL renderera tek pri pokretanju noćne vožnje (`▶ Kreni`).
- **Skulpturisani 3D hiperautomobil (`valkyr-gt01.glb` — `57.534` trouglova, `186` delova):** Modelovan u Blenderu 5.3.1 sa pokretnim dihidralnim vratima (`Vrata`), vidljivim 4.0L Twin-Turbo V8 motorom, 5-dvokrakim Y-kovanim felnama, perforiranim 420 mm CCM diskovima, 6-klipnim bronzanim čeljustima, Matrix Laser farovima, 1.72 m zadnjom OLED trakom i aktivnim zadnjim krilom — učitan kroz sopstveni zero-dependency binary glTF 2.0 loader (`glb-loader.js`) pod strogim `script-src 'self'` CSP-om.
- **Napredne studijske i vozne animacije:** Uvodni filmski kadar + svetlosni pozdrav farova, hidraulično otvaranje dihidralnih vrata, 3D aero strujanje vazduha (`Aero tok`), vizuelna V8 reakcija izduva i vibracije šasije pri turiranju, zakretanje prednjih točkova i noćna 3D vožnja sa vazdušnom kočnicom krila, užarenim kočionim diskovima i plamenom iz titanijumskih izduva pri promeni brzina.
- **Povezanost 3D konfiguratora i FastAPI Backenda:** Sekcija `#upit` uživo prenosi izabranu boju karoserije, završnu obradu laka i režim vožnje u validiran `POST /api/inquiries` zahtev (SQLite WAL, Pydantic v2 na srpskom, CRLF/XSS zaštita, tihi honeypot i IP rate limit).

---

## Lokalno pokretanje i testiranje

```powershell
uv sync --python 3.12
uv run pytest -v
uv run uvicorn app.main:app --host 127.0.0.1 --port 8002 --reload
```
