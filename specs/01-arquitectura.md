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
- La primera vez, el interceptor se registra justo después de instalar la extensión: las pestañas de YouTube ya abiertas hay que recargarlas.
- "Cargar más" retiene el pedido que YouTube hace al llegar al final de una lista y lo suelta al pulsar el botón. Los paneles que abre el usuario no se retienen.
- La lista fija del inicio se guarda en `storage.local`. Llega de la página, así que el fondo la valida, y nunca reemplaza una lista vigente. Como leerla es asincrónico, el inicio deja solo el pedido de "más" de YouTube y se responde con la lista completa.
- El modo se conoce antes de cargar la página: el fondo lo lee y registra con `scripting` el interceptor que corresponde. No se guarda en el almacenamiento de YouTube, que la página puede modificar.
- Permisos mínimos: `storage`, `scripting` y los dos sitios. Agregar otro exige actualizar esta spec.

## Pruebas técnicas previas

Código descartable. Cada una termina con una nota breve: funciona o no, evidencia y decisión.

### PT-1: Interceptar datos
¿Se pueden modificar los datos antes del primer dibujado, en escritorio y Android, tanto en la carga inicial como al navegar?

- **CA1:** En el inicio, la búsqueda y los relacionados, lo quitado nunca llega a verse, ni por un instante.
- **CA2:** Funciona en la carga inicial y al navegar dentro del sitio.
- **CA3:** YouTube sigue reproduciendo, buscando y navegando sin errores causados por la extensión.
- **CA4:** Se cumple en Firefox de escritorio y en Android.

**Si falla:** ocultar por DOM y CSS, y revisar FIL y OCI.

### PT-2: Modo por usuario de Linux
¿`storage.managed` lee un manifiesto ubicado en la carpeta personal de cada usuario? ¿Android cae en ocio sin errores?

- **CA1:** Con el archivo en `estudio`, la extensión lee ese modo.
- **CA2:** Sin archivo, o en Android, queda en ocio sin errores.
- **CA3:** El archivo de un usuario no afecta al otro.

**Riesgo:** la política `3rdparty` tiene prioridad sobre ese archivo, así que no se debe declarar ahí la extensión.
**Si falla:** native messaging host.

### PT-3: Instalación en Android
¿Un paquete firmado y no listado se instala en Firefox estable del teléfono y sobrevive a un reinicio?

- **CA1:** Se instala en Firefox estable.
- **CA2:** Sigue activo después de reiniciar el teléfono.

**Si falla:** evaluar una publicación listada en AMO.

### PT-4: Relleno y lista fija del inicio
¿Se pueden pedir continuaciones hasta reunir 25 videos y volver a mostrar los mismos datos 6 horas después? ¿Cuántos pedidos hacen falta?

- **CA1:** Se llega a 25 videos de 20 minutos o más, sin repetidos, en 10 pedidos como máximo.
- **CA2:** Se anota cuántos pedidos hicieron falta en varios intentos.
- **CA3:** 6 horas después, la lista guardada se muestra igual y sus enlaces funcionan. Se verifica con el uso, sin bloquear la etapa.

**Si falla:** guardar solo los datos básicos y dibujar tarjetas propias.

### PT-5: Medir con pantalla apagada
**Aplazada el 2026-12-27:** no se hace como prueba previa. Se verifica en el teléfono al implementar LIM-01 (CA1 y CA8), en la etapa 3.

¿El tiempo de reproducción se mide bien en Android con la pantalla bloqueada, sin cortar el audio?

- **CA1:** En una hora con la pantalla bloqueada, el error es menor a 1 minuto.
- **CA2:** El audio no se corta por culpa de la extensión.

**Si falla:** calcularlo con el avance del video al volver a la pestaña.
