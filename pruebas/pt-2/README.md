# PT-2: Modo por usuario de Linux

**Estado:** funciona en escritorio con los dos usuarios reales, y en Android queda en ocio.

Código descartable. `node probar.mjs` simula usuarios con carpetas personales temporales. `modo.sh` crea, muestra o borra el archivo de modo del usuario actual.

## Evidencia

Firefox 162 en Fedora, modo headless, 2026-12-27. El modo se lee igual desde la página y desde el fondo.

| Archivo de modo | Modo |
|---|---|
| `estudio` | Estudio |
| `ocio` | Ocio |
| No existe | Ocio |
| Valor inválido o de otro tipo | Ocio |
| JSON roto | Ocio |

Con los dos usuarios reales de la PC (prueba manual), mientras existía el archivo en el de estudio:

| Usuario | Archivo | Modo que mostró la extensión |
|---|---|---|
| Estudio | `estudio` | Estudio |
| Ocio | No existe | Ocio |

| Criterio | Resultado |
|---|---|
| CA1: con `estudio`, la extensión lee ese modo | Cumple |
| CA2: sin archivo, o en Android, queda en ocio sin errores | Cumple. En Android 13 con Firefox 162, `storage.managed` devuelve un error que se trata como ocio (`node telefono.mjs`) |
| CA3: el archivo de un usuario no afecta al otro | Cumple |

## Hallazgos para las próximas etapas

- El archivo va en `~/.mozilla/managed-storage/`, aunque Firefox guarde el perfil en `~/.config/mozilla`. En `~/.config/mozilla/managed-storage/` no se lee.
- Crear `~/.mozilla/managed-storage/` no cambió el perfil que usa Firefox.
- Si existe `~/.mozilla`, el lanzador de Fedora instala ahí el paquete de idioma de Firefox. Desinstalar DeepWatch debe borrar solo su archivo, no la carpeta.
- Cambiar el archivo con Firefox abierto no tuvo efecto. El instalador tiene que pedir reiniciar Firefox (INS-01).
- Sin archivo, `storage.managed` devuelve un error; hay que tratarlo como ocio.
- La lectura es asincrónica: tardó entre 26 y 88 ms desde la página. El interceptor puede necesitar el modo antes; hay que resolverlo junto con la lista fija (PT-4).

## Decisión

Usar `storage.managed`. No hace falta un native messaging host en la PC.
