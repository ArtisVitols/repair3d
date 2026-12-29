# Repair3D

Interactive 3D repair guide for one car: **Audi A4 Avant B6, platform 8E5, 2004, 1.9 TDI 96 kW**. Everything runs locally in the browser. No account, API key or backend is needed.

The front left door is the detailed assembly: window frame, glass, cable regulator, motor, lock, trim and every fastener are separate parts that can be selected, exploded, isolated and animated.

> **Prototype.** This is not Audi service information. Every step and value carries a status (verified, reference-based, illustrative, not verified). Read [Check on the real car](#check-on-the-real-car) before using any of it on a vehicle.

**Live demo:** https://artisvitols.github.io/repair3d/

## Start

Requires Node 22.12 or later and a browser with WebGL 2.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | Purpose |
| --- | --- |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run test` | Unit tests |
| `npx playwright install chromium`, then `npm run build && npm run test:e2e` | Browser tests; screenshots go to `test-results/screens/` |
| `npm run assets` | Rebuild models, baked shading and surface textures. Needs Blender 5 and Python with NumPy and Pillow. The finished models are included, so this is optional. |

## Using it

- **Look around:** drag to orbit, wheel or pinch to zoom, right-drag or two fingers to pan. Click a part to select it, double-click to zoom to it.
- **Operate the car:** *Vehicle* menu (doors, bonnet, tailgate, window, seats, luggage cover, load floor, spare wheel).
- **Window regulator:** *Show mechanism* in the right panel.
- **Repairs:** pick a procedure in the left panel. Steps can be played, scrubbed, repeated and jumped to in any order.
- **Direct link to a step:** `http://localhost:5173/#replace-regulator/17`

Keyboard: `1`–`7` views (front 3/4, front, left, rear, right, top, driver), arrow keys orbit (in a repair: previous / next step), `+` `-` zoom, `Space` play or pause, `R` reset (outside a repair), `Esc` clear selection or leave the repair.

## Procedures

| Procedure | Steps | Basis |
| --- | --- | --- |
| Replace front left window regulator | 40 | Workshop manual for frame, glass, regulator and motor; a 2007-car guide for the trim |
| Remove front left door trim | 17 | 2007-car guide |
| Replace front left door speaker | 20 | 2007-car guide |
| Replace front left window motor | 22 | Workshop manual for the motor |
| Inspect window regulator mechanism | 22 | Partly illustrative |
| Replace regulator assembly (door already open) | 14 | Workshop manual |
| Repair window regulator cables | 8 | **Demonstration only.** No verified rewinding instructions were found |

## Check on the real car

1. **Bolt 8 of the window frame.** The manual gives 10 Nm in one place and 32 Nm in another. The app shows the conflict and no value.
2. **Bolt 10:** 10 Nm appears only in the procedure text, not in the bolt list.
3. **Drive sizes.** Motor bolts are T30 in the manual but T25 in the 2007-car guide. Frame bolts are T45 or T40 depending on the source. The glass bolts are hexagon socket, size not stated.
4. **Door trim:** screw count, drive and clip positions of a 2004 car. The factory page for the trim was not accessible.
5. **Part number** for this VIN. 8E0 837 461 B/C is a candidate, not a confirmed match.
6. **Side airbag wiring** and any door sensors fitted to this car.
7. **Cable routing, winding direction and tension.** What the app shows is the principle.
8. **Engine code** (AVF or AWX) and equipment.

## Structure

```
src/engine/         rig, timeline, motion channels, camera, picking, materials
src/vehicles/audi/a4-b6/
                    components, assemblies, procedures, specifications, sources (pure data)
src/components/     interface and viewport
scripts/blender/    model generators; lib/ holds the geometry kernel and body surface
scripts/optimization/ GLB compression
tests/unit, tests/e2e
```

To add a repair, add steps to `repairs/segments.ts` and list them in `repairs/index.ts`. The unit tests check that all part, tool and source ids exist, that "verified" steps cite the manual, and that a complete repair ends with everything refitted. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [RESEARCH.md](RESEARCH.md) and [PROGRESS.md](PROGRESS.md).

Audi, A4 and the four rings are trademarks of Audi AG. This project is not affiliated with or endorsed by Audi.
