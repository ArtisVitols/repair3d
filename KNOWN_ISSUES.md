# Known issues and missing parts

As of 30 December 2026. This is the single list of what is unconfirmed, wrong, simplified or missing. Sources are in [RESEARCH.md](RESEARCH.md), measured speed in [PROGRESS.md](PROGRESS.md).

## 1. Check on the real car before relying on the app

### Lights

- [ ] **Headlight chambers.** Dipped beam in the middle and main beam inside was read from photographs. No text source confirms it.
- [ ] **Rear light.** No source shows which bulb sits in which holder. Fit each new bulb where the old one of the same type was.
- [ ] **Front fog light bulb.** H11 comes from a bulb list. The manual names no type, so read the marking on the old bulb.
- [ ] **Side turn signal bulb.** WY5W comes from a bulb list. The manual covers removing the lamp; the bulb change itself is illustrative.
- [ ] **Bulb bases.** For the side light, front turn signal and number plate the manual gives only voltage and power. Match the old bulb.
- [ ] **Bolt drives.** The fog light drive is not stated anywhere. T30 (headlight) and 8 mm (rear light) come from general A4 guides.
- [ ] **Bolt positions and lamp interiors** in the model are illustrative.
- [ ] **Headlight bolts.** Thread, length and exact positions were not found. The order of work, 6 Nm, and that bolts 2 and 4 are only loosened come from the manual.
- [ ] **Bi-xenon.** That the H7 main beam is kept, and the start in June 2003, come from a forum. The manual contradicts itself about the ballast bolts (1 or 1.5 Nm).
- [ ] **Xenon bulb.** D1S from about September 2001, D2S before. Read the label.

### Door and window regulator

- [ ] **Bolt 8 of the window frame.** The manual gives 10 Nm in one place and 32 Nm in another. The app shows the conflict and no value.
- [ ] **Bolt 10.** 10 Nm appears only in the procedure text, not in the bolt list.
- [ ] **Drive sizes.** Motor bolts are T30 in the manual but T25 in the 2007-car guide. Frame bolts are T45 or T40 depending on the source. Rail bolts (T25) are from the 2007 car. The glass bolts are hexagon socket, size not stated.
- [ ] **Speaker screws.** The guide names T35 for removal and T25 for refitting.
- [ ] **Door trim.** Screw count, drive, torque and clip positions of a 2004 car are unknown. The steps come from a guide filmed on a 2007 car.
- [ ] **Regulator cable.** Length, routing, winding direction and tension are unknown. The cable repair shows the principle only.
- [ ] **Part number.** 8E0 837 461 B/C is a candidate, to be confirmed by VIN.
- [ ] **Side airbag wiring** and door sensors depend on the equipment of the car.

### Engine and filters

- [ ] **Oil quantity and approval** (about 3.5 to 3.7 l, VW 505 01 or 506 01) come from a translated handbook. The viscosity is not stated. Never choose oil by viscosity alone.
- [ ] **Tool sizes** of drain plug and filter cap are not in the manual.
- [ ] **Intervals** (oil, air, pollen, diesel filter, brake fluid, timing belt) are from secondary sources. The service booklet of the car decides.
- [ ] **Air filter part number**, fuel filter clamp torque, and draining water from the fuel filter: no source found.

### Brakes

- [ ] **Rear spring and shock absorber.** The version is on the vehicle data sticker. The app does not know which one your car has.
- [ ] **Turbocharger jobs.** The manual gives no socket sizes, no oil quantity for the first filling, no test vacuum for the recirculation valve and no way of cleaning the manifold. The app says so at the steps.
- [ ] **Brake type.** Read the PR code on the data sticker first. The jobs show FN 3 at the front (288 or 312 mm) and C38 at the rear. The C 54 and FNR-G 60 calipers are not shown.
- [ ] **Order of work for discs and calipers.** The manual has no page of its own for them. The order was put together from exploded views and neighbouring pages.
- [ ] **Bleeding order.** The page is written for cars with ESP. None was found for cars without it. Highest pressure, fluid quantity and the torque of the rear bleed screws are missing.
- [ ] **Rear brake hose.** The manual gives 38 Nm and, for larger calipers, 45 Nm.
- [ ] **Wear limit of the front pads** and all socket sizes are not stated.
- [ ] **Handbrake cables.** Exhaust, covers and console have to come off; the simulator only makes them transparent. A quattro differs. Number of clicks: not found.

### Steering

- [ ] **Hydraulic fluid.** The manual only says "parts catalogue". G 002 000 is from a secondary source.
- [ ] **Belt.** One belt from June 2003, two before. Belt number and interval were not found.
- [ ] **Pump access.** Bumper and lock carrier turn transparent instead of being taken off. Hidden pump bolts are not modelled one by one.
- [ ] **Changing the fluid** has no page in the manual, so that job is illustrative.

### Water

- [ ] **Plenum drains.** Their number and place (two: below the battery and below the brake servo) come from an owners' forum. A German thread speaks of three.
- [ ] **Rear sunroof outlets.** The sources disagree about the exact place. Hose routes in the model are illustrative.

### Car

- [ ] **Engine code** (AVF or AWX), gearbox and equipment. Set them under *Settings*.

## 2. Accuracy of the 3D model

- **No dimension may be taken from the model.** It was built from a low-resolution drawing and four photographs, not from a scan or CAD.
- **Photographs show the car only from the front right and rear right.** The left side is a mirror image. The roof, the underbody and the exact front, rear and side views were not compared with photographs.
- **The photographed cars have other engines and equipment.** Wheel design and trim are therefore typical, not those of a particular 1.9 TDI.
- **Moving parts of the door** (carriers, drum, motor, lock, handle mechanism) show typical construction. They were not measured on Audi parts.
- **Engine bay, underbody, brakes, steering and sunroof** were built from exploded views and text, not from photographs of this car's own parts. Turbocharger, calipers and rear axle follow the manual's drawings closely, but their sizes and positions are illustrative.
- **Outer bolt of the rear track rod.** That it also passes through the wheel carrier is read from a drawing, not stated in the text.
- **Turbocharger side.** The angle at which the housings are turned and the position of the solenoid valves are estimates.
- **Simplified:** seats and dashboard.
- **Threads.** Bolts move 1.5 mm per turn. The real pitches were not found.
- **Movements.** Open contacts between parts and tools are listed in [MECHANICAL_AUDIT.md](MECHANICAL_AUDIT.md). A free movement in the model is not proof of the real procedure.
- **Rear spring.** The spring and its compressor now come out without cutting anything in the check of the whole job. The spring still brushes its upper seat for the first centimetre. The space there is estimated.
- **Hard to reach bolts.** For about 15 bolts and pipe nuts no fully free tool position was found, for example the pressure bolt of the power steering pump (alternator), the belt tensioner (radiator) and the lower pipes of the turbocharger. They are listed in [MECHANICAL_AUDIT.md](MECHANICAL_AUDIT.md) under "Still open". The steps show which bolt and which tool, not how the hand gets there.
- **Hoses and cables** bend between their two ends. They do not feel their way past other parts, and their real length and course were not measured.
- **Exchange of the window regulator.** The rear glass carrier grazes a raised bolt seat of the inner door sheet, less than 1 mm deep, while the frame is lifted out.
- **Door lock linkage.** The rods between outer handle and lock are not drawn, because their course is unknown.
- **Demonstrations** (oil flow, brake pressure, water levels) are teaching models. Their numbers are not measurements.
- **Inner parts close to the outer skin.** `check_skin.py` still lists 19 places with less than 1 mm of clearance, some of them breaking through. The most frequent are `body_structure` under the roof (up to 4 mm), and parts next to the door gaps. No fault was visible in the screenshots, but not every place was looked at individually.

## 3. Missing content

- **Other doors.** Only the front left door has a mechanism and repair steps. The front right and rear doors have none.
- **Interior lights** (roof, glove box, load compartment, door) and dashboard lighting are not covered.
- **Headlight adjustment.** The app explains the principle. The setting values are in a separate Audi booklet (803) that was not available.
- **Steering rack replacement** is an overview, not a step-by-step repair.
- **Automatic gearboxes** and their filter are not modelled. The settings name the multitronic filter.
- **Rear differential and propeller shaft** of a quattro are not modelled.
- **Timing belt, clutch and cooling system** have no jobs.
- **Suspension.** Only the rear axle of front-wheel drive cars has jobs: shock absorber, spring, track rod, coupling rod. Wheel bearing, trapezium and transverse link, and the whole front axle have none. The four-wheel drive axle is not modelled.
- **Other vehicles.** The registry is prepared, but only this car exists.

## 4. Technical limits

- **Speed.** The target of 60 frames per second is not met on the test computer (Intel HD 4400): 46 for the whole car, 28 to 42 in the service jobs measured, 24 in the sunroof job and 22 in the turbocharger job, where many transparent surfaces overlap. Only small demonstrations reach 60. Not measured on a dedicated graphics card. Table in [DEVELOPMENT_PROGRESS.md](DEVELOPMENT_PROGRESS.md). Not measured again after the headlight types and the finer models were added.
- **Download size.** The page loaded 14.4 MB before it was ready when last measured; the five models needed at the start are 1.2 MB larger since then. Lift, underbody, brakes and sunroof (17 MB as files) load only when a job needs them.
- **Detail levels** use simpler versions of distant parts. Brake discs are always drawn in full.
- **Cross-section** shows cut parts as hollow shells; cut faces are not filled.
- **Wiring.** Leads in the headlights, the longer hoses and the cables bend. Short plugs with a piece of lead are rigid.
- **Browsers.** Tested in Chromium on Linux only. Firefox and Safari are untested. Phone and tablet were tested as emulated screen sizes, not on real devices.
- **Console warning.** `THREE.Clock` is reported as deprecated. It comes from the library `@react-three/fiber`, not from the project's own code, and has no visible effect.

## 5. Suggested order of work

1. Check section 1 on the real car and against official Audi information, then raise the status of the steps concerned.
2. Measure the real door (rail distance, bolt positions, glass travel) and correct the door model.
3. Improve speed in views with many transparent surfaces.
4. Test on real phones and in Firefox and Safari.
5. Clear the remaining `check_skin.py` findings.
6. Add detail to the engine bay, interior and lamps, and fill cut faces in the cross-section.
