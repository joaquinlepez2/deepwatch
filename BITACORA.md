# Bitácora

Estado del proyecto y registro de sesiones. Para retomar el trabajo en Claude Code: `/arrancar`.

El detalle de cada etapa está en [`specs/07-plan.md`](specs/07-plan.md).

## Estado actual

**Próximo paso:** PT-4, relleno y lista fija del inicio ([spec](specs/01-arquitectura.md)). PT-1 funciona en escritorio ([nota](pruebas/pt-1/README.md)) y falta probarla en Android.

**Bloqueos:** ninguno para PT-4 y PT-2. PT-1 en Android, PT-3 y PT-5 necesitan el teléfono, `adb` y `web-ext`; PT-3 también una cuenta de AMO.

| Etapa | Estado | Detalle |
|---|---|---|
| 0. Pruebas técnicas | En curso | PT-1 cumple en escritorio, falta Android. PT-2 a PT-5 sin empezar |
| 1. Base | Pendiente | |
| 2. Filtrado | Pendiente | |
| 3. Límite diario | Pendiente | |
| 4. Ocio | Pendiente | |
| 5. Estudio | Pendiente | |
| 6. Entrega | Pendiente | |

## Sesiones

La más reciente va primero.

### 2026-12-27

- **Hecho:** especificaciones de la v1 aprobadas, README y licencia publicados. Se crearon esta bitácora y el comando `/arrancar`. PT-1 en escritorio: ningún video quitado llegó a verse, sin sesión iniciada.
- **Decisiones:** la bitácora se versiona en el repositorio para tener el mismo estado en cualquier equipo. Las pruebas técnicas tienen criterios de aceptación en la spec. Se sigue con la arquitectura de interceptar datos.
- **Pendiente:** PT-1 en Android y con sesión iniciada; seguir con PT-4 y PT-2.
