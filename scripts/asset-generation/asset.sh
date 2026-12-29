#!/usr/bin/env bash
# build one raw asset: asset.sh exterior
cd "$(dirname "$0")/../.." && timeout 280 blender -b --python-exit-code 1 -P scripts/blender/build.py -- "$1" "$PWD/build/raw/$1.glb" 2>&1 | grep -v '^Blender\|^$\|^Info' | tail -"${2:-12}"
