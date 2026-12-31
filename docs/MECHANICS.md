# How parts move in Repair3D

This is the guide for anyone who adds or changes a part, a bolt, a tool or a job. All rules below are checked by tests; a new job is picked up by them without registering it anywhere.

## Coordinates

| Space | Axes | Used for |
| --- | --- | --- |
| **Car space** | metres; **−X front, +Y up, +Z left side of the car** (driver's side) | routes, bench places, cameras, everything in reports |
| **Part space** | origin of the node, as exported from Blender | geometry, `tip` (where the tool sits) |
| **Parent space** | frame of the assembly a part hangs on (`body`, `door_fl`, a wheel corner …) | `offset`, `rotation` and `axis` of a removal |
| Blender | x rearward, y **right**, z up | authoring only; `(x, y, z)` in Blender is `(x, z, −y)` in the car |

* A **point** goes through the whole matrix (`applyMatrix4`). A **direction** goes through the rotation only (`transformDirection`, or `applyQuaternion`). Never add an offset in parent space to a point in car space.
* Mirrored parts have their own data: `z` changes its sign, and rotations about X and Y change theirs. No node has a negative scale.
* `rig.restWorld(node)` is the fitted pose, `node.object.matrixWorld` the present one.

## Parts that come off

Entries live in `src/vehicles/audi/a4-b6/components/{removal,serviceRemoval,lampRemoval}.ts`. A removal runs from 0 (fitted) to 1 (on the bench):

1. **Off the seat**: `via` way-points in parent space. `axial` moves along the part's own axis, `offset` and `rotation` are free, and one point may use `axial` and `offset` together (they are added). Turning happens about the middle of the part, or about its origin with `pivot: 'origin'` for hinges.
2. **To the bench**: along the points of `routes.json` in car space, to the place in `tray`.

`movement` names the kind of movement (`src/engine/mechanics/movement.ts`). Leave it out when `movementOf` recognises it. There is no general "removal direction": a part without a way of its own is an error.

| Kind | Rule |
| --- | --- |
| `THREADED_REMOVAL` | turns about its own axis, moves only along it until the thread is free |
| `CAPTIVE_FASTENER` | the same, but stays with its part |
| `LINEAR_EXTRACTION`, `PRESS_FIT` | one straight line off the seat |
| `GUIDED_SLIDE` | follows its guides |
| `HINGE_ROTATION` | turns about the hinge pin |
| `CLIP_RELEASE` | clip first, then the part |
| `CONNECTOR_RELEASE` | along the pins, stays on its lead |
| `MULTI_STAGE_EXTRACTION` | shifts and tilts between its neighbours |
| `FLEXIBLE_EXTRACTION` | bends and follows its own line (`draw`, `free`, `follows`) |
| `SUPPORTED_REMOVAL` | held from below or by a crane |

## Bolts, nuts, clips and plugs

`defineFastener(rig, id)` in `src/engine/mechanics/fasteners.ts` returns the complete register entry. Head, thread, axis and length are **measured on the model**, so they cannot disagree with what is drawn. To add a bolt:

1. In Blender, export the node with `axis` (out of the hole) and `tip` (where the tool sits).
2. Give it `turns`, a first way-point with `axial`, and a place on the bench.
3. Use it in a job with a tool.

The rig does the rest: the bolt turns `turns` times while it moves `turns × PITCH`, then slides out without turning, at least the length of its shank plus 2 mm. `PITCH` (1.5 mm) is **illustrative**, because no source gives the threads. Anticlockwise loosens; negative `turns` loosen clockwise, which only the levelling motor of the left headlight does (workshop manual).

`removal.ts` first gives every bolt and screw a straight pull. A bolt that has to do something else before it turns away (window frame bolts, trim screws under the switch pack, one bolt of the rear right caliper) gets its way **after** that rule in the same file. A plug that has to go sideways before it can be pulled uses `sideFirst`.

## Hoses, cables and pipes

| Case | Data | What happens |
| --- | --- | --- |
| End is unhooked, the rest stays | `free: [x, y, z]` in the removal, entry in `FLEXIBLE` (`modules.ts`) | The line bends (`flex.ts`). `flip` says that the loose end is the first point, `give` says how much of the length bends (0 to 1) |
| Clamp or clip on a hose | `follows` | It travels with the hose end |
| Cable is drawn out | `draw` | The cable follows its own line and then `exit`. `hook` is how far the end is unhooked first, `lift` moves it there, `swing` leads it around a neighbour |
| A part swings out by itself for a moment | `kinematics/drives.ts` | Example: the drum of the window regulator while the frame is lifted |

A drawn cable follows the line that it has at that moment, not its line at rest. A steel pipe is only allowed to give where the real one has a flexible piece or rubber, for example the front exhaust pipe, which is pushed back 28 mm off its studs.

## Ways to the bench

```
npm run plan:routes     # searches ways for all parts
npm run plan:seats      # searches how a part comes off its seat where a straight pull touches something
npm run plan:handles    # searches a free position of the handle for every bolt
npm run plan:approach   # searches a free direction for lamps, pliers, spray cans and bottles
npm run plan:fits       # searches bar, position, stroke and reach for every tool on every bolt
npm run plan:graph      # measures which parts each bolt, clip and plug touches
```

`PLAN_ONLY='^headlight_l$'` limits the search. `PLAN_BARS='regex'` also tries extension bars and plain spanners for these bolts and leaves all other bolts as they are. Results are stored in `components/{routes,seats,handles,extensions,fits,approach,attached}.json`. A way in `seats.json` replaces the `via` in the code: delete the entry when you change the code by hand. The search moves in steps of 4 mm near the seat, so it sees thin parts. It can go wrong with hollow parts: always look at the first movement of a gasket. Run them again after changing a model, a bench place or the state of the car in a job. The planner works with every situation in which a part is taken off or fitted, including which bonnet, door or wheel is open at that moment.

A part without a way is a sign that the job is wrong: something else has to come off first, the direction is wrong, or the model is. Look for that before touching the data. Never hide the other part.

## Contact pairs

`src/engine/mechanics/contacts.ts` lists the pairs that may touch while they move: joints, guides, seals, friction, seats and soft hoses. Each rule has a limit in metres and a reason. Nothing is exempt as a whole. Parts that are mounted into each other may keep the contact they have in the assembled car, and no more.

The measure for a collision is the length of the line along which two surfaces cross. The moving part is shrunk by 1.2 mm first. Less than about 3 mm deep counts as brushing and is a warning, not an error.

Collision proxies are the drawn meshes, shortened to at most 0.4 mm deviation for the test run (`tests/mechanical/world.ts`). There are no hand-made proxies that could drift away from the model.

## Tools

`toolPose` places the tool on `tip`, in line with the axis. Ratchets and spanners swing, only screwdrivers turn round. The position of the handle comes from `handles.json`. Where no position is free, `extensions.json` puts an extension bar between socket and handle, and the bar joins the tool list of the step by itself. Once the thread is free the tool is put away and the bolt is taken out by hand.

`fits.json` holds the complete setup of a tool on one bolt: bar, handle position, stroke and how far it is held away before it is put on. It goes before `handles.json` and `extensions.json`.

In `extensions.json` a length means an extension bar and `-1` a plain spanner of the same size. Pliers, lamps, spray cans and bottles take their direction from `approach.json`; an inspection lamp stays 9 cm away from the part. Tools that are made to touch a part, such as a feeler gauge, are listed in `WORKS_ON` with the parts they may touch.

## What has to happen first

`src/engine/mechanics/graph.ts` builds the dependency graph from `attached.json`. `checkSequence(job)` reports every part that leaves while a bolt, clip or plug still holds it. Fasteners that only lie next to a part are listed in `TOUCHES_ONLY` with a reason.

## Checking

```
npm run test:mechanical   # data, play-through of every job, movement of every part and tool
npm run test:repairs      # rules for jobs, data and reassembly
npm run test:collisions   # movement only; MECH_ONLY='headlight' limits the jobs
npm run test:visual       # contact sheets at 0, 10, 25, 50, 75, 90 and 100 %
npm run audit:vehicle     # all of it, then reports/mechanical/report.json
```

### Open defects

A finding that is not solved yet is written to `tests/mechanical/known-defects.json` with `npm run audit:accept`, after somebody has looked at it. Listed pairs are reported as **open defects**, never as passed. The test fails when a pair is new or has become clearly worse. Remove a line when the fault is fixed. `npm run audit:table` writes the measured results and the table of all jobs into `MECHANICAL_AUDIT.md`. Both commands read the directory named in `MECH_OUT`.

### How a step is compared

Most parts stand still in a step, so the check works out only the moving ones. It compares this shortcut with the full calculation at 12, 35 and 60 % of every movement. When they differ, because a mechanism is driven by the removal, the step is calculated in full.

### Sharing the check between computers

`MECH_PART=1-10/12` runs groups 1 to 10 of 12, and a second computer takes `11-12/12`. Copy the files in `reports/mechanical/jobs` together, then run `node scripts/mechanical-report.mjs`. It lists every job that was not tested.

To look at a problem, open `/mechanical-debug` (or `#mechanical-debug` on GitHub Pages): choose the job, step and part, move the time slider, and read which parts touch. The JSON export contains everything needed to reproduce the situation. `Check this step` runs the same check as the test.

## Geometrically valid is not verified

A movement that passes these tests is **possible in the model**. Whether the workshop does it this way is a separate statement: `VERIFIED` steps name the workshop manual, everything else is `REFERENCE_BASED`, `ILLUSTRATIVE` or `UNKNOWN`.

## Two traps

- **Leftovers between jobs.** `pose()` sets lift, steering and all other channels to rest when the job changes. In the app `startProcedure` does the same for what the last job moved. Without it a result depends on the job played before.
- **Free is not sensible.** The planners only know what is in the way. Parts of a car that stands on its wheels may not leave downwards (`loosen` in `planner.ts`), but look at every new way before keeping it.
