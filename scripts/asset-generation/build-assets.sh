#!/usr/bin/env bash
# Full asset pipeline: Blender geometry -> raw GLB -> ambient occlusion (Cycles) -> welded, quantised, meshopt-compressed GLB in public/models.
# Arguments: any of exterior interior engine door tools workshop chassis brakes sunroof xenon textures.
# Occlusion of the base car is always baked for all its files together, because the parts shade each other; the extra modules are baked one by one.
set -euo pipefail
cd "$(dirname "$0")/../.."
base=(exterior interior engine door tools); extra=(workshop chassis brakes sunroof xenon); all=("${base[@]}" "${extra[@]}"); targets=("$@"); [ ${#targets[@]} -eq 0 ] && targets=("${all[@]}" textures)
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
done_=()
has() { local x; for x in "${@:2}"; do [ "$x" = "$1" ] && return 0; done; return 1; }
bakeao() { blender -b --python-exit-code 1 -P scripts/blender/ao.py -- build/raw "$@" 2>&1 | quiet; }
for t in "${models[@]}"; do if has "$t" "${base[@]}" && [ ${#done_[@]} -eq 0 ]; then
  for b in "${base[@]}"; do [ -s "build/raw/$b.glb" ] || { echo "missing $b: build all models once"; exit 1; }; done
  bakeao "${base[@]}"; done_=("${base[@]}"); fi; done
for t in "${models[@]}"; do if has "$t" "${extra[@]}"; then bakeao "$t"; done_+=("$t"); fi; done
pids=(); for t in "${done_[@]}"; do node scripts/optimization/optimize.mjs "build/raw/$t.glb" "public/models/$t.glb" & pids+=($!); done; for p in "${pids[@]}"; do wait "$p"; done
