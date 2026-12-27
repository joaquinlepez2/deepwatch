#!/usr/bin/env bash
# Usage: modo.sh estudio|ocio|ver|borrar   Manages the PT-2 mode file of the current Linux user only.
set -euo pipefail
id="pt2@deepwatch.invalid"
dir="$HOME/.mozilla/managed-storage"
file="$dir/$id.json"
case "${1:-}" in
  estudio|ocio)
    mkdir -p "$dir"
    printf '{"name":"%s","description":"DeepWatch PT-2","type":"storage","data":{"modo":"%s"}}\n' "$id" "$1" > "$file"
    echo "Modo $1 para el usuario $(id -un)." ;;
  ver)
    if [ -f "$file" ]; then cat "$file"; else echo "Sin archivo de modo para el usuario $(id -un)."; fi ;;
  borrar)
    rm -f "$file"
    # rmdir only removes empty folders, so anything else in ~/.mozilla is kept.
    rmdir "$dir" "$HOME/.mozilla" 2>/dev/null || true
    echo "Archivo de modo borrado." ;;
  *) echo "Uso: modo.sh estudio|ocio|ver|borrar" >&2; exit 1 ;;
esac
