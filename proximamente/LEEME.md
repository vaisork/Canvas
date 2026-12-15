# Próximamente en Canvas: cómo agregar un evento

Edita `eventos.json`. El navegador calcula solo los próximos 7 días (hora de Ciudad de México); lo pasado y los días vacíos no se muestran.

- `eventos` (una fecha): `fecha` (`AAAA-MM-DD`), `inicio`, `fin` (`"19:00"`, `fin` puede ser `null`), `titulo`, `organizador`, `enlace` (página del organizador), `categoria` (Clases, Cine, Arte, Comunidad…), `imagen` (ruta, opcional), `noticia` (ruta a `../novedades/<slug>/`, opcional), `nota` y `boton` (texto del botón, opcional).
- `recurrentes` (cada semana): igual, pero con `dias_semana` (lunes=1 … domingo=0), `desde`, `hasta` (`null` si no termina) y `excepciones` (fechas sin clase).

Solo actividades artísticas, clases, talleres, cine y comunidad. Nunca fiestas privadas ni sus precios.
Prueba: `node --test tests/proximamente.test.cjs`.

Pendiente: Mike (CENARMA, jueves): sus fechas publicadas terminaron el 10/12; agregar cuando confirme nuevas.
