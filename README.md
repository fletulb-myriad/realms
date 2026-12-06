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
