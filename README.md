# TÜV NORD Station Penzberg · Ingenieurbüro Ayvaz

Webseite der TÜV NORD Station Penzberg (Ingenieurbüro Ayvaz, Bürgermeister-Rummer-Str. 43, 82377 Penzberg).

Stack: Vue 3, TypeScript und Vite. Die 3D-Szenen laufen mit three.js, Scroll- und Textanimationen mit GSAP (ScrollTrigger, SplitText), weiches Scrollen mit Lenis. Schrift ist Archivo (variabel, selbst gehostet): Überschriften in 125 % Breite, Fließtext in normaler Breite. Farben: Nachtblau, Anthrazit und Signalgelb als Akzent. Keine Cookies, kein Tracking.

## Aufbau der 3D-Szenen

Alle Szenen teilen sich eine WebGL-Leinwand (`src/three/stage.ts`). Jede Szene zeichnet nur im Rechteck ihres DOM-Elements und nur, solange sie sichtbar ist. three.js und die Szenen werden als eigene Chunks erst geladen, wenn eine Szene in die Nähe des Bildschirms kommt.

| Szene | Datei | Was passiert |
|---|---|---|
| Intro + Hero | `scenes/showroom.ts` | Ein Lichtpunkt gleitet in den Scheinwerfer und zündet ihn, Tagfahrlicht und Fernlicht gehen an, dann das Studiolicht und die Kamerafahrt. |
| Plakette | `scenes/plakette.ts` | HU-Plakette als Medaille. Beim Scrollen dreht sich der Monatsring, bis der Fälligkeitsmonat oben steht. |
| Zahnräder | `scenes/gears.ts` | Extrudierte Zahnräder, die korrekt ineinandergreifen und sich mit dem Scrollen drehen. |
| Hebebühne | `scenes/lift.ts` | Scherenhebebühne hebt das Auto. Die Kamera geht beim Scrollen unter das Fahrzeug, die Prüflampe fährt die Prüfpunkte ab. |
| Termin | `scenes/ctaLift.ts` | Kleine Bühne hebt den HTML-Button „Termin vereinbaren“ ins Licht. |

Ohne WebGL (oder mit `?nowebgl` in der URL) zeigt die Seite Fotos und eine SVG-Plakette. Bei `prefers-reduced-motion` entfällt das Intro.

Das Fahrzeug basiert auf „Car Concept“ aus den Khronos glTF Sample Assets (Eric Chadwick / Darmstadt Graphics Group, CC BY 4.0) und auf „Free Concept Car 004“ von Unity Fan (CC0). Für die Seite wurde es auf die Karosserie reduziert, ohne Texturen und Logos, und mit Meshopt komprimiert (`public/models/car.glb`, 655 KB). Die Materialien (Anthrazit-Metallic, Klavierlack, getöntes Glas) vergibt `src/three/car.ts`.

## Daten ändern

Alle Stammdaten stehen in `src/config/site.ts`: Termin-Link (`terminUrl`), Telefon, E-Mail, Öffnungszeiten, Instagram und Google-Maps-Link.
Fotos liegen in `src/assets/img/` (WebP, 640/1280 px, ohne EXIF/GPS) und werden in `src/config/photos.ts` beschrieben.

## Entwicklung

```bash
npm install
npm run dev        # lokaler Dev-Server
npm run build      # Typecheck + Produktions-Build nach dist/
npm run preview    # gebauten Stand lokal ansehen
```

## Branches & Deployment

| Branch   | Inhalt |
|----------|--------|
| `main`   | Quellcode |
| `deploy` | Fertig gebaute Seite (Inhalt von `dist/`), also das, was ausgeliefert wird |

Jeder Push auf `main` startet `.github/workflows/deploy.yml`: Die Seite wird gebaut und der Build auf `deploy` gelegt. GitHub Pages liefert von dort aus.
Der Build nutzt relative Pfade (`base: './'`) und läuft daher unverändert auf GitHub Pages, unter eigener Domain oder in einem Unterordner beim Webhoster.

GitHub Pages einschalten: Repository → Settings → Pages → Build and deployment → Source „Deploy from a branch“ → Branch `deploy` / `(root)` → Save.
