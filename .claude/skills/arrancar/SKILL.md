---
name: arrancar
description: Retoma el proyecto DeepWatch. Trae los últimos cambios, lee la bitácora y muestra el avance y el próximo paso.
disable-model-invocation: true
allowed-tools: Read, Bash(git fetch:*), Bash(git status:*), Bash(git log:*), Bash(git pull --ff-only:*)
---

# Arrancar la sesión

No modifiques archivos ni empieces a trabajar hasta que el usuario confirme.

## 1. Actualizar el repositorio

1. Ejecuta `git fetch`, después `git status -sb`.
2. Si la rama está detrás del remoto y no hay cambios locales, ejecuta `git pull --ff-only`.
3. Si hay cambios sin commitear, commits sin subir o ramas divergentes, no los toques: no hagas stash, merge, rebase ni reset. Infórmalo en el resumen.
4. Si `git fetch` falla, sigue con lo local y avisa que puede estar desactualizado.

## 2. Leer el estado

1. Lee `BITACORA.md`: el estado actual y las últimas tres sesiones.
2. Lee `specs/07-plan.md` y la spec del próximo paso.
3. Ejecuta `git log --oneline -10` y compáralo con la bitácora. Si no coinciden, señálalo: valen el código y los commits.

## 3. Mostrar el pantallazo

Responde en español, breve, con:

- **Repositorio:** si se actualizó, qué llegó y si hay algo local pendiente.
- **Avance:** tabla de etapas con su estado.
- **Última sesión:** qué se hizo.
- **Listo para comenzar:** la próxima tarea, qué resultado debe dar y si algo la bloquea.

Termina preguntando si arrancas con esa tarea.

## Durante el resto de la sesión

Al completar una tarea, o cuando el usuario diga que termina, actualiza `BITACORA.md`:

- Corrige **Estado actual** para que refleje la realidad.
- Agrega la sesión arriba de las anteriores, o amplía la de hoy si ya existe. De dos a cinco líneas: hecho, decisiones y pendientes.
- Anota como hecho solo lo comprobado. Si algo falló o quedó a medias, dilo.
- El repositorio es público: no incluyas datos personales, cuentas, credenciales ni historial de YouTube.

Si se completó una etapa, marca también la hoja de ruta de `README.md`. No hagas commit ni push sin que el usuario lo pida; al cerrar, recuérdale si quedó algo sin subir.
