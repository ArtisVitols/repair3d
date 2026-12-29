#!/usr/bin/env bash
# Full asset pipeline: Blender geometry -> raw GLB -> welded, quantised, meshopt-compressed GLB in public/models.
set -euo pipefail
cd "$(dirname "$0")/../.."
targets=("$@"); [ ${#targets[@]} -eq 0 ] && targets=(exterior interior engine door tools)
pids=(); for t in "${targets[@]}"; do scripts/asset-generation/asset.sh "$t" 3 & pids+=($!); done; for p in "${pids[@]}"; do wait "$p"; done
mkdir -p public/models
for t in "${targets[@]}"; do [ -s "build/raw/$t.glb" ] || { echo "missing $t"; exit 1; }; node scripts/optimization/optimize.mjs "build/raw/$t.glb" "public/models/$t.glb"; done
