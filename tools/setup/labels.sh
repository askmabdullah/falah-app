#!/usr/bin/env bash
# Create or update the repo labels from .github/labels.yml. Needs `gh auth login`.
# Usage: labels.sh [--dry-run] [labels-file]
#   --dry-run prints each gh command and runs nothing.
set -euo pipefail
cd "$(dirname "$0")/../.."
dry=0
file=".github/labels.yml"
for arg in "$@"; do
  case "$arg" in
    --dry-run) dry=1 ;;
    *) file="$arg" ;;
  esac
done

unquote() {
  local v="$1"
  case "$v" in
    \"*\") v="${v#\"}"; v="${v%\"}" ;;
    \'*\') v="${v#\'}"; v="${v%\'}" ;;
  esac
  printf '%s' "$v"
}

name=""
name_line=0
n=0
while IFS= read -r line || [ -n "$line" ]; do
  n=$((n + 1))
  line="${line%$'\r'}"
  case "$line" in
    "" | "#"*) continue ;;
    "- name: "*)
      if [ -n "$name" ]; then
        echo "labels.sh: line $name_line: label '$name' has a name but no color" >&2
        exit 1
      fi
      name="$(unquote "${line#- name: }")"
      name_line=$n
      ;;
    "  color: "*)
      if [ -z "$name" ]; then
        echo "labels.sh: line $n: color without a name" >&2
        exit 1
      fi
      color="$(unquote "${line#  color: }")"
      if [ "$dry" = 1 ]; then
        printf 'would run: gh label create --color %q --force -- %q\n' "$color" "$name"
      else
        gh label create --color "$color" --force -- "$name"
      fi
      name=""
      ;;
    *)
      echo "labels.sh: line $n: not understood: $line" >&2
      exit 1
      ;;
  esac
done < "$file"
if [ -n "$name" ]; then
  echo "labels.sh: line $name_line: label '$name' has a name but no color" >&2
  exit 1
fi
