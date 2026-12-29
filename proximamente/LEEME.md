# Próximamente en Canvas: cómo agregar un evento

Edita `eventos.json`. El navegador calcula solo las próximas 3 semanas (21 días) (hora de Ciudad de México); lo pasado y los días vacíos no se muestran.

- `eventos` (una fecha): `fecha` (`AAAA-MM-DD`), `inicio`, `fin` (`"19:00"`, `fin` puede ser `null`), `titulo`, `organizador`, `enlace` (página del organizador), `categoria` (Clases, Cine, Arte, Comunidad…), `imagen` (ruta, opcional), `noticia` (ruta a `../novedades/<slug>/`, opcional), `nota` y `boton` (texto del botón, opcional).
- Opcionales de identidad y contacto: `logo` (ruta; si falta, avatar con iniciales), `color` (del avatar; si falta, uno de la paleta Canvas), `whatsapp` (`52` + 10 dígitos del RESPONSABLE del evento, nunca el de Canvas como sustituto; vacío = sin botón), `whatsapp_texto` (mensaje prellenado; por defecto «Hola, vi en Próximamente en Canvas: <título>, el <día> a las <hora>…») y `whatsapp_nombre` (si el WhatsApp es de alguien distinto al organizador, p. ej. el cine lo atiende Lule).
- Cada tarjeta trae «Agregar a mi calendario» (.ics, hora de Ciudad de México) y «Compartir» (enlace a `#<fecha>-<titulo>`).
- `recurrentes` (cada semana): igual, pero con `dias_semana` (lunes=1 … domingo=0), `desde`, `hasta` (`null` si no termina) y `excepciones` (fechas sin clase).

Solo actividades artísticas, clases, talleres, cine y comunidad. Nunca fiestas privadas ni sus precios.
Prueba: `node --test tests/proximamente.test.cjs` (fechas, .ics y WhatsApp).

Pendientes:
- Mark García: falta su WhatsApp (sin botón hasta tenerlo).
- Cenarma (jueves 7:00 a 8:00 pm): sin cartel vigente; el de la noticia trae fechas viejas (19/11–10/12) y personas hechas con IA, así que la tarjeta va sin imagen. Su logo `img/logo-cenarma.jpg` sale recortado de ese cartel.
- Rodrigo (Microselvas): agregar cuando llegue la fecha.
- `mapa` (opcional): link de Google Maps si la actividad es en otro lugar (p. ej. Canvas Deck); sale como «Cómo llegar».

Regla (Javier, 15/12/2026): Mark García va como recurrente (lun y mié) hasta fin de enero 2027; Lule, Cenarma (Mike) y Mini Selvas (Rodrigo) van solo por evento, conforme confirmen fechas.
Allegoría (Mayra Arzate, folklórico 5:30 pm; Alejandro Miramar, dance fitness 6:30 pm): recurrente lun y mié desde 11/01/2027 (Javier 28/12; Adrián corrigió del 4 al 11). Informes por mensaje a @allegoria.danza; sin WhatsApp ni precio.
