# OCI: Modo ocio

## OCI-01: Inicio limitado a 25 videos
Como usuario en ocio, quiero recomendaciones con un final claro.

- **CA1:** El inicio muestra como máximo 25 videos, sin repetidos, que cumplen FIL-01 y FIL-02.
- **CA2:** Si la primera respuesta trae menos, se piden continuaciones en segundo plano, con un máximo de 10 pedidos.
- **CA3:** Si no se llega a 25, se muestran los que haya, sin error.
- **CA4:** Mientras se completa hay un indicador de carga y nunca se ven videos sin filtrar.
- **CA5:** Al final de la lista se indica cuándo se renueva.
- **CA6:** No aparecen mixes, listas, publicaciones, anuncios en tarjetas ni botones de categorías.

## OCI-02: Lista fija por 6 horas
Como usuario en ocio, quiero que recargar no me dé videos nuevos.

- **CA1:** Dada una lista creada hace menos de 6 horas, al recargar, abrir otra pestaña o reiniciar Firefox aparecen los mismos videos en el mismo orden.
- **CA2:** Pasadas 6 horas, la siguiente visita al inicio crea una lista nueva. Una página ya abierta no cambia sola.
- **CA3:** Dos pestañas abiertas a la vez muestran la misma lista.
- **CA4:** Una lista vacía o incompleta por un error de red no se guarda.

## OCI-03: Relacionados limitados
- **CA1:** Junto al video hay como máximo 5 relacionados que cumplen los filtros, sin continuación.
- **CA2:** Si hay menos de 5, no se piden más.
- **CA3:** Si el video actual dura menos de 20 minutos y no es directo ni estreno, no se muestran relacionados. Si no se conoce su duración, se muestran.

## OCI-04: Reproducción automática filtrada
Como usuario en ocio, quiero escuchar videos largos seguidos sin que aparezca uno corto.

- **CA1:** Al terminar un video, el siguiente es uno de los relacionados visibles.
- **CA2:** Si no hay relacionados visibles, la reproducción se detiene.
- **CA3:** Dentro de una lista, continúa con el siguiente elemento visible de la lista.
- **CA4:** Se respeta el interruptor de reproducción automática de YouTube.
- **CA5:** Funciona con la pestaña en segundo plano y en Android con la pantalla apagada. `(manual)`
