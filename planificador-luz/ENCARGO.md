# Encargo: Planificador de luz Canvas 90 (web, luego Android)

Fecha: 2026-12-03. Arquitecta: Claudi. Ejecuta: Codi. Rama `planificador-luz`, worktree `/home/jdiaz/proyectos/wt-codex-planificador-luz`.

## Objetivo
Página web para planear una sesión de foto/video en el estudio de Canvas 90 visto desde arriba: se acomoda el set, las luces y las cámaras, y se exporta el plano en PNG para mandarlo al cliente. Debe instalarse en Android como PWA (manifest + service worker, funciona sin red). Después se empaqueta como APK (TWA); no en este encargo.

Referencia visual de la idea (NO copiar marca, nombre ni aspecto): `/home/jdiaz/proyectos/wt-codex-planificador-luz-referencia.jpg` (app «Blush Lighting»). Diseño propio con la paleta Canvas 90: fondo `#fffefb`, tinta `#171717`, acento teal `#167E8C`; lienzo del plano oscuro para que el haz se lea. Sin rosa ni magenta.

## Alcance (todo en `planificador-luz/`, HTML/CSS/JS plano, sin build ni dependencias)
1. **Plano:** salón de 6 × 12 m a escala con cuadrícula de 0.5 m; zoom y paneo con dedo y ratón. Ciclorama de papel continuo en un muro (color: blanco, negro, beige, gris).
2. **Objetos arrastrables y girables:** talento (persona), muro, ventana, cámara, luz, rebote/bandera.
3. **Cámaras:** etiqueta A/B/C con color propio; cuerpo y lente del inventario; el campo de visión (cono) se calcula del lente y del sensor (full frame 36 mm, APS-C 22.3 mm Canon / 23.5 mm Sony). ISO, obturador y fps como datos.
4. **Luces:** haz dibujado (cono con degradado) según modificador; potencia ajustable (fracción 1/1…1/32 para flash, % para continua); color para la RGB. Distancia luz–talento en metros visible.
5. **Lista de equipo** de la escena y **carga eléctrica total** (W).
6. **Guardar** varias escenas en `localStorage` con nombre; **exportar PNG** del plano con leyenda (escena, fecha, lista de equipo).
7. **Celular primero:** usable en Android a 390 px de ancho; panel de propiedades como hoja inferior.
8. `noindex` en la página. No enlazarla desde el menú del sitio.

## Inventario real (archivo `planificador-luz/equipo.json`, editable)
- Flash Godox SK400, 400 W (1 unidad).
- Flash Godox MS300, 300 W (2 unidades).
- Luz continua NEEWER CB200C RGB (1).
- Modificadores: octabox 65 cm, softbox 120 cm, snoot óptico.
- Disparador Godox X3C (no ilumina; solo en lista de equipo).
- Cámaras: Canon EOS 5D Mark III (full frame), Canon EOS 500D / T1i (APS-C). Cámara de Asís Marlo: Sony A7R II (full frame), marcada como «equipo de la fotógrafa».
- Lentes: Canon EF 50 mm f/1.8 II, Yongnuo 35 mm f/2, Canon EF 75-300 mm (zoom), Canon EF-S 18-55 mm y EF-S 10-18 mm (solo APS-C: no permitir en full frame).
- Fondos: papel blanco, negro, beige, gris.
Consumo de la CB200C: no inventar; dejar el campo vacío con nota «por confirmar» y que la suma lo trate como 0 con aviso.

## Exclusiones
No 3D, no cálculo de lux reales, no cuentas ni servidor, no tocar otras páginas del sitio, no publicar, no push.

## Aceptación
- `tests/planificador-luz.test.mjs` (node, sin dependencias) que pruebe: campo de visión de 50 mm en full frame ≈ 39.6° horizontal; lente EF-S rechazado en 5D; suma de watts de SK400 + 2 MS300 = 1000 W.
- Captura PNG a 390×844 y a 1280×800 de una escena de ejemplo (retrato con octabox a 45°, contraluz MS300, cámara A 50 mm) en `planificador-luz/capturas/` usando el Chrome headless del sistema.
- Informe en español ≤15 líneas en `planificador-luz/INFORME.md`: archivos, pruebas y resultado, pendientes. Deja cambios sin commit si el sandbox no lo permite.
Usa ponytail y caveman si están disponibles.
