# PT-1: Interceptar datos

**Estado:** funciona en escritorio. Falta Android (CA4).

Código descartable. `node probar.mjs` abre perfiles temporales de Firefox sin sesión y compara la extensión con un control que no filtra; `node probar.mjs baseline` corre sin la extensión.

## Evidencia

Firefox 162 en Fedora, modo headless, sin cuenta, 2026-12-27. Búsqueda "receta pan casero". "Vistos" son los videos marcados para quitar cuyo enlace llegó a ocupar lugar en la página, aunque fuera por un instante.

| Situación | Vistos con filtro | Vistos en el control |
|---|---|---|
| Búsqueda, carga inicial | 0 | 25 |
| Búsqueda, más resultados | 0 | 61 |
| Video, navegación interna | 0 | 65 |
| Video, carga inicial | 0 | 7 |
| Inicio, navegación interna | 0 | 28 |
| Inicio, carga inicial | 0 | 19 |

Los valores se acumulan mientras no se recarga la página. Incluyen Shorts y videos de menos de 20 minutos.

Con sesión iniciada, en el Firefox habitual del usuario (prueba manual, sin control):

| Situación | Quitados | Vistos | Errores |
|---|---|---|---|
| Inicio | 25 | 0 | 0 |
| Búsqueda | 69 | 0 | 0 |
| Video, desde la búsqueda | 76 | 0 | 0 |

| Criterio | Resultado |
|---|---|
| CA1: nada se ve ni por un instante | Cumple en escritorio |
| CA2: carga inicial y navegación interna | Cumple en escritorio |
| CA3: YouTube sigue funcionando | Cumple en escritorio: busca, navega y reproduce. Los errores de consola son de los mismos tipos que sin la extensión |
| CA4: escritorio y Android | Pendiente Android |

## Cómo funciona

- Un script en el contexto de la página (`world: "MAIN"`, `document_start`) define `ytInitialData` como propiedad con setter y filtra al asignarse.
- `fetch` se envuelve para filtrar las respuestas de `youtubei/v1`.
- No hizo falta interceptar XHR en lo probado.

## Hallazgos para las próximas etapas

- Al entrar a un video desde el sitio, los relacionados llegan por `get_watch`, no por `next`.
- Conviven dos formatos de tarjeta: `videoRenderer` y `lockupViewModel`.
- Hay que quitar la sección completa de Shorts; si no, queda su título vacío.
- Una búsqueda puede quedar sin videos tras filtrar (55 quitados, 0 restantes), y YouTube pide solo otra tanda. FIL-03 tiene que controlar ese pedido.
- En el inicio quedan anuncios en tarjetas y la sección de noticias (OCI-01), y el menú conserva Shorts (FIL-01).
- Algunas tarjetas no traen duración reconocible. El prototipo las deja; la v1 debe distinguir directos y estrenos (FIL-02).

## Sin comprobar

- Android y `m.youtube.com`.

## Decisión

Seguir con la arquitectura de interceptar datos. Se confirma al probar en Android.
