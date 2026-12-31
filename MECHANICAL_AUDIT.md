# Mechanical audit

What was wrong with the way parts, bolts and tools move in Repair3D, why, and what was done. Vehicle: Audi A4 Avant B6 (8E5), 2004, 1.9 TDI 96 kW.

> **Geometrically valid is not verified.** The tests in this document say that a movement is possible in the 3D model without cutting through other parts. They do not say that a workshop does it this way. Only steps marked `VERIFIED` name the workshop manual as their source.

The measured results and the result of every job are at the end of this document. Contacts that are still open are listed in `tests/mechanical/known-defects.json` and `known-ways.json`; the largest groups are described under "Still open".

## What was reported

> During headlight removal, some screws travel through the side skirt or other unrelated body parts.

**Cause.** Every removed part was moved in one straight line through the car from its seat to the bench. The bench for headlight work stands in front of the car, but parts whose place lay on the other side or further back crossed the car body on their way. The direction of the hole played no role after the first centimetres. The data for the headlight bolts also contradicted the manual: bolts 2 and 4 were taken out, although the manual only loosens them.

**Correction.** Bolts now turn out along their own measured axis, slide out by the length of their shank and then follow a way that was searched around all other parts. `tests/mechanical/regression.test.ts` plays every headlight job and checks at many moments per step that no bolt touches the side skirt, a wing, the bumper, the bonnet, a door skin, the wheel liner or a wheel.

## Root causes

| # | Cause | What it looked like | Severity | Correction |
| --- | --- | --- | --- | --- |
| R1 | One straight line from the seat to the bench for every part | Screws through the side skirt, parts through the bonnet and the wings | Critical | Ways are searched per part and stored (`routes.json`) |
| R2 | Parts turned about the node origin instead of their middle | Parts swung through the car while they were tilted | High | Turning point is the middle of the part; hinges use their pin |
| R3 | Bolts turned during the whole first stage and moved 5 to 14 mm per turn | Bolts corkscrewed through the air | High | Turning ends with the thread; 1.5 mm per turn (illustrative) |
| R4 | Bolts were pulled out further than they are long, then took a detour | Bolt heads hit the part above | High | Pull-out is the measured shank plus 2 mm |
| R5 | Direction of the tool typed by hand, not taken from the bolt | Ratchets beside or at an angle to the bolt | High | Tool frame comes from the measured head |
| R6 | One fixed depth for all sockets | Sockets sank 5 to 12 mm into the part below the head | Medium | Socket sits on the measured base of the head |
| R7 | Models of other sizes used for some tools | A 19 mm wrench was drawn for a 10 mm bolt | Medium | New models and a check of the size |
| R8 | Spanners turned full circles; tools stayed on the bolt after the thread was free | Handles swept through the car | Medium | Handles swing; the tool is put away; free handle position is searched; extension bars where a ratchet does not fit |
| R9 | No check of the order of work | A headlight could leave while a plug still held it | High | Dependency graph and `checkSequence` |
| R10 | Mirrored parts used the data of the other side in some places | Range control motor turned the wrong way on one side | High | Side is part of the data; both sides are tested |
| R11 | Places on the bench overlapped, and parts lay in the table top | Parts inside each other on the bench | Medium | Resting pose is measured and separated |
| R12 | Hoses and cables were stiff | Leads stretched or crossed the housing | Medium | They bend (`draw`, `flex`) and have limits for touching |
| R13 | Parts were modelled into each other | Some parts could not have come out at all | High | Models corrected, see below |
| R14 | Rules for allowed contacts were looked up by a shortened name that removed the side of the rear wheels | The rules for rear wheel carrier, hub and wheel never applied, so harmless joints were reported as faults | Medium | Name lookup corrected, own test |
| R15 | The inspection lamp was put into the part it should light | Lamp stood inside the steering rack | Medium | It now shines from 9 cm away |
| R16 | The height of a tilted part was taken from the box around its box, and bent leads were measured in the wrong coordinates | All three headlight types floated 17 to 19 cm above the bench | High | Height is measured on the built shape of every part; own test, which also bends the leads first |
| R17 | A lead inside an assembly followed the new assembly as soon as that was fitted | While a new headlight was fitted, leads of the old one stretched more than half a metre across to it | Medium | A lead stays with its own assembly; own test |
| R18 | Labels were placed before the parts moved | In a picture of a running animation a label pointed at the place of the previous frame | Low | Labels are placed after the parts |
| R19 | Switches of the headlight demonstrations changed something outside the picture | "Compare on the wall" seemed to do nothing | Medium | The view turns to the wall; own browser test |
| R20 | The way search skipped bolts that are first started by hand | New bolts flew to their hole in a straight line through the car | High | They are planned like all others; own test |
| R21 | The way search looked only every few centimetres and jumped over thin parts | Bolts and nuts crossed hoses and pipes on a way that counted as clear | High | Steps of 4 mm near the part, 10 mm further on |
| R22 | A general rule replaced the way of every bolt, also of those that need a detour | Wheel bolt cut the wheel, trim screws cut the switch pack | Medium | Exceptions are set after the rule |
| R23 | A sideways shift was ignored when a point of the way also moved along the axis of the part | Corrected lamp ways had no effect | Medium | Both are added; own test |
| R24 | A part that hangs on an old part jumped to the new one | The old damper rod flew to the new damper | High | It stays with its old part; own test |
| R25 | The check of the movements used a shortcut that kept the position of driven parts and compared only the end of a step | False findings at the brake pads; parts that swing out and back were not seen | Medium | The shortcut is compared at the start, in the middle and at the end, otherwise the step is worked out in full |
| R26 | Ends of loosened hoses stood still or moved as a stiff pipe | Fuel, charge air, oil, brake and vacuum hoses cut their neighbours | High | They bend at the loose end only, the clamp travels with them (`flex.ts`) |
| R27 | A cable was drawn out along its line at rest, although its holder had moved | Handbrake cable went through links, tank and console | High | It follows the line it has at the moment; its end swings round the link (`draw.ts`) |
| R28 | Ratchets and spanners stood where the angle happened to fit, without looking at their whole swing | Handles through axle, liner and engine | High | Angle, bar, reach and stroke are searched for every tool on every bolt (`fits.json`) |
| R29 | One path search went through the inside of the hollow cylinder head | Intake gasket left through the engine | High | Way given by hand; the first movement of a gasket is away from its face |
| R30 | A partial search for tool directions deleted the directions of all other jobs | Lamps and rags cut parts that they had cleared before | Medium | The script changes only what it searched |
| R31 | Spray cans were pressed against the part, and the bleed bottle knew two directions only | Cans and bottle cut arms and pipes | Low | Cans work from 15 cm away, the bottle hangs where there is room |
| R32 | The tool search looked at three points of the way of a tool, and the handle swung while the tool was still being put on | A spanner jumped over the thin wheel liner in the search and cut it in the animation | Medium | 24 points on the way; the handle swings only when the tool is seated |
| R33 | A job that does not use the lift left it where the job before had put it | After a job under the car, the headlight steps showed an empty corner of the bench | High | What the last job moved goes back to rest; own browser test |
| R34 | The left spring strut stood in front of the bolt at the steering rack | The step showed a tool behind other parts | Low | The strut turns transparent in these steps |
| R35 | The check and the planners played the jobs one after the other without setting lift and steering back | The planner took the car for raised and led seven parts from the engine bay down under the car; one result changed with the order of the jobs | High | Everything goes back to rest when the job changes; parts of a standing car leave upwards or to the side; two own tests |
| R36 | One tool named a spanner that does not exist | The tool search ended early without a clear message | Low | Removed; own test |


## Corrections in the models

| Place | Fault | Correction |
| --- | --- | --- |
| Front door | The lock stood in the plane of the window glass, so the glass passed through it on every movement | Lock moved 4 cm inwards and made slimmer |
| Front door | The inner shell crossed the glass along the whole window ledge | Shell ends before the glass, which leaves the slot of a real door |
| Bi-xenon headlight | The side light bulb touched the wall of its chamber on the way out | Holder raised, chamber deepened |
| Bi-xenon headlight | The lamp chambers were closed at the back, so no bulb could be taken out; the rear opening was too narrow for the inner bulbs | Chambers open to the back, opening widened, connector moved |
| Plenum chamber | The battery (17 cm high) stood behind an opening of 9 cm; the pollen filter behind a fixed wall | The wall is lower there and closed by the cover and the filter housing |
| Power steering pump | Drawn through its own bracket | The bracket ends at the ears of the pump |
| Alternator lead | Ran through the oil filter housing | Rerouted around it |
| Engine mount, right | Arm stood under the turbocharger, which has to be lowered off its studs | Arm lowered |
| Front brake pipe | Ran across both guide pins | Runs between the guide pins and the carrier bolts |
| Rear brake hose | Hung in front of the lower caliper bolt | Rerouted |
| Rear brake line | Crossed the way of the spring compressor | Rerouted |
| Cargo trim | Crossed the upper damper mounts and covered the bolt of the tail light | Bulge over the mounts, opening behind the bolt |
| Wheel | Recess for the bolts was 17 mm wide, so no socket fitted | Wider recess |
| Bonnet, wings, bumper | Bonnet frame overlapped the wings; the wing was in the way of the open door; the bumper edge stood 4 mm too high for the headlight | Shapes corrected |
| Dashboard, door | Ends of the dashboard reached into the door trim; hinge pins stood beside the hinge | Corrected |
| Steering wheel | The fixed column cover belonged to the wheel. It turned with it and cut through the dashboard | Cover is a part of its own and stands still |
| Steering at full lock | The front wheels cut into the floor, the plenum wall, the wheel arch liner, the rear lower arm and the brake line; the steering pipes ran through the rack | Arm curved around the tyre, liner open inside, walls moved back, pipes led over the rack, track rod end moved 2 cm inwards. The travel of the rack was recalculated for the published 38° |
| Steering shaft | Went through the bulkhead and the control box without an opening | Opening and more room above the joint |
| Drive shaft | The outer joint stood still while the wheel carrier turned around it | The joint housing belongs to the hub, as on the car |
| Front door, pillar | The opening door cut through the pillar over a length of 11 m, because pillar and jamb stood in the space of the door edge | Pillar, jamb, sill and striker rebuilt |
| Mirror | The housing reached through the window glass | Moved outwards |
| Window regulator | Rails, pulley brackets and carriers were longer than the space in the door; the drum housing overlapped the inner sheet | Shortened and moved; travel is now 388 mm |
| Headlight housing | Its roof covered the upper bolts, so no socket could reach them | Wells above bolts 1 and 5 |
| Undertray | Overlapped the front lower arms | Narrower there |
| Fuel filler pipe | Ran through the rear tyre | Led in front of it |
| Anti-roll bar, rear | Its clamps floated beside the subframe | Clamps sit on the subframe |
| Upper brake light | The opening in the tailgate was only painted on, so the lamp was pulled through sheet metal | Real opening |
| Number plate lights | Same fault; the lamps also stood behind the frame of the number plate | Real openings in the handle trim, plate 1 cm lower |
| Plenum cover | Closed above the brake fluid reservoir, so nobody could look at the level or fill it | Round opening, as in the workshop manual |
| Gearbox | Reached below the undertray | Flat underside with clearance |
| Steering rack | The pressure port lay inside a mounting lug, and both pipes started in front of the head of their own bolt | Ports moved up the valve housing, pipes leave their eyes sideways, eyes sit between their two washers |
| Turbocharger | One stud of the inlet flange stood above the turbine housing, so its nut could only leave through the housing | Flange turned by 90 degrees |
| Turbocharger | The studs for the exhaust pipe belonged to the engine, so the turbocharger could not be lifted off | They sit in the turbine housing |
| Turbocharger, oil return | The end of the pipe was stuck 2 cm inside the engine block, the gasket lay under the flange instead of on top of it, and the turbocharger had no face for the two bolts | Pipe end moved out, gasket between both faces, mounting face added |
| Front exhaust pipe | It could not yield, so nothing could come off its studs | It is pushed back 28 mm, first the gasket leaves, then the turbocharger |
| Exhaust gas recirculation | One bolt of the pipe sat 12 mm above the exhaust manifold, so no key fitted | Flange turned, pipe led away from the bolt |
| Engine mount, right | Arm and bolt left 4 mm too little room for the turbocharger | Lowered by 6 mm |
| Intake manifold | Boost valve, vacuum line, oil pipe and wiring lay in the way of bolts and gasket | Rerouted |
| Oil filter | Glow plug and engine wiring ran through the edge of its housing | Moved towards the engine |
| Charge air pipe | Wiring and heater hoses ran through it; the pipe was too near to the bulkhead | Pipe moved, hoses and wiring led round it |
| Rear brake caliper | The hose was screwed into the lug of the lower caliper bolt; the hose ran through the damper | Port at the back of the caliper, new bracket on the body, brake pipes extended |
| Rear track rod | Its eyes did not sit on their bushes, and its nuts were part of the rod | Eyes centred, stud shorter |
| Handbrake cables | Two brackets and the sleeve cut the trapezium link and the tank | Lowered below the link, raised above the tank |
| Tailgate, load area | Struts, lining, upper damper mounts and load floor cut each other | Rebuilt |
| Front door | The regulator drum was fixed to the frame and cut the inner sheet when the frame was lifted | The drum hangs on its cables and swings out while the frame is lifted; lock moved 4 mm inwards |
| Headlight, range control motor | Its lid stood in the rim of the main beam cover | Set 10 mm lower |

## Still open

62 contacts are left: 60 between a tool and a part, 2 between parts. The exact list is `tests/mechanical/known-defects.json`.

| Place | What happens | Why it is still open |
| --- | --- | --- |
| Turbocharger: oil return bolts, oil supply pipe, exhaust nut 3, nut 1 | Key, spanner, lamp or oil can touch neighbouring pipes over 2 to 11 cm | All handle positions, offset spanners and inserts were tried. The real clearances are unknown |
| Belt tensioner; pulley bolt of the power steering pump | The spanner touches the radiator and its fan | The workshop moves the front end forwards for this. The app only draws it transparent, so the check still counts it |
| Power steering, pressure bolts at pump and rack | The spanner touches the alternator and the rack | Positions are estimated |
| Bleed screws of the brakes | The bottle or its lead touches an arm, the tyre or the liner while it is brought in | Small, 4 to 10 cm of cut length |
| Rear caliper bolt 1, rear carrier bolt 2, front guide pin 2 | The tool grazes the liner, the subframe or the brake pipe for a moment | 3 to 5 cm of cut length |
| Intake manifold bolts 2, 3 and 5; fuel filter clamp; air filter screw 2; upper rear damper bolt | The tool touches a line, the pipe or the trim beside it | Positions are estimated |
| Pollen filter housing, fluid reservoir, wheel hub, fog lamp grille | Rag, lamp or tool brushes the edge beside it | Harmless, 2 to 6 cm of cut length |
| Window regulator, exchange | The rear glass carrier grazes a raised bolt seat of the inner door sheet | Less than 1 mm deep. The door measures are estimates |
| Rear spring | It brushes its upper seat during the first centimetre | Found only by the stricter test of single ways |

## Tests

| Test | Command | Last result |
| --- | --- | --- |
| Unit tests | `npm test` | 686 of 686 passed |
| Movement of every job, ways to the bench, state at every step, data, regression | `npm run test:mechanical` | 797 of 797 passed. The 62 contacts above and 3 ways count as open defects, not as solved |
| Browser tests | `npm run test:e2e` | 59 of 59 passed |
| Pictures of 32 movements at 0, 10, 25, 50, 75, 90 and 100 % | `npm run test:visual` | made and looked at; they showed the faults R33 and R34, which no automatic test had found |

Every fault that was found and is general has a test of its own in `tests/mechanical/regression.test.ts`. The headlight screws are checked there for all headlight jobs, on both sides and for all three types.

## Uncertain

- **Order of work, tools and torques** are confirmed only where a step carries the status `VERIFIED` with its source.
- **Bolt axes** come from the 3D model. Exact positions, thread pitch and length were not found for this car; 1.5 mm per turn is illustrative.
- **Ways between car and bench** were searched by the computer. They show that there is room in the model, not how a mechanic moves the part.
- **High-voltage parts** of xenon and bi-xenon headlights are shown for learning only. No confirmed way to isolate or discharge them was found, so none is shown.
- **Contact limits** (`src/engine/mechanics/contacts.ts`) are judged by eye for each pair of parts, for example a seal or a clip. They are not measured on a car.

<!-- results -->
## Measured results

| | First check | Last check |
| --- | --- | --- |
| Jobs checked / registered | 83 / 83 | 123 / 123 |
| Steps | 1,261 | 1,839 |
| Positions compared | 268,773 | 399,590 |
| Findings | 9,779 | 292 (62 errors, 230 light touches) |
| Jobs without an error | not counted | 97 |

Errors in the last check: part through part 2, moving assembly (doors, steering, tailgate) 0, tool through part 60, bolt sideways in its thread 0. Parts moved: 1055, of which 277 bolts, screws, nuts and clips.

The first check covered fewer jobs, because the headlight types and some jobs were added later. The same contact counts once per job and step, so one place can appear in many jobs.

### Result per job

"Free" means: no part, assembly or tool cuts into another in the model. It does not mean that the procedure was confirmed on a car.

| Job | Steps | Positions | Part | Assembly | Tool | Sideways | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| air-filter | 11 | 2,209 | – | – | 2 | – | open contacts |
| ballast-bixenon-l | 15 | 2,725 | – | – | – | – | free |
| ballast-bixenon-r | 15 | 3,802 | – | – | – | – | free |
| ballast-xenon-l | 17 | 3,317 | – | – | – | – | free |
| ballast-xenon-r | 17 | 4,272 | – | – | – | – | free |
| belt-inspection | 5 | 95 | – | – | – | – | free |
| belt-replacement | 12 | 2,646 | – | – | 3 | – | open contacts |
| brake-bleeding | 12 | 1,471 | – | – | 6 | – | open contacts |
| brake-hose-inspection | 7 | 339 | – | – | – | – | free |
| bulbs-bixenon-l | 20 | 3,018 | – | – | – | – | free |
| bulbs-bixenon-r | 20 | 4,079 | – | – | – | – | free |
| bulbs-fog | 9 | 2,722 | – | – | 1 | – | open contacts |
| bulbs-front-l | 21 | 2,798 | – | – | – | – | free |
| bulbs-front-r | 21 | 3,894 | – | – | – | – | free |
| bulbs-plate | 4 | 895 | – | – | – | – | free |
| bulbs-rear | 15 | 3,079 | – | – | – | – | free |
| bulbs-side | 7 | 759 | – | – | – | – | free |
| bulbs-upper | 5 | 1,727 | – | – | – | – | free |
| bulbs-xenon-l | 21 | 2,863 | – | – | – | – | free |
| bulbs-xenon-r | 21 | 3,981 | – | – | – | – | free |
| cabin-filter | 9 | 1,541 | – | – | 2 | – | open contacts |
| caliper-front | 24 | 5,635 | – | – | 1 | – | open contacts |
| caliper-front-fr | 24 | 5,654 | – | – | 2 | – | open contacts |
| caliper-inspection | 10 | 2,318 | – | – | – | – | free |
| caliper-inspection-fr | 10 | 2,320 | – | – | – | – | free |
| caliper-inspection-rl | 10 | 2,123 | – | – | – | – | free |
| caliper-inspection-rr | 10 | 2,129 | – | – | – | – | free |
| caliper-rear | 26 | 5,109 | – | – | 1 | – | open contacts |
| caliper-rear-rr | 26 | 5,130 | – | – | – | – | free |
| carpet-moisture | 4 | 345 | – | – | – | – | free |
| carrier-front | 20 | 6,293 | – | – | – | – | free |
| carrier-front-fr | 20 | 6,281 | – | – | – | – | free |
| carrier-rear | 17 | 4,425 | – | – | 1 | – | open contacts |
| carrier-rear-rr | 17 | 4,483 | – | – | 1 | – | open contacts |
| charge-air-inspection | 12 | 4,534 | – | – | – | – | free |
| coupling-rod | 12 | 3,606 | – | – | – | – | free |
| coupling-rod-r | 12 | 3,680 | – | – | – | – | free |
| discs-front | 23 | 7,298 | – | – | – | – | free |
| discs-front-fr | 23 | 7,286 | – | – | – | – | free |
| discs-rear | 23 | 5,587 | – | – | 1 | – | open contacts |
| discs-rear-rr | 23 | 5,655 | – | – | 1 | – | open contacts |
| egr-check | 10 | 2,688 | – | – | – | – | free |
| exchange-regulator | 14 | 6,686 | 1 | – | – | – | open contacts |
| fuel-filter | 12 | 2,438 | – | – | 2 | – | open contacts |
| fuel-water | 6 | 477 | – | – | – | – | free |
| general-inspection | 11 | 350 | – | – | – | – | free |
| guide-pins | 20 | 5,543 | – | – | – | – | free |
| guide-pins-fr | 20 | 5,549 | – | – | – | – | free |
| guide-pins-rl | 17 | 4,355 | – | – | 1 | – | open contacts |
| guide-pins-rr | 17 | 4,372 | – | – | – | – | free |
| handbrake-adjust | 9 | 304 | – | – | – | – | free |
| handbrake-cables | 14 | 1,567 | – | – | – | – | free |
| handbrake-cables-r | 14 | 1,564 | – | – | – | – | free |
| handbrake-inspection | 8 | 256 | – | – | – | – | free |
| handbrake-lever-inspection | 8 | 429 | – | – | – | – | free |
| handbrake-test | 6 | 140 | – | – | – | – | free |
| headlight-aim-l | 4 | 114 | – | – | – | – | free |
| headlight-aim-r | 4 | 205 | – | – | – | – | free |
| headlight-bixenon-l | 13 | 1,451 | – | – | – | – | free |
| headlight-bixenon-r | 13 | 2,529 | – | – | – | – | free |
| headlight-check-bixenon-l | 20 | 2,709 | – | – | – | – | free |
| headlight-check-bixenon-r | 20 | 3,753 | – | – | – | – | free |
| headlight-check-halogen-l | 20 | 2,041 | – | – | – | – | free |
| headlight-check-halogen-r | 20 | 3,119 | – | – | – | – | free |
| headlight-check-xenon-l | 20 | 2,082 | – | – | – | – | free |
| headlight-check-xenon-r | 20 | 3,160 | – | – | – | – | free |
| headlight-halogen-l | 13 | 1,430 | – | – | – | – | free |
| headlight-halogen-r | 13 | 2,508 | – | – | – | – | free |
| headlight-parts-bixenon-l | 19 | 2,283 | – | – | – | – | free |
| headlight-parts-bixenon-r | 19 | 3,308 | – | – | – | – | free |
| headlight-parts-xenon-l | 19 | 1,851 | – | – | – | – | free |
| headlight-parts-xenon-r | 19 | 3,020 | – | – | – | – | free |
| headlight-replace-bixenon-l | 13 | 1,480 | – | – | – | – | free |
| headlight-replace-bixenon-r | 13 | 2,558 | – | – | – | – | free |
| headlight-replace-halogen-l | 13 | 1,550 | – | – | – | – | free |
| headlight-replace-halogen-r | 13 | 2,628 | – | – | – | – | free |
| headlight-replace-xenon-l | 13 | 1,480 | – | – | – | – | free |
| headlight-replace-xenon-r | 13 | 2,558 | – | – | – | – | free |
| headlight-xenon-l | 13 | 1,451 | – | – | – | – | free |
| headlight-xenon-r | 13 | 2,529 | – | – | – | – | free |
| inspect-mechanism | 22 | 4,099 | – | – | – | – | free |
| intake-manifold | 16 | 9,688 | – | – | 3 | – | open contacts |
| oil-change | 24 | 7,226 | – | – | – | – | free |
| oil-level-check | 7 | 1,417 | – | – | – | – | free |
| pads-front | 20 | 4,992 | – | – | – | – | free |
| pads-front-fr | 20 | 4,991 | – | – | – | – | free |
| pads-rear | 20 | 3,665 | – | – | 1 | – | open contacts |
| pads-rear-rr | 20 | 3,686 | – | – | – | – | free |
| plenum-debris | 5 | 904 | – | – | – | – | free |
| plenum-drains | 9 | 2,539 | – | – | – | – | free |
| plenum-filter-seal | 7 | 1,067 | – | – | – | – | free |
| plenum-inspection | 7 | 577 | – | – | – | – | free |
| ps-bleeding | 11 | 1,099 | – | – | – | – | free |
| ps-final-checks | 6 | 526 | – | – | – | – | free |
| ps-fluid-check | 4 | 538 | – | – | – | – | free |
| ps-fluid-renewal | 8 | 1,316 | – | – | – | – | free |
| ps-hose | 10 | 2,796 | – | – | 3 | – | open contacts |
| ps-hose-inspection | 5 | 160 | – | – | – | – | free |
| ps-hose-suction | 10 | 2,202 | – | – | – | – | free |
| ps-pump | 24 | 5,352 | – | – | 6 | – | open contacts |
| ps-rack | 8 | 356 | – | – | – | – | free |
| ps-rack-inspection | 7 | 101 | – | – | – | – | free |
| ps-reservoir-inspection | 5 | 508 | – | – | 1 | – | open contacts |
| rear-damper | 25 | 6,341 | – | – | 1 | – | open contacts |
| rear-damper-r | 25 | 6,349 | – | – | 1 | – | open contacts |
| rear-spring | 16 | 4,690 | – | – | – | – | free |
| rear-spring-r | 16 | 4,750 | – | – | – | – | free |
| regulator-cables | 8 | 449 | – | – | – | – | free |
| remove-trim | 17 | 3,224 | – | – | – | – | free |
| replace-motor | 22 | 5,177 | – | – | – | – | free |
| replace-regulator | 40 | 13,207 | 1 | – | – | – | open contacts |
| replace-speaker | 20 | 4,727 | – | – | – | – | free |
| service-front | 37 | 14,634 | – | – | – | – | free |
| service-rear | 34 | 11,131 | – | – | 2 | – | open contacts |
| sunroof-drains | 11 | 587 | – | – | – | – | free |
| track-rod | 22 | 5,426 | – | – | – | – | free |
| track-rod-r | 22 | 5,448 | – | – | – | – | free |
| turbo-replace | 35 | 14,054 | – | – | 16 | – | open contacts |
| water-ingress | 10 | 707 | – | – | – | – | free |
| wheel-fl | 7 | 2,157 | – | – | – | – | free |
| wheel-fr | 7 | 2,159 | – | – | 1 | – | open contacts |
| wheel-rl | 7 | 1,962 | – | – | – | – | free |
| wheel-rr | 7 | 1,968 | – | – | – | – | free |
<!-- /results -->
