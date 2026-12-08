# Realms – Projekt

Inhalt dieses Ordners:

- `index.html` – Seitenstruktur
- `src/main.js` – Scroll-Animation, Navigation, Infofenster
- `src/realms.js` – Daten der Realms (Namen, Karten, Regionen)
- `src/style.css` – Aussehen
- `public/maps/` – die Karten (WebP, sRGB)

## Einrichtung

Diese Dateien in ein bestehendes Vite-Projekt (Template „vanilla“) kopieren
und vorhandene Dateien mit gleichem Namen ersetzen. Dann im Projektordner:

    npm install gsap
    npm run dev

Veröffentlichen: `npm run build` erzeugt den Ordner `dist/`.

## Länder von Realm III (Shapes)

- `src/realm3-shapes.js` wird automatisch erzeugt: `python3 tools/shapes_to_js.py ORDNER_MIT_PNGS src/realm3-shapes.js`
  (Voraussetzung: `pip install pillow numpy scipy scikit-image`). Dateiname = Kennung, z. B. `[greater_adria].png`.
- Namen, Texte und Lore-Links stehen in `src/realms.js` (`n`, `t`, `lore`). Optional pro Land: `fs` (Schriftgröße) sowie `lx`, `ly` (Position des Namens).
