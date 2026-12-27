# Bitácora

Estado del proyecto y registro de sesiones. Para retomar el trabajo en Claude Code: `/arrancar`.

El detalle de cada etapa está en [`specs/07-plan.md`](specs/07-plan.md).

## Estado actual

**Próximo paso:** preparar el teléfono para PT-1 en Android, PT-3 y PT-5 ([spec](specs/01-arquitectura.md)).

**Bloqueos:** lo que queda de la etapa 0 necesita el teléfono, `adb` y `web-ext`; PT-3 también una cuenta de AMO.

| Etapa | Estado | Detalle |
|---|---|---|
| 0. Pruebas técnicas | En curso | [PT-1](pruebas/pt-1/README.md) cumple en escritorio, falta Android. [PT-4](pruebas/pt-4/README.md) cumple en escritorio; la lista a las 6 horas se verifica con el uso. [PT-2](pruebas/pt-2/README.md) cumple en escritorio, falta Android. PT-3 y PT-5 sin empezar |
| 1. Base | Pendiente | |
| 2. Filtrado | Pendiente | |
| 3. Límite diario | Pendiente | |
| 4. Ocio | Pendiente | |
| 5. Estudio | Pendiente | |
| 6. Entrega | Pendiente | |

## Sesiones

La más reciente va primero.

### 2026-12-27

- **Hecho:** especificaciones de la v1 aprobadas, README y licencia publicados. Se crearon esta bitácora y el comando `/arrancar`. PT-1 en escritorio: ningún video quitado llegó a verse. PT-4: 25 videos con 1 o 2 pedidos, y la misma lista al recargar. Ambas probadas con y sin sesión iniciada. PT-2: cada usuario de Linux tiene su modo, probado con los dos usuarios reales.
- **Decisiones:** la bitácora se versiona en el repositorio para tener el mismo estado en cualquier equipo. Las pruebas técnicas tienen criterios de aceptación en la spec. Se sigue con la arquitectura de interceptar datos. La lista a las 6 horas se verifica con el uso.
- **Pendiente:** PT-1 y PT-2 en Android; PT-3 y PT-5.
