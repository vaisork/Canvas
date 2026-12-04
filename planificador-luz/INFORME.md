# Informe — Planificador de luz Canvas 90

- Rama local: `planificador-luz`; cambios sin commit ni publicación.
- App web/PWA sin dependencias: `index.html`, `styles.css`, `app.js`, `core.js`, `manifest.webmanifest`, `sw.js`, `icon.svg`.
- Inventario editable: `equipo.json`; escenas guardadas en `localStorage`.
- Incluye plano 6 × 12 m, cuadrícula de 0.5 m, arrastre, giro, zoom, cámaras/lentes, luces, haces, rebotes, fondos y exportación PNG con leyenda.
- Carga inicial: SK400 + MS300 = 700 W; la CB200C muestra consumo por confirmar y suma 0 W.
- Pruebas: `node --test planificador-luz/tests/planificador-luz.test.mjs` — 3/3 pasan (FOV, lente EF-S, carga de 1000 W).
- Sintaxis: `node --check planificador-luz/app.js` — correcta.
- Chrome headless: capturas verificadas en `capturas/` a 390×844 y 1280×800; botón de instalación visible.
- Manifiesto, service worker y recursos de la app responden en servidor local; el service worker precachea el contenido para uso sin red tras la primera visita.
- Revisé `pendientes.json` remoto (actualizado 2026-12-01): no hay registro de este planificador; no escribí en el tablero porque sus archivos quedan fuera del permiso de escritura.
- Pendiente: empaquetado APK/TWA queda fuera de este encargo; particiones con poco margen: `/` 14 GB libres (85 %) y proyectos 20 GB (86 %).
