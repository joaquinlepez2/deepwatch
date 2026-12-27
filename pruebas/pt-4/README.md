# PT-4: Relleno y lista fija del inicio

**Estado:** funciona en escritorio, con y sin sesión iniciada, y en Android. La lista a las 6 horas (CA3) se verificará con el uso.

Código descartable. `node probar.mjs` arma listas en dos perfiles temporales de Firefox. `node probar.mjs restaurar` muestra la última lista guardada en un perfil nuevo; se corre 6 horas después de armarla.

## Evidencia

Firefox 162 en Fedora, modo headless, sin cuenta, 2026-12-27.

| Criterio | Resultado |
|---|---|
| CA1: 25 videos de 20 min o más, sin repetidos, en 10 pedidos como máximo | Cumple: 25 de 25 en los 6 intentos |
| CA2: cantidad de pedidos | 1 pedido en 2 intentos y 2 pedidos en 4, además de la carga inicial |
| CA3: la lista se muestra igual a las 6 horas y sus enlaces funcionan | Se verificará con el uso, por decisión del 2026-12-27 |

Con sesión iniciada, en el Firefox habitual del usuario (prueba manual): 25 videos únicos con 1 pedido (16 + 9), sin errores, y la misma lista al recargar y al volver al inicio desde un video.

En Android 13 (Samsung A71, Firefox 162), con sesión iniciada (`node telefono.mjs`):

- 25 videos únicos en los 4 intentos, con 6 pedidos cada vez. La lista estuvo lista en unos 2,5 segundos.
- La misma lista al recargar y al volver al inicio desde un video.
- 25 de 25 miniaturas válidas. Se abrió un video de la lista; los otros 24 enlaces no se comprobaron.

Sobre CA3, ya se comprobó que:

- Al recargar o volver al inicio aparecen los mismos 25 videos en el mismo orden.
- La lista se muestra igual en otro perfil, sin historial, a menos de un minuto de armada: 25 enlaces y 25 miniaturas válidos.
- Adelantando 6 horas la fecha guardada, se arma una lista nueva.

Falta saber si los datos y las miniaturas siguen sirviendo después de 6 horas reales.

## Cómo funciona

- **Primera vez:** se deja en la página solo el elemento de continuación de YouTube. La página muestra su indicador de carga y pide más videos; la extensión reúne los 25 y responde con todos juntos.
- **Con lista guardada:** se reemplazan los datos del inicio antes de que se dibujen. En la carga inicial no hay pedidos de videos; en la navegación interna YouTube hace el suyo y se reemplaza la respuesta.
- Los pedidos extra reutilizan los encabezados del pedido original.

## Hallazgos para las próximas etapas

- La lista tiene que leerse de forma sincrónica al empezar la página. El prototipo usa `localStorage` de YouTube; `storage.local` es asincrónico. OCI-02 tiene que resolver esto sin confiar en datos que la página puede modificar.
- La lista completa ocupa unos 460 KB. Conviene guardar solo lo necesario.
- La lista estuvo lista entre 4 y 8 segundos después de abrir la página, con dos Firefox a la vez en modo headless.
- En el teléfono cada tanda trae 4 o 5 videos, contra más de 20 en escritorio. Por eso hacen falta 6 pedidos; el máximo de 10 deja poco margen si se filtra más.
- Hay que cuidar la cantidad de pedidos: tras muchas pruebas automáticas seguidas, Google pidió un captcha en los perfiles sin sesión. Conviene espaciarlas.
- Los directos vienen sin duración, con la etiqueta "EN VIVO". El prototipo los descarta; la v1 debe permitirlos (FIL-02).
- Sin cuenta ni historial, YouTube no recomienda nada en el inicio.

## Decisión

Guardar los datos originales y reutilizarlos. Si con el uso los datos o las miniaturas vencen antes de las 6 horas, guardar solo los datos básicos y dibujar tarjetas propias.
