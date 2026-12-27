# PT-3: Instalación en Android

**Estado:** funciona. Prueba manual del 2026-12-27 en Android 13 (Samsung A71, Firefox 162 estable).

Código descartable: muestra un cartel verde durante 10 segundos al abrir YouTube.

- Armar el paquete: `npx web-ext@10.10.0 build --source-dir pruebas/pt-3/extension --artifacts-dir web-ext-artifacts`
- Firmarlo como **no listado** en [addons.mozilla.org](https://addons.mozilla.org/developers/addon/submit/distribution).

| Criterio | Resultado |
|---|---|
| CA1: se instala en Firefox estable | Cumple |
| CA2: sigue activo después de reiniciar el teléfono | Cumple |

## Cómo se instala

1. Copiar el `.xpi` firmado al teléfono.
2. En Firefox: Ajustes → Acerca de Firefox, y tocar 5 veces el logo.
3. Ajustes → Instalar extensión desde archivo, y elegir el `.xpi`.

## Hallazgos para las próximas etapas

- AMO aprobó el paquete no listado en minutos, sin errores ni avisos.
- La cuenta de AMO exige verificación en dos pasos. Para firmar desde la terminal (INS-02) faltan las claves de la API.
- El manifiesto tiene que declarar `data_collection_permissions`; con `none` alcanza.
- Borrar un complemento en AMO inutiliza su identificador para siempre.
- Falta comprobar que una actualización conserve los datos (INS-02 CA5).

## Decisión

Distribuir en Android un paquete firmado y no listado. No hace falta publicar en el catálogo de AMO.
