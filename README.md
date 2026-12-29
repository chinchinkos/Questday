# QuestDay – Deine Alltags-Overworld

Eine gamifizierte, mobile-first **Progressive Web App (PWA)** zur Alltags- und Projektplanung mit Auto-Scheduler, Biorhythmus-Engine, Bonuswelt, Shop-Belohnungen und 3 umschaltbaren Voll-Themes – gebaut als leichtgewichtige **Vanilla-HTML/CSS/JS-App** ohne Build-Schritt.

---

## Hinweise für Google AI Studio / Weiterentwicklung

> **Wichtig für AI-Coding-Assistenten (z. B. Google AI Studio Build):**
> 1. **Stack beibehalten:** Dies ist eine reine Vanilla-HTML/CSS/JS-App (`index.html` + modulare Skripte in `js/` + `css/styles.css` + Tailwind Play CDN). Bitte **nicht** ungefragt auf React/TypeScript umschreiben, außer es wird explizit gewünscht.
> 2. **Falls Vite als Dev-Server genutzt wird:** Die Bilder in `assets/` werden relativ über `./assets/...` (JS) und `../assets/...` (CSS) geladen – bei einer Vite-Umstellung müssen sie unter `public/assets/` erreichbar bleiben.
> 3. **Gezielte Edits:** Die Logik ist bewusst in übersichtliche Module (~400–860 Zeilen pro Datei) aufgeteilt. Ändere immer nur die jeweils betroffenen Dateien und lass bestehende Features und Themes unberührt.
> 4. **Sprache & Zielgerät:** Die gesamte UI ist auf **Deutsch** und optimiert für eine iPhone-PWA-Shell (`max-w-[430px]`).
> 5. **Persistenz:** Alle Nutzerdaten liegen lokal in `localStorage` unter dem Key `questday_state_v4`. Bestehende State-Felder (siehe `ensureStateShape` in `js/core.js`) sollten abwärtskompatibel bleiben.
> 6. **Lokales Windows-Skript:** `start-server.ps1` dient nur dem lokalen Start am Windows-PC und kann in Cloud-/AI-Studio-Umgebungen ignoriert werden.

---

## Projektstruktur

```text
.
├── index.html              # Einstiegspunkt, iOS-PWA-Meta-Tags, Google Fonts, Tailwind CDN & Skript-Ladereihenfolge
├── manifest.json           # PWA-Manifest
├── sw.js                   # Service Worker für Offline-Caching (nur außerhalb von iFrames aktiv)
├── start-server.ps1        # Optionaler lokaler Windows-Webserver (Port 8080)
├── css/
│   └── styles.css          # Design-System & CSS-Tokens für alle 3 Themes (paper / zelda / solo)
├── assets/                 # 12 Hintergrund-/Karten-Bilder (.jpg) für die Themes
└── js/
    ├── data.js             # Statische Daten: Kategorien, Ambition-Modi, Chronotypen, Shop, Challenges, Themes
    ├── scheduler.js        # Auto-Scheduler, Biorhythmus-Engine, Projekt-Sessions, Google-Calendar-/iCal-Sync
    ├── core.js             # State-Management (localStorage), Starter-/Demo-State, WebAudio-SFX, Shop-Logik
    ├── theme-paper.js      # Theme 1: Paper Mario Craft Diorama, Biome, Overworld-Helfer & Bonuswelt
    ├── theme-zelda.js      # Theme 2: Legend of Zelda / Sheikah-Karte (Hyrule-Regionen & Schrein-Pfad)
    ├── theme-solo.js       # Theme 3: Solo Leveling / The System (Hologramm-UI & Dungeon)
    ├── views-shell.js      # Haupt-Render-Loop, Top-HUD, Overworld-Dispatcher & Bottom-Navigation
    ├── views-calendar.js   # Kalender-Tab (Tages-/Wochenansicht, iCal/GCal) & Eintragen-Tab
    ├── views-manage.js     # Projekte-Tab (Großprojekte & Bonuswelt) & Einstellungen-Tab (Themes, Shop, Ambition)
    ├── modals.js           # Interaktive Modals (Basar, Rucksack, Überlauf, Level-/Boss-/Projekt-Details & Timer)
    └── app.js              # Öffentliche Aktionen (window.QuestApp) & DOMContentLoaded-Start
```

---

## Kern-Features (müssen erhalten bleiben)

- **3 vollständige Themes** (`data-theme` auf `<html>` und `<body>`, umschaltbar in Einstellungen):
  - `paper` – *Paper Mario Craft* (helles Bastel-Diorama, 7 Wochentags-Biome, Toads Basar, Bonuswelt)
  - `zelda` – *Legend of Zelda* (Sheikah-Karte mit 7 Hyrule-Regionen, Terris Basar, Schrein-Pfad)
  - `solo` – *Solo Leveling* (Hologramm-System, Hunter-Ränge, System-Shop, Dungeon)
- **Intelligenter Auto-Scheduler (`js/scheduler.js`):**
  - Eisenhower-/Deadline-Priorisierung, Boss-Aufgaben (30-Min-Etappen mit Pflicht-Lagerfeuer-Rast), Chronotypen (*Lärche / Ausgeglichen / Nachteule*), Ambitions-Modi (*Entspannt / Mittel / Ambitioniert*).
- **Großprojekte & Bonuswelt:** Meilensteine, wöchentliche Session-Kontingente, Prognose & fortlaufende Bonuswelt.
- **Gamification:** Münzen, XP, Level, Streaks, Daily Challenges, Toads Basar (Power-ups & eigene Belohnungen), Rucksack/Inventar, synthetisierte WebAudio-Soundeffekte (`SoundFX`, keine externen Audiodateien).
- **Kalender-Integration:** Tages-/Wochenansicht, Google-Calendar-Links, `.ics`-Export & `.ics`-Import.

---

## Lokal starten (Windows)

```powershell
.\start-server.ps1
```

Anschließend im Browser `http://localhost:8080` öffnen (oder am iPhone im selben WLAN über die angezeigte lokale IP-Adresse).
