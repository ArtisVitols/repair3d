# Development progress: maintenance, brakes, steering and drainage expansion

Working file for resuming the expansion. Vehicle: Audi A4 Avant B6, 8E5, 2004, 1.9 TDI 96 kW, LHD. It never changes.

## Architecture of the expansion

Everything stays a pure function of state. New building blocks:

| Block | File | Idea |
| --- | --- | --- |
| Modules | `src/engine/modules.ts`, `vehicle.ts` | Extra GLB files loaded on demand (`workshop`, `chassis`, `brakes`, `sunroof`). A procedure or simulation names the modules it needs. While a module is active, its nodes replace the simple parts listed in the node extra `supersedes`. |
| Floor | `pose.floor` in `rig.ts` | The car stays at the origin; the floor, benches and lift posts go down when the car is lifted. All cameras and coordinates therefore stay in car space. Presets with `ground: true` keep their height above the floor. |
| Drives | `kinematics/drives.ts` | Table of node → rotation, translation or scale computed from the motion channels (steering, brake, handbrake, sunroof, fluid levels). |
| Links | node extra `link` | A rod or spring that always spans two points on two other nodes (tie rods, arms, struts). |
| Flex | node extra `flex` | A hose or cable whose ends follow two nodes; vertices are blended along the path. |
| Conditions | node name `id@worn`, `conditions` | NEW, NORMAL, WORN, DAMAGED, FAILED as alternative mesh or material. |
| Fluids | `systems/fluids.ts`, `FluidLayer.tsx` | Particles along paths exported with the models, falling streams, levels, rain. |
| Simulations | `systems/*.ts`, `SimulationPanel.tsx` | Interactive "how it works" and fault scenarios. |
| Validator | `engine/validation.ts` | Finds missing parts, open circuits and unfinished checks. |
| Diagnose, Maintenance | `diagnose/`, `maintenance/` | Symptom list and local service book (IndexedDB). |

## Phase status

All twelve phases are implemented. What is unconfirmed or simplified is listed in [KNOWN_ISSUES.md](KNOWN_ISSUES.md); that file is the single list of open points.

| Phase | State | Where |
| --- | --- | --- |
| 1 Architecture and research | Done | `docs/research/*.md`, `specifications/service*.ts`, this file |
| 2 Lift, underbody, wheels | Done | `workshop.glb`, `chassis.glb`, `service/common.ts`, `wheel-*` |
| 3 Engine bay, oil change, filters | Done | `engine.glb`, `service/engine.ts`, `systems/engine.ts` |
| 4 Front brakes | Done | `brakes.glb`, `service/brakes.ts` |
| 5 Rear brakes | Done | `service/brakes.ts` |
| 6 Calipers, hydraulics, parking brake | Done | `service/brakes.ts`, `service/handbrake.ts`, `systems/brakes.ts` |
| 7 Power steering | Done. Rack replacement is an overview, as asked | `service/steering.ts`, `systems/steering.ts` |
| 8 Sunroof and drains | Done | `sunroof.glb`, `service/water.ts`, `systems/water.ts` |
| 9 Plenum chamber and water ingress | Done | `service/water.ts`, `systems/water.ts` |
| 10 Conditions, Diagnose, service book | Done | `diagnose/symptoms.ts`, `maintenance/items.ts`, `stores/logbook.ts` |
| 11 Visual pass | Done for every kind of step on the left side; the right side uses mirrored data | |
| 12 Tests, performance, documentation | See "Last test run" | `tests/` |

## Quality cycles

Second assignment: audit every system, rebuild the weakest assemblies, at least three cycles over different systems. Ranking of the audit, worst first: turbocharger side of the engine (6 plain bodies, no internals), brake calipers (slabs with two fingers), rear axle and underbody (wrong subframe, damper on the wrong part), then radiator, fan and ABS unit. Steering, handbrake, belt drive, door and sunroof were good enough to leave alone.

### Cycle 1: turbocharger, intake, exhaust gas recirculation. Done

| | Before | After |
| --- | --- | --- |
| Separate parts on the air and exhaust side | 6 | 78 |
| Triangles there | 34,000 | 211,000 |
| Jobs | none | replace turbocharger, clean intake manifold, check recirculation valve, inspect charge air hoses |
| Demonstration | none | "How the turbocharger and exhaust gas recirculation work", 7 fault states, 10 scenarios |

- Geometry in `scripts/blender/engine_air.py`: housings with volutes, shaft with both wheels, 11 adjustable vanes with unison ring, vacuum unit with rod and lever, oil pipes, flanges with studs, manifold with four ports, recirculation valve with plunger, intake flap, solenoid valves and their hoses. Below the cylinder head cover there are camshaft, rockers and unit injectors.
- Motion in `kinematics/turbo.ts`: rod, lever, ring and vanes are one linkage. Two mistakes were found and corrected: the volutes implied opposite directions of rotation, and the lever turned about the wrong axis.
- Order of work and torques from the workshop manual pages `wm_turbo`, `wm_turboview`, `wm_manifold`, `wm_manifoldview`, `wm_egrcheck`, `wm_egrhoses`.
- Two new symptoms in Diagnose: black smoke, howling under load.
- Fixed on the way: service tools were missing in jobs that need no lift; `asset.sh` hid a failed Blender run, so an old file was used without notice; the distance slider of the exploded view disappeared once a ninth button was added (found by the browser test).

### Cycle 2: brake calipers and carriers. Done

| | Before | After |
| --- | --- | --- |
| Triangles, front caliper / carrier | 4,256 / 4,488 | 29,154 / 13,183 |
| Triangles, rear caliper / carrier | 4,458 / 4,216 | 25,160 / 14,487 |

- New tool `scripts/blender/lib/cast.py`: castings are described as distance fields, joined with real fillets, meshed and thinned. Use it for every cast part. A casting takes 5 to 15 seconds; four run at the same time.
- Shapes follow the exploded views A46-10118 (FN 3) and A46-10048 (C 38): front inspection window, triangular recesses, tall outer plate; rear bridge with two slots, sleeves of the guide pins with rounded ends.
- Corrected: neither carrier has a tie bar on the outer side; the ears of the pads slide in notches with steel rails; one-piece retaining spring at the front; spring clips on the rear pads; machined bore with the groove of the square seal, visible in the cut demonstration.
- The camera of the pad steps moved from the far bench to the wheel.

### Cycle 3: rear axle and underbody. Done

| | Before | After |
| --- | --- | --- |
| Separate parts of the rear axle, both sides | 20 | 46 and 4 fault states, plus compressor and jack |
| Triangles, trapezium link / wheel carrier / subframe | 13,732 / 2,756 / 17,492 | 38,144 / 29,974 / 65,990 |
| Jobs | none | shock absorber, spring, track rod, coupling rod, each for both sides |
| Demonstration | none | "How the rear axle works", 7 scenarios, 2 fault states |

- Geometry in `scripts/blender/rear_axle.py`, research in `docs/research/suspension.md`. The old subframe, the foot of the damper and the track rod were wrong and were replaced, not refined.
- The exhaust ran through the left link and the handbrake cable through damper and carrier. Both have new routes; a check for overlapping triangles now finds only parts that touch by design.
- Spring compressor and transmission jack are real parts with their own motion: channels `spring_rl/rr` and `axle_rl/rr`. `equipment` in a job lists tools that wait on the bench; the completion check reports one that was left in the car.
- `rig.ts`: a part that follows another one now starts from where a hanging axle holds it. Before, it would have been 5 cm off on the bench.
- `cast.py`: long edges are split, because baked shadows smeared across flat faces.
- Heat shields follow the pipe, have a rolled edge and washers, and no longer run through the fuel tank.
- Four new symptoms in Diagnose: knocking, bouncing, sitting low, loose rear.

### Cycle 4: detail levels. Done

The new castings doubled the geometry, so drawing had to become cheaper.

- `engine/assembly/detail.ts` and `detailWorker.ts`: after loading, a background worker computes shorter triangle lists (permitted deviation 0.9 and 2.6 mm) for every part above 700 triangles. They share the vertices of the full part.
- A shorter list is used only while a frame is drawn, and only where its deviation is below one pixel. Picking, outlines and animation see the full part.
- Shading decides, not outline: with position alone, brake discs showed a star pattern and the bonnet warped reflections. Normals (weight 1.5) and baked shadows (weight 1) are part of the measure. Brake discs are left out because their grain follows the texture coordinates.
- Same view with and without: 0.10 to 0.20 % of the pixels differ visibly. `tests/e2e/detail.spec.ts` checks this limit.

### Cycle 5: mechanics and headlights. Done, open defects are listed

Every movement of every job is now checked against the model. Causes, corrections and results per job are in [MECHANICAL_AUDIT.md](MECHANICAL_AUDIT.md); how the check and the planners work is in [docs/MECHANICS.md](docs/MECHANICS.md).

- `src/engine/mechanics/`: axes, contact rules, tool fit, route search, dependency graph, audit of a whole job.
- `components/routes.json`, `seats.json`, `handles.json`, `extensions.json`, `approach.json`: results of the planners. They are data, not code. Read a new way before keeping it: the planner finds ways that are free but not sensible.
- Headlight type (halogen, xenon, bi-xenon) is a setting of the car and changes the parts, the job list and the demonstrations.
- `/mechanical-debug` shows axes, collisions and ways. It is for development only and is not linked in the app.
- `tests/mechanical/known-defects.json` and `known-ways.json` hold the contacts that are still open. A new contact, or a worse one, fails the test. An entry is a debt, not a permission.

## Last test run

31 December 2026, after cycle 5: type check and production build without errors, 686 of 686 unit tests, 797 of 797 mechanical tests, 59 of 59 browser tests (Chromium). "Passed" includes 62 contacts and 3 ways that are listed as open defects in [MECHANICAL_AUDIT.md](MECHANICAL_AUDIT.md). All 32 picture sheets were looked at. The speed was not measured again after this cycle.

Next, if work goes on: tool access at the turbocharger's lower pipes, then a real service position for the front end (belt tensioner, pump pulley).

Before cycle 5: type check and production build without errors, 558 of 558 unit tests, 50 of 50 browser tests (Chromium). The browser tests go through every step of every service job listed in the library and every fault of every demonstration.

Correction: the browser tests used a fixed list of jobs. The eight jobs of cycles 1 and 3 were missing in it, so they were covered by unit tests and screenshots only. They are in the list now, and a test fails if a listed job is left out.

One earlier full run lost a browser tab in the shock absorber job ("Target crashed", no error from the app). It did not come back in 8 repeats of that job group and one more full run. The page uses about 715 MB with all models loaded, so memory was not the cause. The cause is unknown.

## Speed

Measured on 30 December 2026: production build, Chromium, 1440 × 860, Intel HD 4400, while turning the view with the mouse. Resolution is reduced automatically while something moves. "Before" is the state at the start of the quality cycles.

| View | FPS before | FPS now | 95 % of frames within | Triangles drawn, before | now |
| --- | --- | --- | --- | --- | --- |
| Whole car | 37 | 46 | 33 ms | 592,000 | 261,000 |
| Oil change, draining | 32 | 41 | 33 ms | 1,173,000 | 696,000 |
| Oil change, filling | 26 | 28 | 50 ms | 772,000 | 625,000 |
| Front pads, measuring | 39 | 42 | 33 ms | 758,000 | 698,000 |
| Sunroof drain, transparent car | 19 | 24 | 50 ms | 1,274,000 | 741,000 |
| Turbocharger, filling with oil | – | 22 | 67 ms | – | 706,000 |
| Demonstration: brakes | 60 | 60 | 17 ms | 178,000 | 121,000 |
| Demonstration: power steering | 45 | 57 | 33 ms | 190,000 | 118,000 |
| Demonstration: turbocharger | – | 47 | 33 ms | – | 179,000 |

The page was ready after 3.7 s from the local server (14.4 MB; before 3.5 s and 8.4 MB). Opening jobs from every area brought the total to 21.1 MB (before 14.2 MB).

## Outstanding

1. Speed of the views with a transparent body (sunroof, turbocharger). They are limited by overlapping transparent surfaces, not by triangles.
2. The download grew by 6 MB. The engine file could be split so that the turbocharger side loads only when needed.
3. Clearance between tyre, track rod and wheel arch at full steering lock was not measured.
4. Of the right-hand jobs only one picture each of the rear axle jobs was looked at. They use mirrored data and pass the same automatic tests.
5. The points in [KNOWN_ISSUES.md](KNOWN_ISSUES.md) that need the real car or official Audi information.

## How a service job is written

1. `service/common.ts` holds shared steps: lift, bonnet, undertray, cameras, notices.
2. `service/brakes.ts` builds every brake job for each wheel from one description: `at('fl')` returns the part ids, views and names of that wheel. A change there reaches all variants.
3. `service({...})` fills in defaults. `variantOf` hides a job from the list and shows it as a side switch. `pairedWith` reminds of the other wheel of the axle.
4. `replaces` lists parts that are exchanged (a copy `<id>__new` is made). `fitted` lists small parts that are already mounted on a replacement.
5. `critical: true` marks steps the completion check insists on.
6. A torque is only given to `torque(...)` when it is marked "verified". A unit test enforces this.

## Traps found so far

- Baked files in `build/raw` cannot be imported into Blender. Check overlaps on the file that `asset.sh` writes before baking.
- A new service job must also be added to `JOBS` in `tests/e2e/service.spec.ts`. A test reminds of it.
- Changing the pixel ratio clears the canvas. It must happen right before drawing (`quality.begin`), never after it.
- Floor and bench are placed before the car computes the new floor height. `VehicleScene` therefore draws one more frame whenever the floor moved.
- Cameras are in car space. For a view of the bench while the car is raised use `ground(...)`.
- Look at every step picture after a change: a view can be blocked by carpet, liners or the fender although all tests pass.

## Resuming

`npm run test`, `npx vite build`, then `PORT=4174 npx playwright test --workers=3`. Pictures appear in `test-results/screens/`. `window.__repair3d` offers `actions`, `procedures` and `simulations` in the console, for example `__repair3d.actions.startProcedure('oil-change', 7)`.
