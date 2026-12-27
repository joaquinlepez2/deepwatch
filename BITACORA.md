# Bitácora

Estado del proyecto y registro de sesiones. Para retomar el trabajo en Claude Code: `/arrancar`.

El detalle de cada etapa está en [`specs/07-plan.md`](specs/07-plan.md).

## Estado actual

**Próximo paso:** etapa 5 (modo estudio).

**Bloqueos:** ninguno para seguir. La captura (`npm run capture`) abre una ventana visible para que una persona resuelva el captcha si aparece. Faltan datos del menú lateral, listas, estrenos y el inicio móvil con videos.

**Verificación agrupada pendiente:** carga en Android (`npm run verify:phone`), límite diario en YouTube real, PT-5 en el teléfono, y "Cargar más" en búsqueda, canal, suscripciones e historial, incluido volver atrás desde un video. También: abrir un Short (que no llegue a sonar), menú lateral y barra móvil sin Shorts, comentarios de escritorio y móvil, vistas previas y pantallas finales.

| Etapa | Estado | Detalle |
|---|---|---|
| 0. Pruebas técnicas | Completa | [PT-1](pruebas/pt-1/README.md) y [PT-2](pruebas/pt-2/README.md) cumplen en escritorio y Android. [PT-4](pruebas/pt-4/README.md) también; la lista a las 6 horas se verifica con el uso. [PT-3](pruebas/pt-3/README.md) cumple. PT-5 aplazada a la etapa 3 |
| 1. Base | Implementada, sin verificar en Android | Carga en Firefox de escritorio y en el sitio móvil simulado. Hay 14 JSON anonimizados de escritorio y móvil |
| 2. Filtrado | Verificada en escritorio, sin verificar en Android | Shorts y duración mínima ya se filtran en la página según el modo, probado con datos reales y en Firefox con una página local. "Cargar más" (FIL-03) también funciona ahí. El usuario probó la etapa en YouTube el 2026-12-27 y funcionó |
| 3. Límite diario | Implementada, sin verificar en YouTube ni Android | Aviso y bloqueo comprobados en Firefox con una página local. Falta PT-5 |
| 4. Ocio | Verificada en escritorio, sin verificar en Android | Inicio de 25 videos fijos por 6 horas, 5 relacionados y siguiente video filtrado. Probado con datos reales y con un inicio simulado en Firefox |
| 5. Estudio | Pendiente | |
| 6. Entrega | Pendiente | |

## Sesiones

La más reciente va primero.

### 2026-12-27

- **Hecho:** especificaciones de la v1 aprobadas, README y licencia publicados. Se crearon esta bitácora y el comando `/arrancar`. PT-1 en escritorio: ningún video quitado llegó a verse. PT-4: 25 videos con 1 o 2 pedidos, y la misma lista al recargar. Ambas probadas con y sin sesión iniciada. PT-2: cada usuario de Linux tiene su modo, probado con los dos usuarios reales. PT-1, PT-2 y PT-4 también cumplen en el teléfono; PT-4 necesita ahí 6 pedidos. PT-3: el paquete firmado se instala en Firefox estable y sigue activo tras reiniciar.
- **Decisiones:** la bitácora se versiona en el repositorio para tener el mismo estado en cualquier equipo. Las pruebas técnicas tienen criterios de aceptación en la spec. Se sigue con la arquitectura de interceptar datos. La lista a las 6 horas se verifica con el uso. PT-5 no se hace como prueba previa: se comprueba al probar el límite diario.
- **Más tarde, etapas 1 a 3:** proyecto en TypeScript, anonimizador con prueba automática, límite diario con resumen semanal y núcleo del filtrado. Las verificaciones manuales se agrupan en una sola pasada.
- **Decisión:** se agrega el permiso `scripting` para registrar el interceptor según el modo. El fondo ya lo registra al instalar y al iniciar Firefox.
- **Hallazgos:** el "EN VIVO" de una tarjeta puede ser del avatar del canal y no del video. Los directos se reconocen por `BADGE_STYLE_TYPE_LIVE_NOW` (búsqueda) y `THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE` (inicio). Una búsqueda real puede quedar en 0 videos tras filtrar.
- **"Cargar más":** el pedido de YouTube queda retenido hasta pulsar el botón. Probado con una página local. No se sabe cómo reacciona YouTube si se abandona la página con un pedido retenido.
- **Cierre de la etapa 2:** `/shorts/` lleva al inicio con un aviso; sin pantallas finales, vistas previas ni notificaciones; comentarios plegados; si cambia la estructura del inicio o de los relacionados, se ocultan con un aviso. Los selectores del menú, la barra móvil y las notificaciones, y el formato de los comentarios, se escribieron sin datos capturados.
- **Ajustes tras la prueba:** los comentarios se pueden volver a cerrar, y "Cargar más" junta tandas hasta 5 videos (antes podía traer uno solo). Falta que el usuario confirme estos dos.
- **Etapa 4:** la lista del inicio se guarda en la extensión y la primera pestaña que la arma manda. El siguiente video se apunta al primer relacionado visible. YouTube lo respeta, y se detiene cuando no hay siguiente.
- **Prueba de la etapa 4 en YouTube:** la lista de 25 y su permanencia funcionan en escritorio. Falló "Cargar más" al volver atrás desde un video: el pedido retenido ahora se conserva por página. El usuario confirmó ese arreglo, los relacionados y el video siguiente.
- **Pendiente:** ver Estado actual. Sigue sin comprobarse si el tiempo se mide bien en Android con la pantalla apagada.
