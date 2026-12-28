# DeepWatch: producto

## Objetivo

Reducir el tiempo en YouTube, sobre todo el de scroll, dejando a la vista videos largos y poniendo un límite diario. Es una extensión de Firefox para uso personal, con código público.

**Éxito:** al mes de uso bajan las horas semanales medidas por la extensión y el usuario siente que su uso es más sano. La primera semana medida sirve de referencia.

## Alcance de la v1

- Firefox en Fedora (RPM) y en Android (Samsung A71).
- Sitios: `www.youtube.com` y `m.youtube.com`.

**Fuera de la v1:** tópicos, Data API, "No me interesa" automático, sincronización entre dispositivos, pantalla de configuración, YouTube Music, videos incrustados en otros sitios y otras aplicaciones.

## Modos

| Modo | Dónde |
|---|---|
| Ocio | Valor por defecto: usuario de Linux de ocio y Android |
| Estudio | Usuario de Linux de estudio y trabajo |

El modo no depende de la cuenta de Google ni de que haya una sesión abierta.

## Parámetros

Constantes en un único archivo del código. No se pueden cambiar desde el navegador.

| Parámetro | Valor |
|---|---|
| `MIN_DURATION_SECONDS` | 1200 (20 min; un video de 20:00 exactos pasa) |
| `HOME_VIDEO_COUNT` | 25 |
| `HOME_REFRESH_HOURS` | 6 |
| `RELATED_VIDEO_COUNT` | 5 |
| `DAILY_LIMIT_MINUTES` | 120 en cada entorno: PC ocio, PC estudio y teléfono |
| `LIMIT_WARNING_MINUTES` | 10 |
| `DAY_RESET_HOUR` | 4 (hora local) |

Cada entorno lleva su propio contador, sin sumarse con los demás.

## Reglas por superficie

| Superficie | Ocio | Estudio |
|---|---|---|
| Shorts | Eliminados | Eliminados |
| Inicio | 25 videos, fijos por 6 h | Solo el buscador de YouTube |
| Búsqueda | ≥ 20 min, "Cargar más" | Sin mínimo, "Cargar más" |
| Relacionados | 5, ≥ 20 min | Ocultos |
| Canales | ≥ 20 min, "Cargar más" | Sin mínimo, "Cargar más" |
| Suscripciones | ≥ 20 min, "Cargar más" | Bloqueadas |
| Listas propias e historial | Sin mínimo | Sin mínimo |
| Listas ajenas | ≥ 20 min | Sin mínimo |
| Directos y estrenos | Permitidos, sin mínimo | Permitidos |
| Enlace directo a un video corto | Se reproduce, sin relacionados | Se reproduce |
| Reproducción automática | Activa, solo hacia videos permitidos | Desactivada, salvo dentro de una lista |
| Comentarios | Plegados | Plegados |
| Tendencias, notificaciones, pantallas finales, vistas previas animadas | Ocultas | Ocultas |

"Listas propias" incluye Ver más tarde y Videos que me gustan.

## Decisiones de diseño

- **S1:** abrir `/shorts/ID` lleva al inicio con un aviso, sin reproducir. Los enlaces directos a videos cortos se permiten solo si no son Shorts.
- **S2:** en el inicio aparecen solo videos: se quitan mixes, listas, publicaciones, anuncios en tarjetas y los botones de categorías.
- **S3:** en listados filtrados, un video sin duración reconocible que no sea directo ni estreno se oculta.

## Límites conocidos y aceptados

- Con `sudo` se puede revertir todo en la PC. En Android se puede desactivar o reinstalar la extensión, y eso reinicia el contador.
- Cambiar el reloj del sistema altera el contador.
- Un Short abierto como `/watch?v=ID` puede no detectarse.
- Si falta el archivo de modo en el usuario de estudio, la extensión funciona como ocio.
- YouTube cambia sin aviso y la extensión necesitará mantenimiento.

## Privacidad

La extensión no envía datos a ningún servidor propio ni de terceros. Solo guarda localmente el contador, el resumen de uso y la lista del inicio.
