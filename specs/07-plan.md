# Plan

Las pruebas automáticas corren en cada cambio. Las verificaciones que necesitan al usuario, el teléfono o visitas a YouTube se agrupan: se avanza el código de varias etapas y se comprueban juntas en una sola pasada (decisión del 2026-12-27). Hasta esa pasada, una etapa queda "implementada, sin verificar".

| Etapa | Historias | Resultado |
|---|---|---|
| 0. Pruebas técnicas | PT-1 a PT-4 (PT-5 pasa a la etapa 3) | Arquitectura confirmada o corregida |
| 1. Base | Proyecto, pruebas y JSON anonimizados (INS-05 CA1) | Extensión vacía que carga en PC y Android |
| 2. Filtrado | FIL-01 a FIL-05 | Sin Shorts, sin videos cortos, sin scroll infinito |
| 3. Límite diario | LIM-01 a LIM-05, con PT-5 | Dos horas por día, con medición |
| 4. Ocio | OCI-01 a OCI-04 | Inicio de 25 videos fijos |
| 5. Estudio | INS-01, EST-01 a EST-03 | Los dos modos en la PC |
| 6. Entrega | INS-02 a INS-05 | v1 firmada, instalada y publicada |

El límite diario va antes que el inicio de ocio porque ataca el problema principal y empieza a juntar datos.

## Definición de terminado

Una historia está terminada cuando:

1. Todos sus criterios tienen una prueba automática que pasa o una verificación manual anotada.
2. Se comprobó en Firefox de escritorio y, si corresponde, en el teléfono.
3. No agrega permisos ni pedidos de red que no estén en las specs.
4. Su spec refleja lo que realmente se hizo.
