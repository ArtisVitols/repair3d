#!/usr/bin/env bash
# Build one raw asset: asset.sh exterior [lines of output].  Ends with an error if Blender fails, so that no old file is used by mistake.
set -o pipefail
cd "$(dirname "$0")/../.." && timeout 280 blender -b --python-exit-code 1 -P scripts/blender/build.py -- "$1" "$PWD/build/raw/$1.glb" 2>&1 | { grep -v '^Blender\|^$\|^Info' || true; } | tail -"${2:-12}"
