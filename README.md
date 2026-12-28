# DeepWatch

Extensión de Firefox para usar YouTube con intención: videos largos, sin Shorts, sin scroll infinito y con un límite de tiempo por día.

> **Estado: en desarrollo.** Las especificaciones de la v1 están aprobadas, pero todavía no hay una versión para instalar.

## Por qué

El problema no es YouTube, sino el scroll: abrirlo para ver algo y terminar una hora después saltando entre videos cortos. DeepWatch no bloquea el sitio. Le pone un final al feed y deja a la vista contenido que pide atención, para mirar o para escuchar de fondo.

## Qué va a hacer la v1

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

## Cómo va a funcionar

DeepWatch busca filtrar los datos que YouTube envía al navegador antes de que la página los muestre, en lugar de ocultar elementos ya dibujados. Los valores van fijos en el código, sin pantalla de configuración: relajar un límite tiene que costar más que el impulso de hacerlo.

- WebExtension Manifest V3 en TypeScript.
- Un solo paquete para Firefox de escritorio (Fedora) y Android.
- Sin servidores: el tiempo de uso se guarda solo en el dispositivo.

El diseño se valida primero con pruebas técnicas, así que puede cambiar.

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
- [ ] Firma, instalación y publicación

## Cómo se desarrolla

El proyecto sigue un desarrollo guiado por specs con asistencia de IA: cada funcionalidad se define primero como historia de usuario, con criterios de aceptación que después se convierten en pruebas. Todo está en [`specs/`](specs/README.md).

```bash
npm install
npm run check          # tipos, pruebas y linter
npm run verify:local   # límite diario en Firefox real, contra una página local
npm run package        # paquete sin firmar en web-ext-artifacts/
```

Los datos de YouTube que usan las pruebas están anonimizados (`npm run anonymize`).

## Licencia

[MIT](LICENSE). Proyecto personal, sin relación con YouTube ni Google.
