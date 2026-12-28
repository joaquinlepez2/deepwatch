# DeepWatch

Extensión de Firefox para usar YouTube con intención: videos largos, sin Shorts, sin scroll infinito y con un límite de tiempo por día.

> **Estado:** la versión 1.0.0 está publicada para Firefox de escritorio (Linux) y Android. Se descarga en [Releases](https://github.com/joaquinlepez2/deepwatch/releases).

## Por qué

El problema no es YouTube, sino el scroll: abrirlo para ver algo y terminar una hora después saltando entre videos cortos. DeepWatch no bloquea el sitio. Le pone un final al feed y deja a la vista contenido que pide atención, para mirar o para escuchar de fondo.

## Qué hace

- **Eliminar los Shorts** en todo el sitio.
- **Mostrar solo videos de 20 minutos o más** en el modo ocio.
- **Limitar el inicio a 25 videos**, que se renuevan cada 6 horas aunque recargues la página.
- **Cambiar el scroll infinito** por un botón "Cargar más".
- **Limitar el uso a 2 horas por día** en cada dispositivo o perfil, con un resumen semanal.

### Dos modos

| | Ocio | Estudio |
|---|---|---|
| Inicio | 25 videos recomendados | Solo el buscador de YouTube |
| Duración mínima | 20 minutos | Sin mínimo |
| Relacionados | Hasta 5 | Ocultos |
| Suscripciones | Disponibles | Bloqueadas |
| Shorts | Eliminados | Eliminados |

El modo se define por usuario de Linux, para que pasar de estudio a ocio no sea un clic. En Android se usa siempre el modo ocio.

## Cómo funciona

DeepWatch filtra los datos que YouTube envía al navegador antes de que la página los muestre, en lugar de ocultar elementos ya dibujados. Los valores van fijos en el código, sin pantalla de configuración: relajar un límite tiene que costar más que el impulso de hacerlo.

- WebExtension Manifest V3 en TypeScript.
- Un solo paquete para Firefox de escritorio (Fedora) y Android.
- Sin servidores: el tiempo de uso se guarda solo en el dispositivo.

## Instalación en la PC

Hace falta clonar este repositorio y descargar el `.xpi` firmado de [Releases](https://github.com/joaquinlepez2/deepwatch/releases). El identificador de la extensión pertenece a la cuenta que la firmó: para firmar una copia propia hay que cambiarlo en `src/manifest.json`, `tools/modo.sh`, `tools/politica.json` y `tools/proteccion.sh`.

En Fedora, para todos los usuarios del equipo:

```bash
sudo tools/proteccion.sh instalar deepwatch-1.0.0.xpi
bash tools/modo.sh estudio   # solo en el usuario de estudio; sin esto queda en ocio
```

Después hay que reiniciar Firefox en cada usuario. La extensión se instala con una política de Firefox que impide desactivarla o quitarla desde `about:addons`. Para actualizar, se repite el primer comando con una versión más nueva.

Si ya hay un `policies.json`, el instalador no lo toca y muestra qué agregar.

**Para revertirlo:** `sudo tools/proteccion.sh quitar`, reiniciar Firefox y quitar la extensión en `about:addons`. `bash tools/modo.sh borrar` elimina el modo del usuario.

## Instalación en Android

1. Descargar el `.xpi` de [Releases](https://github.com/joaquinlepez2/deepwatch/releases) al teléfono, sin abrirlo.
2. En Firefox, abrir Ajustes → Acerca de Firefox y tocar 5 veces el logo.
3. Volver a Ajustes, entrar a "Instalar extensión desde archivo" y elegir el `.xpi`.
4. Aceptar los permisos y marcar la navegación privada, para que ahí también filtre.
5. Recargar las pestañas de YouTube que ya estaban abiertas.

Para actualizar, se repiten los pasos con una versión más nueva: el tiempo de uso se conserva. La opción del paso 3 desaparece al reiniciar Firefox y se vuelve a activar con el paso 2. Para quitarla: menú → Extensiones → Administrar extensiones → DeepWatch → Eliminar. En Android no hay una política que lo impida.

## Límites

- Es fricción, no un candado: quien administra el dispositivo siempre puede desactivarla.
- YouTube no documenta sus datos internos y los cambia sin aviso. Si el filtro falla, el inicio y los relacionados se ocultan, y la búsqueda sigue funcionando.
- No cubre la app de YouTube, YouTube Music ni los videos incrustados en otros sitios.

## Hoja de ruta

- [x] Especificaciones de la v1
- [x] Pruebas técnicas
- [x] Base del proyecto
- [x] Filtrado: Shorts, duración y "Cargar más"
- [x] Límite diario
- [x] Modo ocio
- [x] Modo estudio
- [x] Firma, instalación y publicación

## Cómo se desarrolla

El proyecto sigue un desarrollo guiado por specs con asistencia de IA: cada funcionalidad se define primero como historia de usuario, con criterios de aceptación que después se convierten en pruebas. Todo está en [`specs/`](specs/README.md).

```bash
npm install
npm run check          # tipos, pruebas y linter
npm run verify:local   # límite diario en Firefox real, contra una página local
npm run package        # paquete sin firmar en web-ext-artifacts/
npm run sign           # lo firma en AMO como no listado
```

`npm run sign` envía el paquete y el código fuente a AMO. Lee `WEB_EXT_API_KEY` y `WEB_EXT_API_SECRET` del entorno o de un archivo `.env`, que Git ignora. AMO acepta cada versión una sola vez: antes de firmar otra hay que subir `version` en `package.json`.

Los datos de YouTube que usan las pruebas están anonimizados (`npm run anonymize`).

## Licencia

[MIT](LICENSE). Proyecto personal, sin relación con YouTube ni Google.
