# Architecture

**State is computed, never accumulated.** `evaluate(procedure, step, time)` in `engine/animation/timeline.ts` replays all earlier actions at their end state and the current step up to `time`, and returns a complete `AssemblyState`. Jumping, scrubbing and going back therefore always give the same assembly. `VehicleRig.apply(pose)` then sets every node from its stored rest transform, so a full repair returns to bit-identical matrices (unit-tested).

**Motion channels** (`engine/animation/channels.ts`) drive doors, bonnet, window, seats and explosion. Each is one number with a trapezoidal speed profile computed from the current position and velocity, which makes repeated and interrupted clicks safe.

**Glass kinematics.** The pane is part of a cylinder. Lowering is a screw motion: rotation about the cylinder axis plus a slide along it. Glass, both carriers and the clamp bolts use that one transform; drum and pulley angles follow from travel ÷ radius. Axis, radius and slope are exported with the mesh as node extras.

**Work bays and replacements.** A procedure names a `bay` (bench layout in `assemblies/workbay.ts`) and the parts it `replaces`. The loader makes a copy `<id>__new` of each replaceable part; it is visible only while a procedure uses it and shares the geometry of the original. `ownedChannels(procedure)` lists the doors, flaps and lights that the procedure drives; the menu locks them meanwhile.

**Models.** The body is one implicit surface fitted to a dimensioned drawing and corrected with four photographs; panels are cut out along the shutlines. Blender serves as geometry kernel and is run headless. `scripts/blender/check_skin.py` lists inner parts that come closer than 3 mm to the painted skin or break through it. Nodes carry the component id as name, and `attach` in the extras tells the loader which hinge a separately loaded part belongs to. Frame of the exported files: metres, −X front, +Y up, +Z left side of the car.

**Rendering.** Frames are drawn on demand; an idle view costs nothing. While something moves, the pixel ratio follows the measured frame time, and the resting view is redrawn at full resolution. Hidden mechanisms (closed bonnet, trimmed door, closed load floor) are skipped. Materials are shared by name; translucent, X-ray and technical variants are cached. Selection outlines use a mask pass that only runs when something is outlined.

**Materials.** Three things come from Blender and one from the browser.
1. `scripts/blender/textures.py` bakes surface relief: noise surfaces as shader nodes, cloth, felt and tyres as geometry. Relief is in metres and model UVs are metric, so everything appears at its real size. Very shallow relief (clear coat, brushing) is stored amplified, because 8 bits would turn it into steps.
2. `scripts/blender/ao.py` bakes ambient occlusion with Cycles into the vertex attribute `_AO`. Removable layers are baked separately: the bare door is not dark where its trim used to be.
3. `lib/core.py` turns inside-out bodies the right way round and picks the texture projection per triangle.
4. `engine/materials/shading.ts` adds to three's physical shader: the baked occlusion, metallic paint whose colour changes with the viewing angle, and glass whose reflections stay at full strength although the pane is clear.

Colours are linear reflectances in `engine/materials/library.ts`. A new material needs one line there; a unit test fails if a model uses an unknown one.

**Service jobs and demonstrations.** Extra models (`workshop`, `chassis`, `brakes`, `sunroof`) load when a job names them and replace the simple parts. The car never moves: when it is lifted, the floor goes down. Drives, links and flexible hoses are computed from the motion channels, so a hose always follows its caliper. `validation.ts` rebuilds the car from the completed steps only and reports what is missing, open or unchecked. Details and traps are in [DEVELOPMENT_PROGRESS.md](../DEVELOPMENT_PROGRESS.md).

**Mechanics** (`engine/mechanics`). Each part leaves its seat by its own way-points and then follows a searched route to the bench. Bolts take axis, length and head from the model. The same functions that draw a tool and a part are used by the collision check, so the check sees exactly what the user sees. Rules and commands are in [MECHANICS.md](MECHANICS.md).

**Headlight types.** `stores/config.ts` keeps the choice; `headlight.ts` maps it to nodes, jobs and tools. The xenon and bi-xenon lamps live in `xenon.glb` and load only when chosen.

**Adding a vehicle.** Create a folder below `src/vehicles` with the same exports as `audi/a4-b6/index.ts`. The engine and the interface currently import that index directly (`grep -rn "vehicles/audi" src` lists 23 files outside the data folder). A second vehicle therefore also needs a small registry that these files read instead of the fixed import. The mechanism code in `engine/assembly/kinematics.ts` is specific to a dual-rail cable regulator.
