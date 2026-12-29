#!/bin/sh
# Copies this project to its public repository. The operator's PDFs stay out: they carry its logo and are not part of the open data.
set -eu
cd "$(dirname "$0")/.."
to="${1:?folder of the public repository}"
git ls-files | grep -v '^data/lifts/pdf/' | tar -cf - -T - | tar -xf - -C "$to"
grep -qx 'data/lifts/pdf/' "$to/.gitignore" || echo 'data/lifts/pdf/' >> "$to/.gitignore"
git -C "$to" status --short
