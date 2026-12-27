# Specs

Fuente de verdad del proyecto. Si el código y las specs no coinciden, hay que corregir uno de los dos.

| Archivo | Contenido | Estado |
|---|---|---|
| [00-producto.md](00-producto.md) | Objetivo, alcance, parámetros, reglas por superficie, límites conocidos | Aprobada |
| [01-arquitectura.md](01-arquitectura.md) | Componentes y pruebas técnicas previas | Aprobada |
| [02-filtrado.md](02-filtrado.md) | FIL: Shorts, duración, paginación, fallos | Aprobada |
| [03-ocio.md](03-ocio.md) | OCI: inicio limitado, relacionados, reproducción automática | Aprobada |
| [04-estudio.md](04-estudio.md) | EST: buscador y bloqueo de superficies | Aprobada |
| [05-limite-diario.md](05-limite-diario.md) | LIM: medición, aviso, bloqueo | Aprobada |
| [06-instalacion.md](06-instalacion.md) | INS: firma, modos, políticas, Android | Aprobada |
| [07-plan.md](07-plan.md) | Orden de trabajo y definición de terminado | Aprobada |

## Metodología

1. **Estados:** Borrador → Aprobada → Implementada → Verificada. Solo se programa una spec aprobada.
2. **Una historia por tarea de IA.** Cada tarea recibe `00-producto.md`, `01-arquitectura.md` y su historia.
3. **Primero las pruebas.** Cada criterio de aceptación (`CA`) se convierte en una prueba automática, o en un paso manual si está marcado `(manual)`.
4. **Si la implementación contradice la spec, se detiene** y se corrige la spec antes de seguir.
5. **Los commits citan la historia**, por ejemplo `FIL-01: remove Shorts shelves`.
6. **Idiomas:** specs en español; código, comentarios y commits en inglés.
