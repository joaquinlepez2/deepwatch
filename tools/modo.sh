#!/usr/bin/env bash
# Usage: modo.sh estudio|ocio|ver|borrar   Sets the DeepWatch mode of the current Linux user only.
set -euo pipefail
id="deepwatch@deepwatch.invalid"
dir="$HOME/.mozilla/managed-storage"
file="$dir/$id.json"
case "${1:-}" in
  estudio|ocio)
    mkdir -p "$dir"
    printf '{"name":"%s","description":"DeepWatch","type":"storage","data":{"modo":"%s"}}\n' "$id" "$1" > "$file"
    echo "Modo $1 para el usuario $(id -un). Reinicia Firefox para aplicarlo." ;;
  ver)
    if [ -f "$file" ]; then cat "$file"; else echo "Sin archivo de modo para el usuario $(id -un): modo ocio."; fi ;;
  borrar)
    rm -f "$file"
    echo "Archivo de modo borrado: modo ocio. Reinicia Firefox para aplicarlo." ;;
  *) echo "Uso: modo.sh estudio|ocio|ver|borrar" >&2; exit 1 ;;
esac
