# INS: Instalación

## INS-01: Modo por usuario de Linux
- **CA1:** Con el archivo de modo en `estudio`, Firefox funciona en modo estudio con cualquier cuenta de Google o sin sesión.
- **CA2:** Sin archivo, o con un valor inválido, funciona en modo ocio.
- **CA3:** El archivo de un usuario no afecta al otro.
- **CA4:** El modo activo se ve en el botón de la extensión, pero no se cambia ahí.

## INS-02: Paquete firmado
- **CA1:** Un comando genera el paquete y otro lo firma en AMO como no listado.
- **CA2:** Las credenciales de AMO se leen del entorno y nunca se guardan en el repositorio.
- **CA3:** El manifiesto declara que no se recopilan datos.
- **CA4:** El identificador de la extensión es fijo y no contiene datos personales.
- **CA5:** Actualizar conserva el contador y el historial de uso.

## INS-03: Protección en la PC
Como usuario, quiero que quitar la extensión no sea un clic.

- **CA1:** Con la política instalada, en `about:addons` no se puede desactivar ni quitar la extensión, en ninguno de los dos usuarios.
- **CA2:** La política no cambia ninguna otra función de Firefox.
- **CA3:** Si ya existe un `policies.json`, en `/etc/firefox/policies` o en la carpeta de Firefox, el instalador se detiene y muestra qué agregar; no lo sobrescribe. Firefox lee uno solo, y el de `/etc` anula al otro.
- **CA4:** El README explica cómo revertirlo.
- **CA5:** La política pide activarla en ventanas privadas (`private_browsing`). Se verifica qué pasa en ventanas privadas. Si la extensión no puede activarse ahí por política, se documenta como límite conocido.

## INS-04: Android
- **CA1:** El README explica la instalación del paquete firmado en Firefox para Android. `(manual)`
- **CA2:** Todas las historias FIL, OCI y LIM se verifican en `m.youtube.com`. `(manual)`
- **CA3:** El audio con pantalla apagada funciona igual que sin la extensión. `(manual)`

## INS-05: Repositorio público
- **CA1:** Los JSON de prueba no contienen cuentas, historial, cookies, tokens ni identificadores personales. Una prueba automática lo revisa.
- **CA2:** Las notas personales de planificación no se publican.
- **CA3:** El README explica qué hace, por qué, cómo se instala y sus límites.
- **CA4:** El código se publica con licencia MIT.
