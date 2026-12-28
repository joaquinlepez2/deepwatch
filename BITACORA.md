# Bitácora

Estado del proyecto y registro de sesiones. Para retomar el trabajo en Claude Code: `/arrancar`.

El detalle de cada etapa está en [`specs/07-plan.md`](specs/07-plan.md).

## Estado actual

**Próximo paso:** ninguno obligatorio: la v1 está publicada. Usarla y revisar lo que quedó sin comprobar.

**Rama de trabajo:** `main`.

**Bloqueos:** ninguno. Las claves de AMO van en `.env`, que no se versiona: en otro equipo hay que crearlo.

### Sin comprobar o incompleto

- **Límite diario:** falta comprobar con el uso la precisión con la pantalla apagada (PT-5) y que el tiempo suspendido no cuente.
- **Estrenos:** sin duración reconocible se ocultan, aunque FIL-02 CA3 pide mostrarlos. Falta saber cómo los marca YouTube.
- **Listas ajenas:** el mínimo de 20 minutos no se aplica dentro de una lista (FIL-02 CA5). Faltan datos de esa página.
- **Escrito sin datos capturados:** menú lateral, barra móvil, notificaciones y comentarios.
- **Lista del inicio a las 6 horas reales:** se verifica con el uso.

`npm run capture` consigue los datos que falten: abre un Firefox visible y espera a que una persona resuelva el captcha. No correrlo seguido.

| Etapa | Estado | Detalle |
|---|---|---|
| 0. Pruebas técnicas | Completa | [PT-1](pruebas/pt-1/README.md) y [PT-2](pruebas/pt-2/README.md) cumplen en escritorio y Android. [PT-4](pruebas/pt-4/README.md) también; la lista a las 6 horas se verifica con el uso. [PT-3](pruebas/pt-3/README.md) cumple. PT-5 se comprueba con el uso |
| 1. Base | Completa | Carga en Firefox de escritorio y en el teléfono. Hay 14 JSON anonimizados de escritorio y móvil |
| 2. Filtrado | Verificada en escritorio y Android | Shorts y duración mínima ya se filtran en la página según el modo, probado con datos reales y en Firefox con una página local. "Cargar más" (FIL-03) también funciona ahí. El usuario probó la etapa en YouTube el 2026-12-27 y funcionó |
| 3. Límite diario | Verificada en Android | Aviso y bloqueo comprobados en YouTube en el teléfono, con un límite de 3 minutos, y en escritorio con una página local. La medición en Android se comprueba con el uso |
| 4. Ocio | Verificada en escritorio y Android | Inicio de 25 videos fijos por 6 horas, 5 relacionados y siguiente video filtrado. Probado con datos reales y con un inicio simulado en Firefox |
| 5. Estudio | Verificada en escritorio | Inicio vacío con el buscador de YouTube, sin relacionados, superficies bloqueadas y modo visible en el botón. El usuario probó la etapa en YouTube el 2026-12-28 |
| 6. Entrega | Completa | Escritos `npm run sign` y `tools/proteccion.sh`. Las versiones 0.1.0 y 1.0.0 están firmadas; solo cambia el número. La política se probó en una copia temporal de Firefox. En Android está instalado el paquete firmado: sigue activo y conserva el contador al reiniciar Firefox. La actualización a la 1.0.0 en Android también los conserva. El usuario comprobó la protección en los dos usuarios de la PC y en ventanas privadas. La PC también está en la 1.0.0 |

## Sesiones

La más reciente va primero.

### 2026-12-28

- **Hecho:** el usuario probó el modo estudio en YouTube, con el archivo de modo en su usuario real, y todo funcionó.
- **Decisión:** en el inicio de estudio se usa el buscador propio de YouTube, sin mover el foco. Se quitó el que dibujaba la extensión. El usuario confirmó el buscador en YouTube; después pidió quitar el foco automático, y eso solo se comprobó en local.
- **Arreglo en las pruebas:** `verify:local` usaba la carpeta personal de quien lo corre y fallaba en un usuario con modo estudio. Ahora usa carpetas temporales. Pasan las 90 pruebas automáticas, el linter y las 41 comprobaciones locales.
- **Prueba en el teléfono (Android 13, Firefox 162):** el usuario confirmó inicio fijo, `/shorts/`, "Cargar más", relacionados, comentarios, video siguiente también con la pantalla apagada y vistas previas. También el aviso y el bloqueo, con una copia de límite corto. El resumen salía en blanco tras instalar la extensión temporal encima de otra; con una instalación limpia se ve bien. `verify:phone` acepta `--keep` para dejarla cargada.
- **Decisión:** no se hace la prueba de una hora con la pantalla apagada (PT-5); la medición se comprueba con el uso.
- **Causa sin confirmar:** en 3 de 4 corridas de `verify:phone` la extensión no se activó en YouTube. El script instalaba encima de otra copia y borraba el archivo enseguida. Ahora quita la copia anterior, usa un nombre nuevo y conserva el archivo: 4 de 4 bien. Provocar la falla a propósito no funcionó, así que hay que vigilarlo con el paquete firmado.
- **Etapa 6, primera parte:** comando de firma e instalador de la política, este último con pruebas automáticas en una carpeta temporal. Según el código de Firefox 162, `force_installed` impide desactivar y quitar, y el paquete local se actualiza al arrancar si la versión es mayor.
- **Firma:** AMO firmó la 0.1.0 como no listada en minutos. En una copia temporal de Firefox 162, la política la instala, impide desactivarla y quitarla, y la habilita en ventanas privadas.
- **Android:** la 0.1.0 firmada quedó instalada desde archivo. Tras forzar el cierre de Firefox sigue activa y conserva el contador y la lista del inicio. También está habilitada en navegación privada. Se quitó la extensión de PT-3.
- **PC:** protección instalada con `sudo tools/proteccion.sh instalar`.
- **Actualización en Android:** la 1.0.0 instalada encima de la 0.1.0 conserva el contador, la lista del inicio y, si se vuelve a marcar, la navegación privada. Al actualizar, Firefox muestra esa casilla sin marcar.
- **Cierre:** el usuario actualizó la PC a la 1.0.0. Rama unida a `main` y versión 1.0.0 publicada en GitHub con el paquete firmado.
- **Pendiente:** comprobar con el uso lo que figura en Estado actual.

### 2026-12-27

- **Hecho:** especificaciones de la v1 aprobadas, README y licencia publicados. Se crearon esta bitácora y el comando `/arrancar`. PT-1 en escritorio: ningún video quitado llegó a verse. PT-4: 25 videos con 1 o 2 pedidos, y la misma lista al recargar. Ambas probadas con y sin sesión iniciada. PT-2: cada usuario de Linux tiene su modo, probado con los dos usuarios reales. PT-1, PT-2 y PT-4 también cumplen en el teléfono; PT-4 necesita ahí 6 pedidos. PT-3: el paquete firmado se instala en Firefox estable y sigue activo tras reiniciar.
- **Decisiones:** la bitácora se versiona en el repositorio para tener el mismo estado en cualquier equipo. Las pruebas técnicas tienen criterios de aceptación en la spec. Se sigue con la arquitectura de interceptar datos. La lista a las 6 horas se verifica con el uso. PT-5 no se hace como prueba previa: se comprueba al probar el límite diario.
- **Más tarde, etapas 1 a 3:** proyecto en TypeScript, anonimizador con prueba automática, límite diario con resumen semanal y núcleo del filtrado. Las verificaciones manuales se agrupan en una sola pasada.
- **Decisión:** se agrega el permiso `scripting` para registrar el interceptor según el modo. El fondo ya lo registra al instalar y al iniciar Firefox.
- **Hallazgos:** el "EN VIVO" de una tarjeta puede ser del avatar del canal y no del video. Los directos se reconocen por `BADGE_STYLE_TYPE_LIVE_NOW` (búsqueda) y `THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE` (inicio). Una búsqueda real puede quedar en 0 videos tras filtrar.
- **"Cargar más":** el pedido de YouTube queda retenido hasta pulsar el botón, y se conserva por página al navegar.
- **Cierre de la etapa 2:** `/shorts/` lleva al inicio con un aviso; sin pantallas finales, vistas previas ni notificaciones; comentarios plegados; si cambia la estructura del inicio o de los relacionados, se ocultan con un aviso. Los selectores del menú, la barra móvil y las notificaciones, y el formato de los comentarios, se escribieron sin datos capturados.
- **Ajustes tras la prueba:** los comentarios se pueden volver a cerrar, y "Cargar más" junta tandas hasta 5 videos (antes podía traer uno solo).
- **Etapa 4:** la lista del inicio se guarda en la extensión y la primera pestaña que la arma manda. El siguiente video se apunta al primer relacionado visible. YouTube lo respeta, y se detiene cuando no hay siguiente.
- **Prueba de la etapa 4 en YouTube:** la lista de 25 y su permanencia funcionan en escritorio. Falló "Cargar más" al volver atrás desde un video: el pedido retenido ahora se conserva por página. El usuario confirmó ese arreglo, los relacionados y el video siguiente.
- **Etapa 5:** el modo se define con `tools/modo.sh estudio` en cada usuario y se aplica al reiniciar Firefox. En los resultados de estudio se quitan todas las estanterías, no solo "Para ti".
- **Al cerrar:** pasan las 90 pruebas automáticas, el linter y las 41 comprobaciones en Firefox contra páginas locales (`npm run check` y `npm run verify:local`).
- **Pendiente:** ver Estado actual.
