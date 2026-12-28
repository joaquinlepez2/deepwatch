#!/usr/bin/env bash
# Usage: sudo proteccion.sh instalar PAQUETE.xpi | quitar     proteccion.sh ver
# Installs the signed package for every Linux user, with a Firefox policy that blocks disabling and removing it.
# DESTDIR changes the root folder, only for tests.
set -euo pipefail
id="deepwatch@deepwatch.invalid"
root="${DESTDIR:-}"
policy="$root/etc/firefox/policies/policies.json"
package="$root/usr/local/share/deepwatch/deepwatch.xpi"
ours="$(dirname "$(readlink -f "$0")")/politica.json"
fail() { echo "$*" >&2; exit 1; }
need_root() { [ -n "$root" ] || [ "$(id -u)" = 0 ] || fail "Hace falta sudo."; }
is_ours() { [ -f "$policy" ] && cmp -s "$ours" "$policy"; }

case "${1:-}" in
  instalar)
    need_root
    xpi="${2:-}"
    [ -f "$xpi" ] || fail "Uso: sudo proteccion.sh instalar PAQUETE.xpi"
    unzip -p "$xpi" manifest.json 2>/dev/null | grep -qF "\"$id\"" || fail "El archivo no es un paquete de DeepWatch."
    unzip -l "$xpi" 2>/dev/null | grep -q "META-INF/mozilla.rsa" || fail "El paquete no está firmado: Firefox lo rechazaría. Ejecuta npm run sign."
    # Firefox reads only one policies.json, and the one in /etc hides the others. None is overwritten or hidden.
    for other in "$policy" "$root"/usr/lib{,64}/firefox/distribution/policies.json; do
      if [ -e "$other" ] && ! { [ "$other" = "$policy" ] && is_ours; }; then
        echo "Ya existe $other y no se modificó nada. Agrega esto a su contenido:" >&2
        cat "$ours" >&2
        echo "Y copia el paquete a ${package#"$root"}" >&2
        exit 1
      fi
    done
    install -D -m 644 "$xpi" "$package"
    install -D -m 644 "$ours" "$policy"
    echo "Protección instalada. Reinicia Firefox en cada usuario." ;;
  quitar)
    need_root
    if is_ours; then rm -f "$policy"
    elif [ -e "$policy" ]; then fail "$policy no es solo de DeepWatch: quita a mano la entrada $id."; fi
    rm -f "$package"
    rmdir "$(dirname "$package")" 2>/dev/null || true
    echo "Protección quitada. Reinicia Firefox; después la extensión se puede quitar en about:addons." ;;
  ver)
    if is_ours; then echo "Protección instalada."; elif [ -e "$policy" ]; then echo "Hay otra política en $policy."; else echo "Sin protección."; fi
    if [ -f "$package" ]; then echo "Paquete: versión $(unzip -p "$package" manifest.json | sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' | head -1)"; else echo "Sin paquete."; fi ;;
  *) fail "Uso: proteccion.sh instalar PAQUETE.xpi | quitar | ver" ;;
esac
