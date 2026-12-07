#!/usr/bin/env bash
# Create or update the repo labels from .github/labels.yml. Needs `gh auth login`.
set -euo pipefail
cd "$(dirname "$0")/../.."
name=""
while IFS= read -r line || [ -n "$line" ]; do
  case "$line" in
    "- name: "*) name="${line#- name: }" ;;
    "  color: "*)
      color="${line#  color: }"
      gh label create "$name" --color "$color" --force
      ;;
  esac
done < .github/labels.yml
