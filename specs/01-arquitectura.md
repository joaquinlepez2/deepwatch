# Arquitectura

WebExtension Manifest V3 en TypeScript. Un solo paquete para PC y Android.

## Componentes

| Componente | Responsabilidad |
|---|---|
| **Interceptor** (contexto de la página, `document_start`) | Modifica `ytInitialData`, `ytInitialPlayerResponse` y las respuestas de `youtubei/v1` antes de que YouTube las use |
| **Filtros** (funciones puras) | Reciben JSON, modo y superficie; devuelven JSON filtrado y un diagnóstico. Sin DOM ni red |
| **Interfaz** (script aislado) | CSS de respaldo, buscador de estudio, "Cargar más", avisos y pantalla de bloqueo |
| **Fondo** | Contador diario, modo, lista fija del inicio y bloqueo |
| **Configuración** | Constantes de `00-producto.md` |

## Reglas

- La lógica de filtrado y de tiempo se prueba sin navegador.
- El interceptor no expone permisos ni datos de la extensión a la página. Los mensajes que vienen de la página se validan.
- El fondo puede suspenderse: su estado se guarda en `storage.local`, nunca solo en memoria.
- El mismo filtro cubre la carga inicial y la navegación interna de YouTube.
- Permisos mínimos: `storage` y los dos sitios. Agregar otro exige actualizar esta spec.

## Pruebas técnicas previas

Código descartable. Cada una termina con una nota breve: funciona o no, evidencia y decisión.

### PT-1: Interceptar datos
¿Se pueden modificar los datos antes del primer dibujado, en escritorio y Android, tanto en la carga inicial como al navegar?
**Si falla:** ocultar por DOM y CSS, y revisar FIL y OCI.

### PT-2: Modo por usuario de Linux
¿`storage.managed` lee un manifiesto ubicado en la carpeta personal de cada usuario? ¿Android cae en ocio sin errores?
**Riesgo:** la política `3rdparty` tiene prioridad sobre ese archivo, así que no se debe declarar ahí la extensión.
**Si falla:** native messaging host.

### PT-3: Instalación en Android
¿Un paquete firmado y no listado se instala en Firefox estable del teléfono y sobrevive a un reinicio?
**Si falla:** evaluar una publicación listada en AMO.

### PT-4: Relleno y lista fija del inicio
¿Se pueden pedir continuaciones hasta reunir 25 videos y volver a mostrar los mismos datos 6 horas después? ¿Cuántos pedidos hacen falta?
**Si falla:** guardar solo los datos básicos y dibujar tarjetas propias.

### PT-5: Medir con pantalla apagada
¿El tiempo de reproducción se mide bien en Android con la pantalla bloqueada, sin cortar el audio?
**Si falla:** calcularlo con el avance del video al volver a la pestaña.
