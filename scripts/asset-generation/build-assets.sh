#!/usr/bin/env bash
# Full asset pipeline: Blender geometry -> raw GLB -> ambient occlusion (Cycles) -> welded, quantised, meshopt-compressed GLB in public/models.
# Arguments: any of exterior interior engine door tools textures.  Occlusion is always baked for the whole car, because parts shade each other.
set -euo pipefail
cd "$(dirname "$0")/../.."
all=(exterior interior engine door tools); targets=("$@"); [ ${#targets[@]} -eq 0 ] && targets=("${all[@]}" textures)
mkdir -p public/models public/textures
quiet() { grep -v '^Blender\|^$\|^Info\|Fra:\|Saved\|Deprecat\|primitive_plane_add' || true; }
if [[ " ${targets[*]} " == *" textures "* ]]; then
  bake() { blender -b --python-exit-code 1 -P scripts/blender/textures.py -- build/textures "$@" 2>&1 | quiet; }
  bake grain leather moulded cast spangle brushed foam flake peel & a=$!; bake cloth cloth_flat prism carpet headliner sidewall tread & b=$!; wait $a; wait $b
  python3 scripts/optimization/textures.py build/textures public/textures
fi
models=(); for t in "${targets[@]}"; do [ "$t" = textures ] || models+=("$t"); done
[ ${#models[@]} -eq 0 ] && exit 0
pids=(); for t in "${models[@]}"; do scripts/asset-generation/asset.sh "$t" 3 & pids+=($!); done; for p in "${pids[@]}"; do wait "$p"; done
for t in "${all[@]}"; do [ -s "build/raw/$t.glb" ] || { echo "missing $t: build all models once"; exit 1; }; done
blender -b --python-exit-code 1 -P scripts/blender/ao.py -- build/raw 2>&1 | quiet
pids=(); for t in "${all[@]}"; do node scripts/optimization/optimize.mjs "build/raw/$t.glb" "public/models/$t.glb" & pids+=($!); done; for p in "${pids[@]}"; do wait "$p"; done
