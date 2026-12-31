# Repair3D

Interactive 3D repair guide for one car: **Audi A4 Avant B6, platform 8E5, 2004, 1.9 TDI 96 kW**. Everything runs locally in the browser. No account, API key or backend is needed.

Detailed assemblies: headlights in three builds (halogen, xenon, bi-xenon), front left door with window regulator, all four brakes, handbrake, power steering, engine bay with filters and belt drive, sunroof and water drains. Every part can be selected, exploded, isolated and animated. The car can be raised on a two-post lift.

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
| `npm run test:mechanical` | Plays every job and checks parts, bolts and tools for collisions. Writes `reports/mechanical/report.json` |
| `npm run test:visual` | Contact sheets of the most difficult movements, for looking at |
| `npm run audit:vehicle` | Repair rules and the full mechanical check |
| `npm run assets` | Rebuild models, baked shading and surface textures. Needs Blender 5 and Python with NumPy and Pillow. The finished models are included, so this is optional. |

## Using it

- **Look around:** drag to orbit, wheel or pinch to zoom, right-drag or two fingers to pan. Click a part to select it, double-click to zoom to it.
- **Operate the car:** *Vehicle* menu (doors, bonnet, tailgate, window, seats, luggage cover, load floor, spare wheel).
- **Window regulator:** *Show mechanism* in the right panel.
- **Repairs:** pick a job in the left panel or search by part, symptom or part number. Steps can be played, scrubbed, repeated and jumped to in any order. *Check my work* lists everything that is still open.
- **Demonstrations** ("How brakes work", "How power steering works", …): move pedal, steering wheel or handbrake, choose a fault, open the parts.
- **Headlight type:** halogen, xenon or bi-xenon, chosen in the lights group or in the settings. Both sides change together, the job list follows, and the choice is kept.
- **Diagnose:** from a symptom to possible causes. It never states a diagnosis.
- **Service book:** entries and intervals, stored only in this browser, with export and import.
- **Settings → vehicle:** engine code, drive, gearbox, brake PR codes, sunroof. Brake values follow the PR code.
- **Return to recommended view:** appears when you move the camera during a step.
- **Checking the mechanics:** open `/#mechanical-debug`. It shows axes, paths, tools and collisions of every step. See [docs/MECHANICS.md](docs/MECHANICS.md).
- **Direct link to a step:** `http://localhost:5173/#replace-regulator/17`

Keyboard: `1`–`7` views (front 3/4, front, left, rear, right, top, driver), arrow keys orbit (in a repair: previous / next step), `+` `-` zoom, `Space` play or pause, `R` reset (outside a repair), `Esc` clear selection or leave the repair.

## Procedures

### Maintenance, brakes, steering and water

54 jobs in 11 categories; side variants are chosen inside the job. All of them are for learning. **Brake, steering and suspension jobs are not meant as instructions for a real car.**

| Category | Jobs |
| --- | --- |
| Engine and lubrication | Oil and filter change, oil level, turbocharger, intake manifold, recirculation valve, charge air hoses |
| Filters and maintenance | Air, pollen and diesel filter, draining water, general inspection |
| Wheels and tyres | Remove and fit a wheel |
| Suspension | Rear shock absorber, spring, track rod, coupling rod |
| Front brakes | Pads, discs and pads, complete service, caliper, carrier, guide pins |
| Rear brakes | Pads, discs and pads, complete service, caliper, carrier |
| Brake hydraulics | Caliper and hose inspection, bleeding |
| Parking brake | Inspection, adjustment, caliper lever, cables, test |
| Steering | Fluid, reservoir, belt, pump, hoses, bleeding, rack inspection, rack overview, final checks |
| Sunroof | Drain inspection and cleaning |
| Water drainage | Plenum chamber, drains, filter housing seal, water ingress, wet carpets |

17 demonstrations: headlight operation (three types side by side), reflector wear, oil circulation, dipstick, turbocharger, three filters, filter comparison, brakes, measuring discs and pads, handbrake, rear axle, power steering, belt drive, sunroof drains, plenum chamber.

### Front left door

| Procedure | Steps | Basis |
| --- | --- | --- |
| Replace front left window regulator | 40 | Workshop manual for frame, glass, regulator and motor; a 2007-car guide for the trim |
| Remove front left door trim | 17 | 2007-car guide |
| Replace front left door speaker | 20 | 2007-car guide |
| Replace front left window motor | 22 | Workshop manual for the motor |
| Inspect window regulator mechanism | 22 | Partly illustrative |
| Replace regulator assembly (door already open) | 14 | Workshop manual |
| Repair window regulator cables | 8 | **Demonstration only.** No verified rewinding instructions were found |

### Headlights

Every job exists for the left and the right side and for each headlight type that it fits. High-voltage work on xenon headlights is shown for understanding only.

| Procedure | Types | Steps | Basis |
| --- | --- | --- | --- |
| Remove and refit the headlight | all | 13 | Workshop manual |
| Replace the complete headlight | all | 13 | Workshop manual |
| Change the bulbs | all | 20 to 21 | Workshop manual |
| Inspect the headlight (connector, vents, levelling, projector, reflector) | all | 20 | Workshop manual and secondary sources |
| Inspect and replace the ballast | xenon, bi-xenon | 15 to 17 | **Teaching model.** Workshop manual |
| Identify the parts | xenon, bi-xenon | 19 | Workshop manual |
| Headlight aim, overview | all | 4 | Principle only. The setting values are not available |

### Other light bulbs

| Procedure | Steps | Basis |
| --- | --- | --- |
| Change front fog light bulbs | 9 | Workshop manual; bulb type from a bulb list |
| Change side turn signal bulbs | 7 | Workshop manual for the lamp; the bulb change itself is illustrative |
| Change rear light bulbs (brake/tail, turn, reversing, rear fog) | 15 | Workshop manual, Avant |
| Change number plate bulbs | 4 | Workshop manual |
| Replace the upper brake light | 5 | Workshop manual, Avant. LED unit without single bulbs |

## Known issues

Some values and positions are not confirmed for this car. Before working on a vehicle, go through the checklist in [KNOWN_ISSUES.md](KNOWN_ISSUES.md). It also lists what is simplified or missing. How the movements were checked, and what is still wrong with them, is in [MECHANICAL_AUDIT.md](MECHANICAL_AUDIT.md).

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

To add a repair, add steps to `repairs/segments.ts` (door), `repairs/lights.ts` (lamps) or `repairs/service/` (everything else) and list them in `repairs/index.ts`. The unit tests check that all part, tool and source ids exist, that "verified" steps cite the manual, and that a complete repair ends with everything refitted. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md), [RESEARCH.md](RESEARCH.md) and [PROGRESS.md](PROGRESS.md).

Audi, A4 and the four rings are trademarks of Audi AG. This project is not affiliated with or endorsed by Audi.
