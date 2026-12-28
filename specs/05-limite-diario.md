# LIM: Límite diario

Dos horas por día en cada entorno, incluido estudio.

## LIM-01: Medir el tiempo
Como usuario, quiero que se mida mi uso real, incluso cuando solo escucho.

- **CA1:** Cuenta el tiempo de reproducción, también en segundo plano o con la pantalla apagada.
- **CA2:** Cuenta el tiempo con una pestaña de YouTube visible, aunque no reproduzca.
- **CA3:** No cuenta una pestaña oculta y en pausa.
- **CA4:** Varias pestañas a la vez cuentan una sola vez.
- **CA5:** Cuenta el tiempo real: una hora a velocidad 2x es una hora.
- **CA6:** El contador sobrevive al cierre de Firefox; un corte brusco pierde como máximo 30 segundos.
- **CA7:** El tiempo con el equipo suspendido no cuenta.
- **CA8:** En una hora de uso, el error es menor a 1 minuto. `(en Android se comprueba con el uso)`

## LIM-02: Aviso previo
- **CA1:** Cuando quedan 10 minutos aparece un aviso que no detiene el video.
- **CA2:** Aparece una sola vez por día, aunque haya varias pestañas. Si YouTube suena en una pestaña oculta, espera a que haya una visible.

## LIM-03: Bloqueo
Como usuario, quiero que YouTube se cierre al llegar al límite.

- **CA1:** Al llegar a 120 minutos se pausan los videos de todas las pestañas y una pantalla cubre YouTube.
- **CA2:** La pantalla muestra el tiempo usado y la hora de desbloqueo, sin botón para extender.
- **CA3:** Recargar, abrir otra pestaña o reiniciar Firefox mantiene el bloqueo.
- **CA4:** Los atajos de teclado y los controles multimedia no reanudan el video.

## LIM-04: Reinicio a las 4:00
- **CA1:** El uso de las 3:59 pertenece al día anterior; el de las 4:00, al nuevo.
- **CA2:** A las 4:00 se levanta el bloqueo, también en pestañas abiertas, y los videos quedan en pausa.
- **CA3:** Si Firefox estaba cerrado a las 4:00, el reinicio se aplica al abrirlo.

## LIM-05: Resumen de uso
Como usuario, quiero ver mis horas semanales para saber si el proyecto funciona.

- **CA1:** El botón de la extensión muestra el tiempo de hoy, el restante y el total de cada una de las últimas 8 semanas.
- **CA2:** Es solo de lectura: no permite cambiar ni borrar nada.
- **CA3:** Los datos no salen del dispositivo.
