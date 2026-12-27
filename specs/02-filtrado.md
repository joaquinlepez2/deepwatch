# FIL: Filtrado común

## FIL-01: Eliminar Shorts
Como usuario, quiero que no aparezca ningún Short, para no caer en contenido rápido.

- **CA1:** Dado cualquier listado con Shorts, cuando se muestra, entonces no aparece ninguna estantería, tarjeta ni pestaña de Shorts.
- **CA2:** El menú lateral (PC) y la barra inferior (Android) no tienen acceso a Shorts.
- **CA3:** La detección usa el tipo de elemento o la URL, no la duración. Un video normal de 45 segundos en modo estudio sigue visible.
- **CA4:** Dado `/shorts/ID`, por enlace externo o navegación interna, entonces se llega al inicio con un aviso y no se reproduce nada.
- **CA5:** Si falla el filtro de datos, el CSS de respaldo oculta igual los Shorts conocidos.

## FIL-02: Duración mínima en ocio
Como usuario en ocio, quiero ver solo videos de 20 minutos o más.

- **CA1:** Un video de 19:59 se oculta; uno de 20:00 se muestra.
- **CA2:** Se interpretan `MM:SS` y `H:MM:SS`, con la interfaz en español o inglés.
- **CA3:** Los directos y estrenos se muestran aunque no tengan duración.
- **CA4:** Un video sin duración reconocible, que no sea directo ni estreno, se oculta.
- **CA5:** Rige en inicio, búsqueda, canales, relacionados, suscripciones y listas ajenas; no en listas propias ni historial.
- **CA6:** En estudio no se aplica.

## FIL-03: "Cargar más" en lugar de scroll infinito
Como usuario, quiero decidir cuándo ver más resultados.

- **CA1:** En búsqueda, canales, suscripciones, listas e historial, llegar al final no pide datos nuevos.
- **CA2:** Cada clic en "Cargar más" agrega una tanda. Si tras filtrar quedan menos de 5 videos, suma otras hasta llegar a 5.
- **CA3:** Se piden como máximo 3 tandas extra por clic. Si no queda ningún video, se avisa y el botón permanece.
- **CA4:** Si no hay más datos, el botón desaparece.
- **CA5:** El inicio y los relacionados no tienen "Cargar más".
- **CA6:** Al volver atrás desde un video, el botón sigue disponible y funciona.

## FIL-04: Ocultar distracciones
- **CA1:** No se muestran tendencias, notificaciones, pantallas finales ni vistas previas animadas.
- **CA2:** Los comentarios empiezan plegados en cada video y se abren y se cierran con un botón. En `m.youtube.com` ya se abren aparte, con un toque.
- **CA3:** Una vez abiertos, los comentarios no cargan más sin una acción del usuario.

## FIL-05: Fallo seguro
Como usuario, quiero que un cambio de YouTube no me devuelva el feed sin filtrar.

- **CA1:** Si no se reconoce la estructura del inicio o de los relacionados, esa sección se oculta y aparece un aviso. Si un video no trae la sección de relacionados, no hay aviso: algunos no tienen.
- **CA2:** La búsqueda y la reproducción siguen funcionando aunque falle el filtro.
- **CA3:** Un error de la extensión nunca deja la página en blanco.
- **CA4:** El aviso indica la superficie y la versión, sin datos personales.
- **CA5:** El límite diario sigue funcionando aunque falle el filtrado.
