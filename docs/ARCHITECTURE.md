# Architecture

**State is computed, never accumulated.** `evaluate(procedure, step, time)` in `engine/animation/timeline.ts` replays all earlier actions at their end state and the current step up to `time`, and returns a complete `AssemblyState`. Jumping, scrubbing and going back therefore always give the same assembly. `VehicleRig.apply(pose)` then sets every node from its stored rest transform, so a full repair returns to bit-identical matrices (unit-tested).

**Motion channels** (`engine/animation/channels.ts`) drive doors, bonnet, window, seats and explosion. Each is one number with a trapezoidal speed profile computed from the current position and velocity, which makes repeated and interrupted clicks safe.

**Glass kinematics.** The pane is part of a cylinder. Lowering is a screw motion: rotation about the cylinder axis plus a slide along it. Glass, both carriers and the clamp bolts use that one transform; drum and pulley angles follow from travel ÷ radius. Axis, radius and slope are exported with the mesh as node extras.

**Models.** The body is one implicit surface fitted to a dimensioned drawing; panels are cut out along the shutlines. Blender serves as geometry kernel and is run headless. Nodes carry the component id as name, and `attach` in the extras tells the loader which hinge a separately loaded part belongs to. Frame of the exported files: metres, −X front, +Y up, +Z left side of the car.

**Rendering.** Frames are drawn on demand; an idle view costs nothing. While something moves, the pixel ratio follows the measured frame time, and the resting view is redrawn at full resolution. Hidden mechanisms (closed bonnet, trimmed door, closed load floor) are skipped. Materials are shared by name; translucent, X-ray and technical variants are cached. Selection outlines use a mask pass that only runs when something is outlined.

**Adding a vehicle.** Create a folder below `src/vehicles` with the same exports as `audi/a4-b6/index.ts`. The engine and the interface currently import that index directly (`grep -rn "vehicles/audi" src` lists 15 files outside the data folder). A second vehicle therefore also needs a small registry that these files read instead of the fixed import. The mechanism code in `engine/assembly/kinematics.ts` is specific to a dual-rail cable regulator.
