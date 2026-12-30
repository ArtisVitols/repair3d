# Steering, ribbed belt, suspension geometry, underbody: Audi A4 Avant B6 (8E5) 2004, 1.9 TDI 96 kW AVF/AWX

## How to read this file
- VERIFIED = stated on a page of the third-party copy of the Audi manual that covers this engine/car. It is a copy, not erWin itself.
- "figure read by eye" = my reading of a manual drawing. Order and direction are clear, but proportions are not dimensional data.
- REFERENCE_BASED = secondary or not fully matching source. UNKNOWN = not found.
- **Build date matters for the belt drive.** The manual splits the 1.9 TDI at "up to 05.2003" and "from 06.2003 onwards". A car built in 2004 has the second layout. A car first registered in 2004 but built before 06/2003 would have the first.
- The manual covers B6 and B7. Its running gear data splits at VIN number 400 000 / 400 001. Reading that as the B6/B7 change is my inference.
- An image URL (`/images/a4-NNN.png`) is the drawing the value was read from.

## 1. Hydraulic system layout
| item | value | status | URL | note |
|---|---|---|---|---|
| Steering type | Power-assisted, maintenance-free rack and pinion | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/technical_data/technical_data/steering/> |  |
| Pump type | Vane pump, engine driven, cannot be repaired (replace only) | REFERENCE_BASED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/removing_and_installing_power_steering_pump/general_notes/> <https://www.ebay.de/p/1814800362> | Manual page states "no provision for repair" for the pump. "Vane pump" (Fluegelpumpe) comes from a parts listing seen only as a search extract |
| Pump part numbers, 4-cyl TDI | 8D0 145 156 T and 8E0 145 155 N | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_delivery_pressure_of_power_steering_pump/vehicles_with_4-cyl.engine_6-cyl.petrol_engine_(fsi)_and_6-cyl.diesel_engine/> | The manual lists both and does not say which belongs to AVF or AWX |
| Pump maker | ZF for 8E0 145 155 N | REFERENCE_BASED | <https://www.ebay.de/p/1814800362> | Marketplace listing, search extract only. No evidence found for LuK. Maker of 8D0 145 156 T unknown |
| Pump mounting | On the bracket for ancillaries, bolted to the engine block; bolts from the front plus one from the rear | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/removing_and_installing_power_steering_pump/removing_and_installing_power_steering_pump_(vehicles_with_4-cyl._engine)/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10364.png> <https://workshop-manuals.com/audi/a4_mk2/images/a4-756.png> |  |
| Pump position | Below the alternator, above the A/C compressor, right of the crankshaft pulley when looking at the engine from the front | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10365.png> | From 06.2003. Image right = vehicle left (inferred from front view) |
| Pump drive | Poly V-belt shared with alternator and A/C compressor | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> | From 06.2003. Up to 05.2003 the pump belt drives alternator, pump and viscous fan, and the A/C has its own belt |
| Pump pulley | Separate pulley bolted to the pump hub | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_up_to_05.2003/poly_v-belt_drive_for_power_steering_pump_alternator_and_viscous_fan_exploded_view_of_components/> |  |
| Reservoir | Separate tank with screw cap and dipstick, bolted on (9 Nm), rubber mounting below | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-738.png> |  |
| Reservoir position | In the engine bay beside the wing, next to the ABS hydraulic unit | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/checking_fluid_level_of_power_steering/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-737.png> <https://workshop-manuals.com/audi/a4_mk2/images/a4-690.png> | Vehicle left side is my inference from the drawings; the page does not state a side |
| Pressure path | Pump banjo -> expansion (pressure) hose -> rack valve housing, banjo with non-return valve | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> | 4-cyl engines have their own hose version |
| Return path | Rack -> return hose -> cooling pipe -> return hose -> reservoir | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-738.png> | Hose 9 is stated as "between reservoir and cooling pipe"; the rack side is read from the drawing |
| Suction path | Reservoir -> suction hose -> pump | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> |  |
| Cooler | A looped cooling pipe with two brackets, bolted at 10 Nm; no finned cooler | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-738.png> | Its place in the car is not stated |
| Rack position | High at the bulkhead: bolted to the plenum chamber and reached through the wheel housings. Confirmed | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-685.png> <https://workshop-manuals.com/audi/a4_mk2/images/a4-697.png> | Not on the subframe. Pinion passes through a bulkhead seal into the footwell |
| Rack fixing | 3 bolts: 2 from above through the plenum chamber, 1 from below on the driver side | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-697.png> | Direction read from the drawing |
| Tie rods | Left and right are identical; inner ends screw into the rack; outer ball joint pin points up into the steering arm of the wheel bearing housing | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/track_rod_ball_joint_and_track_rod/removing_and_installing_track_rods/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/track_rod_ball_joint_and_track_rod/removing_and_installing_track_rod_ball_joint/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-692.png> | Pin direction read from drawing; the manual says to press it out downwards |
| Servotronic | Separate rack version: solenoid valve N119 on the rack, control unit J236 in relay carrier position 2 (driver footwell), connector in the front left wheel housing | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/servotronic_steering_box/servotronic_steering_box_exploded_view/> | Rack must be removed to replace N119. Do not slacken the Torx bolts |
| Servotronic valve resistance | 5 to 20 Ohm (contacts 2 and 5 at the control unit plug) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/servotronic_steering_box/checking__servotronic_solenoid_valve/> |  |
| RHD difference | Same circuit, pipes extended from left to right on the rack | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> | For information only |

## 2. Fluid, level check, bleeding
| item | value | status | URL | note |
|---|---|---|---|---|
| Fluid according to this manual | Only "see parts catalogue", no number or approval printed | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> |  |
| Fluid number | G 002 000 hydraulic oil; not ATF | REFERENCE_BASED | <https://www.audiworld.com/forums/attachments/a8-s8-d3-platform-discussion-60/60065d1475905636-power-steering-fluid-audi.ns.ai.doc.fluid_a_04.pdf> | Audi of America 2004 chart, read ONLY as a search extract because the PDF returned 403. It is a US-market chart, so it does not name this diesel. Check against VIN before showing it as fact |
| Fluid alternative | G 004 000 (M2) is named on shop pages for A4 hydraulic oil | REFERENCE_BASED | <https://www.autoteileprofi.de/audi-ersatzteile/a4-avant-8e5-b6/16603/12301/hydraulikol> | Search extract only. No Audi source found for replacement or mixing rules |
| Level, cold (about 20 C) | Close to MAX mark | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/checking_fluid_level_of_power_steering/> | Engine off, wheels straight ahead |
| Level, hot (engine oil 80 C) | 10 mm above MAX mark | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/checking_fluid_level_of_power_steering/> |  |
| Too low | Check for leaks; topping up alone is not enough | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/checking_fluid_level_of_power_steering/> |  |
| Too high / drained fluid | Draw off excess; never reuse drained fluid | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/checking_fluid_level_of_power_steering/> |  |
| Total quantity | - | UNKNOWN | - | No Audi value for the B6. Do not show a figure |

### Work order: level check
Source: <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/checking_fluid_level_of_power_steering/>

1. Do not start the engine. Set the wheels straight ahead.
2. Unscrew the cap, wipe the dipstick with a clean cloth.
3. Screw the cap fully on by hand, then unscrew it again.
4. Cold (about 20 C): level close to MAX. Hot (oil 80 C): 10 mm above MAX.
5. Too high: draw off. Too low: look for a leak.

### Work order: bleeding after a new rack or complete system
Source: <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/bleeding_steering_system_after_repairs/>

1. Check level, top up.
2. Raise the car until the front wheels are free.
3. Run the engine briefly, max. 2 seconds. Do not turn the wheel; the pump must not draw in air. Wait about 30 seconds.
4. Check level, top up. Repeat until the level stays constant.
5. Engine off: turn the steering 10 times from lock to lock.
6. Check level, top up.
7. Start the engine; turn 10 times from lock to lock.
8. Check level, top up.
9. Remaining air clears by itself after 10 to 20 km of driving.

### Work order: bleeding after pump, hose or other part (not the rack)
Source: <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/bleeding_steering_system_after_repairs/>

1. Check level, top up.
2. Run the engine max. 2 seconds without turning the wheel, wait about 30 seconds.
3. Check level, top up. Repeat until constant.
4. Run the engine 2 to 3 minutes. Do NOT turn the steering.
5. Remaining air clears after 10 to 20 km of driving.

### Work order: leak check
Source: <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/checking_steering_system_for_leaks/>

1. Start the engine.
2. Turn to full lock on each side and hold briefly, never longer than 10 seconds.
3. Look at the pinion seal on the valve housing, all pipe connections and the rack seals.
4. For the rack seals open the boot clips and push the boots back.
5. Fluid in the housing or boots: renew the rack.

Note: the pump page says level, then bleed, then leak check. The pressure test page says level, leak check, then bleed. Both orders are printed.

## 3. Pump removal and installation
| item | value | status | URL | note |
|---|---|---|---|---|
| Pressure banjo bolt at pump | 50 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> | Running gear chapter, 4-cyl engine, item 24. 22 mm spanner size on the pump page |
| Pressure banjo bolt at pump, other value | 47 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_up_to_05.2003/poly_v-belt_drive_for_power_steering_pump_alternator_and_viscous_fan_exploded_view_of_components/> | CONFLICT: engine chapter, layout up to 05.2003. For a 2004 car use 50 Nm |
| Pump pulley bolts | 23 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10364.png> | Item 5, from 06.2003. Up to 05.2003: 25 Nm (item 30) |
| Pump front bolts to bracket | 23 Nm | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10364.png> | Item 21; link between number and pump read from the drawing. Up to 05.2003: 25 Nm |
| Pump rear bolt | 23 Nm | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10364.png> | Item 15, same remark. Up to 05.2003: 25 Nm |
| Number of pump front bolts | 3 through the pulley holes | REFERENCE_BASED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/removing_and_installing_power_steering_pump/removing_and_installing_power_steering_pump_(vehicles_with_4-cyl._engine)/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-755.png> | That drawing is for the TFSI pump. Number for the TDI not stated |
| Always renew | Seals on both sides of the banjo bolt; hose clips | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/removing_and_installing_power_steering_pump/removing_and_installing_power_steering_pump_(vehicles_with_4-cyl._engine)/> |  |
| Priming a new pump | Pour fluid in at the inlet and turn by hand until it comes out at the outlet | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/removing_and_installing_power_steering_pump/removing_and_installing_power_steering_pump_(vehicles_with_4-cyl._engine)/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/removing_and_installing_power_steering_pump/general_notes/> | New pumps come empty; running dry damages them |
| Suction hose position at pump | Mark P on the hose lines up with the pump seam | REFERENCE_BASED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/installation_position_of_suction_hose/installation_position_of_suction_hose_on_power_steering_pump/> | Drawing shows the 6-cyl TDI; the page says other engines may differ |
| Pump pressure, 4-cyl TDI | 110 to 120 bar at idle | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_delivery_pressure_of_power_steering_pump/vehicles_with_4-cyl.engine_6-cyl.petrol_engine_(fsi)_and_6-cyl.diesel_engine/> | Highest value right after starting; shut-off valve closed max. 10 seconds |
| Tools | Hose clamps 3094, pin 3204, pin wrench 3212, torque wrench 1331, front end sleeves 3369 | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/removing_and_installing_power_steering_pump/removing_and_installing_power_steering_pump_(vehicles_with_4-cyl._engine)/> | Pin for the belt tensioner from 06.2003 is T10060 A, not 3204 |
| Lock carrier | Must go to service position (front bumper off first) for the TDI | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/removing_and_installing_power_steering_pump/removing_and_installing_power_steering_pump_(vehicles_with_4-cyl._engine)/> | Rule is "all except TFSI" |

### Work order: remove pump
Source: <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/removing_and_installing_power_steering_pump/removing_and_installing_power_steering_pump_(vehicles_with_4-cyl._engine)/>

1. Remove the noise insulation.
2. Remove the front bumper.
3. Move the lock carrier to service position (see topic 5).
4. Slacken the ribbed belt and take it off the pump pulley.
5. Clamp the suction and return lines with clamps 3094. Place a drip tray.
6. Disconnect the suction hose.
7. Disconnect the pressure hose (22 mm).
8. Depending on version, unbolt the pulley; hold it with pin wrench 3212.
9. Undo the pump bolts, including the one at the back.
10. Take out the pump.

The front bolts are named on the page only in the TFSI step. That the TDI pump also has them is read from the belt drive drawing.

### Work order: install pump
Source: <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/removing_and_installing_power_steering_pump/removing_and_installing_power_steering_pump_(vehicles_with_4-cyl._engine)/>

1. Fill the new pump at the inlet, turn the hub by hand until fluid comes out at the outlet.
2. Fit the pump on the bracket, tighten the front bolts, then the rear bolt.
3. Fit new seals on the banjo bolt, tighten the pressure hose.
4. Fit the suction hose in the marked position with a new clip.
5. Bolt on the pulley.
6. Fit the ribbed belt, check it sits in all grooves.
7. Refit lock carrier, bumper, noise insulation.
8. Fill with fluid. Start the engine and check belt run.
9. Check level, bleed (short version, no steering), check for leaks.

### Work order: pressure test
Source: <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_delivery_pressure_of_power_steering_pump/vehicles_with_4-cyl.engine_6-cyl.petrol_engine_(fsi)_and_6-cyl.diesel_engine/>

1. Clamp suction and return lines (3094).
2. Disconnect the pressure hose at the pump; fit adapter V.A.G 1402/3 in place of the banjo bolt.
3. Connect gauge V.A.G 1402, close its shut-off valve, remove the hose clamps.
4. Start the engine, idle only, read the highest value at once (max. 10 seconds).
5. Target 110 to 120 bar. Below that: renew the pump.
6. Engine off, remove the gauge, reconnect the hose, check level, leaks, bleed.

## 4. Steering rack
| item | value | status | URL | note |
|---|---|---|---|---|
| Rack to body bolts | 40 Nm + 90 degrees, always renew | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> | Items 2 and 6 |
| Steering column universal joint to pinion | 30 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> | Item 3. Page does not say to renew it |
| Return line banjo at rack | 47 Nm (22 mm) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/> | Item 11 |
| Return hose connection | 40 Nm; coloured marks must line up | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> | Item 14 |
| Pressure line banjo at rack (with non-return valve) | 35 Nm (19 mm) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/> | Item 20 |
| Centring hole plug | 22 Nm, renew seal | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> | Item 16 |
| Tie rod to rack | 100 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/servicing_power_steering_box/> | Item 8 |
| Tie rod lock nut | 40 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/servicing_power_steering_box/> | Item 2, sets toe |
| Outer ball joint clamp nut at steering arm | 45 Nm, self-locking, always renew | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/front_suspension_drive_shafts/servicing_front_suspension/exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-251.png> <https://workshop-manuals.com/audi/a4_mk2/images/a4-692.png> | Items 6/7, matched by drawing |
| Vertical bolt in steering arm end (sets toe-constant S) | 5 Nm, always renew | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/front_suspension_drive_shafts/servicing_front_suspension/exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/wheels_tyres._axle_align/wheel_alignment/adjusting_toe-constant_quot;s/> | Item 5. ZF gives 45 / 7 Nm for the B5 platform: do not use the 7 |
| Upper link clamp bolt at wheel bearing housing | 40 Nm, renew nut | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/front_suspension_drive_shafts/servicing_front_suspension/exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-251.png> | Items 8/9, matched by drawing |
| Strut fork to track control link | 90 Nm, renew nut, tighten in unladen position | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/front_suspension_drive_shafts/servicing_front_suspension/exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/front_suspension_drive_shafts/servicing_front_suspension/lifting_suspension_to_unladen_position/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-251.png> | Items 19/20, matched by drawing |
| Boot clips | Always renew both; boot must not be twisted | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/servicing_power_steering_box/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/track_rod_ball_joint_and_track_rod/removing_and_installing_track_rods/> |  |
| Rack grease | AOF 063 000 04 | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/servicing_power_steering_box/> | Letter O or zero is printed both ways |
| Bulkhead seal lubricant | G 052 745 A3 | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/> |  |
| Centring tool | Bolt VAS 6224 screwed into the rack housing | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> |  |
| After the work | Level, bleed (long version), leak check, wheel alignment | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/> | The rack page does NOT mention the steering angle sensor |
| Steering angle sensor G85 | Bosch 5.7 ESP: address 03, login 40168, basic setting group 001; block 005 field 1 should read 0.0 +/- 5.0 degrees straight ahead | REFERENCE_BASED | <https://wiki.ross-tech.com/wiki/index.php/Audi_A4_(8E)_Brake_Electronics_(Bosch_5.7)> | Independent wiki for the 8E. Not an Audi page. Only cars with ESP; other ABS versions may differ |
| Single-use parts list | Rack bolts, self-locking nuts, toe-constant bolt, all banjo seals, boot clips, hose clips | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/servicing_power_steering_box/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/front_suspension_drive_shafts/servicing_front_suspension/exploded_view/> |  |
| Prohibited | Welding or straightening steering parts | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/servicing_power_steering_box/> |  |

### Work order: remove rack (LHD, 4-cyl)
Source: <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/>

1. Remove plenum chamber cover; disconnect the battery, remove it if necessary.
2. Wheel centred, key out, steering lock engaged. Do not turn the wheel again (airbag coil connector).
3. Remove the driver side storage compartment.
4. Undo the universal joint bolt; secure the column halves so they cannot pull apart.
5. Clamp suction and return lines (3094). Remove the front wheels.
6. Left side only: undo strut from track control link and put the strut in front of the link; take out the clamp bolt and lift both upper links out.
7. Undo the vertical bolt and the clamp bolt at the steering arm; press the tie rod out downwards. Never use a chisel at the seal or the slot.
8. Tie the left wheel bearing housing to the strut.
9. Remove speed nut, clips, wire and the plastic cover in the wheel housing.
10. With factory auxiliary heater: remove the heat shield if fitted and free the coolant pipes.
11. Loosen upper bolt 1 about one turn; remove bolts 2 and 3. Swing the driver side of the rack forwards. Drip tray below.
12. Undo the return banjo (22 mm), then the pressure banjo (19 mm).
13. Remove bolt 1. Take the rack out through the left wheel housing, two people.

### Work order: install rack
Source: <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/>

1. Centre the rack: plug out, line up the dent in the rack with the hole, screw in VAS 6224 by hand.
2. Put lubricant on the bulkhead seal area. Offer up the rack; bolt threads and faces must be free of oil.
3. Insert new bolt 1 loosely; swing the driver side forwards.
4. New seals: tighten return banjo, then pressure banjo. The hoses must not touch each other or other parts.
5. Seat the bulkhead seal: lug on the body mark.
6. Insert bolt 2 loosely; fit and tighten bolt 3; then tighten bolts 1 and 2.
7. Release the steering lock, centre the wheel, fit the universal joint to the pinion, tighten.
8. Refit storage compartment, plastic cover and wire.
9. Press both upper links fully down (T40067), new bolt and nut.
10. Fit strut fork to the link, hand tight only.
11. Push the tie rod pin in by hand to the stop; tighten the clamp nut, then the vertical bolt.
12. Take out VAS 6224, refit the plug.
13. Remove the hose clamps. Refit battery, plenum cover and wheels.
14. Tighten strut to link in unladen position.
15. Check level, bleed (long version), check for leaks.
16. Check and set wheel alignment.
17. With ESP: check the steering angle sensor (secondary source, see table).

### Work order: tie rod
Source: <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/track_rod_ball_joint_and_track_rod/removing_and_installing_track_rods/>

1. Remove the wheel; undo both bolts at the steering arm; press the tie rod down and out.
2. Take off the cover, open both boot clips, pull the boot outwards.
3. Unscrew the tie rod with open-end insert V.A.G 1923.
4. Screw in the new one (100 Nm). Small boot end into the groove, boot not twisted, new clips.
5. Fit the pin by hand to the stop, tighten both fixings, fit the wheel, set alignment.

## 5. Ribbed belt
| item | value | status | URL | note |
|---|---|---|---|---|
| Layout from 06.2003 (2004 car) | ONE belt: vibration damper (crankshaft), tensioner, alternator, power steering pump, idler, A/C compressor | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10365.png> | No viscous fan pulley in this layout |
| Belt path from 06.2003 | Crankshaft top -> under tensioner -> up and over alternator -> down the outside of the pump -> round the pump -> round the idler -> over and round the A/C compressor -> back to the crankshaft bottom | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/images/a4-10365.png> | Tensioner and idler press on the back of the belt |
| Pulley centres from 06.2003 | Relative to crankshaft centre, in crank pulley radii, x to image right, y up: tensioner (+1.2,+1.1), alternator (+2.4,+3.3), pump (+2.9,+1.3), idler (+1.6,-0.5), A/C (+3.0,-0.8) | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/images/a4-10365.png> | ESTIMATE measured by eye from the drawing, error perhaps 0.1 to 0.2. Not dimensional data |
| Pulley size estimates | Crank 1.0; pump about 0.8; A/C about 0.7; tensioner, idler about 0.5; alternator about 0.4 | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/images/a4-10365.png> | Same limits |
| Layout up to 05.2003 | TWO belts. Main: crankshaft, pump, alternator, viscous fan pulley, tensioner. Second: crankshaft, A/C compressor, own tensioning roller | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_up_to_05.2003/poly_v-belt_drive_for_air_conditioner_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_up_to_05.2003/poly_v-belt_drive_for_power_steering_pump_alternator_and_viscous_fan_exploded_view_of_components/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10340.png> | A/C compressor then sits on the other side of the crankshaft (image left) |
| Without A/C | - | UNKNOWN | - | No separate routing drawing found. Up to 05.2003 the A/C belt is a separate belt; dropping it is a deduction. From 06.2003: unknown |
| Tensioner release from 06.2003 | Ring spanner on the roller centre, turn clockwise seen from the front | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/removing_and_installing_poly_v-belt/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10373.png> | Text only says "in the direction of the arrow" |
| Tensioner locking pin | T10060 A, needed before removing tensioner or damper | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/removing_and_installing_tensioner_for_poly_v-belt/> <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/removing_and_installing_vibration_damper/> <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> | Plain belt removal does not call for the pin. WARNING on page: injury risk if tensioner is removed unlocked |
| Tensioner release up to 05.2003 | Spanner, turn anticlockwise seen from the front; tensioner uses a separate damper strut | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_up_to_05.2003/removing_and_installing_poly_v-belt/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10346.png> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10337.png> |  |
| A/C belt tension up to 05.2003 | 30 Nm on the roller hexagon at "seven o clock", tighten bolts 25 Nm at the same time | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_up_to_05.2003/removing_and_installing_poly_v-belt/> |  |
| Direction of rotation | Mark before removal; running reversed can break the belt | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/removing_and_installing_poly_v-belt/> |  |
| Lock carrier for belt only | Not required; front noise insulation, engine cover, air ducts and top toothed belt cover come off | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/removing_and_installing_poly_v-belt/> | Required for tensioner, damper and pump |
| Damper bolts | 10 Nm + 90 degrees, always renew | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/removing_and_installing_vibration_damper/> | Damper fits in one position only |
| Tensioner to bracket | 25 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/removing_and_installing_tensioner_for_poly_v-belt/> | CONFLICT: exploded view shows 23 Nm for item 14, which appears to be this bolt |
| Idler roller bolt | 20 Nm + 90 degrees, always renew | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> | Collar towards the bolt, flat side towards the bracket |
| Alternator bolt(s) | 23 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> | Item 12 |
| A/C compressor bolts | 25 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> | Never open the refrigerant circuit |
| Bracket for ancillaries | 45 Nm in sequence 1 to 6, dowel sleeve top right | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/removing_and_installing_bracket_for_ancillaries/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10366.png> |  |
| Belt size | 6PK1613 (03G 903 137 E) | REFERENCE_BASED | - | Marketplace extracts only, seen for the 8E2 quattro from 2003/06. Not opened, not confirmed for this Avant |
| Lock carrier service position | Sleeves 3369 screwed in left and right; bolts 4 (10 Nm) and 5 (50 Nm); pull carrier forwards until its rear hole meets the front threaded hole of the wing flange; fix with bolts | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/body/general_body_repairs_exterior/body_front/body_front/lock_carrier_service_position/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-937.png> | Loosen only the front quick fasteners of the noise insulation (3). Check headlight setting afterwards |

### Work order: belt, from 06.2003
Source: <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/removing_and_installing_poly_v-belt/>

1. With auxiliary heater: unbolt its exhaust pipe from the noise insulation.
2. Remove the front noise insulation; leave the rear one.
3. Remove the engine cover (dipstick out if necessary) and the insulation below it.
4. Remove the two air ducts and the top toothed belt cover.
5. Mark the running direction.
6. Turn the tensioner in arrow direction (clockwise from the front), take the belt off the alternator pulley, release.
7. Refit in reverse order; check seating on every pulley.
8. Start the engine and watch the belt run.

### Work order: belts, up to 05.2003 (for comparison)
Source: <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_up_to_05.2003/removing_and_installing_poly_v-belt/>

1. Remove the front noise insulation. Mark both belts.
2. Loosen the A/C tensioning roller, remove the A/C belt.
3. Remove both air ducts. Turn the tensioner, take the main belt off the alternator.
4. Fit the main belt on crankshaft, pump, tensioner and fan pulley; turn the tensioner; alternator last.
5. Fit the A/C belt; pre-load with 30 Nm; tighten roller bolts 25 Nm.
6. Check seating, start the engine, watch the belts.

## 6. Hoses
| item | value | status | URL | note |
|---|---|---|---|---|
| Clamps on suction and return hoses | Hose clips tightened with pliers V.A.G 1275, always renew | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> | This tool is used for the lug (ear) type on the boots; the type on the hoses is not named |
| Suction hose at reservoir | Mark on hose lines up with moulded seam on reservoir (all engines) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/installation_position_of_suction_hose/installation_position_of_suction_hose_on_reservoir_(all_engines)/> |  |
| Pressure hose ends | Banjo fittings both ends, seal on each side, always renew | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/power_steering_box_exploded_view/> | Pump 50 Nm, rack 35 Nm |
| Weeping joint | Tighten first, wipe dry, check again | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/removing_and_installing_power_steering_pump/general_notes/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> |  |
| Hose clearance | Pressure and return hose must not touch each other or other parts | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/> |  |
| Cable tie | Holds the hoses together at item 13 | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-738.png> |  |
| Inspection points | Pinion seal, all pipe connections, rack seals inside the boots | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/checking_steering_system_for_leaks/> |  |
| Replacement interval for hoses | - | UNKNOWN | - | Not found |

## 7. Front suspension and steering geometry
| item | value | status | URL | note |
|---|---|---|---|---|
| Front axle | Four-link, virtual steering axis, anti-roll bar, twin-tube gas dampers with coil springs, guide links with hydro bushes | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/technical_data/technical_data/running_gear/> |  |
| Links per side | Upper front, upper rear, track control link (lower, carries the strut fork and anti-roll bar rod), guide link (lower) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/front_suspension_drive_shafts/servicing_front_suspension/exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-251.png> | "Virtual axis" means there is no single kingpin |
| Weight / material | About 8.5 kg lighter; links and wheel bearing housing in aluminium | REFERENCE_BASED | <https://www.manualslib.com/manual/789821/Audi-A4-2001.html?page=26> | Drawing codes SSP254; site labels it an owner manual for 2001 |
| Max. steering angle, inside wheel | 38 degrees | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/technical_data/technical_data/running_gear/> | Saloon/Avant, all engines, all B6 running gears |
| Max. steering angle, outside wheel | - | UNKNOWN | - | Not published on the pages found |
| Toe-out on turns at 20 degrees | 1 deg 6 min +/- 30 min | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/wheels_tyres._axle_align/wheel_alignment/wheel_alignment_specifications/> | Outer wheel turns less than inner. Do not extrapolate it to full lock |
| Turning circle | About 11 m | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/technical_data/technical_data/steering/> | ADAC and a 2001 road test give 11.1 m |
| Turning circle, second source | 11.1 m | REFERENCE_BASED | <https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/audi/a4/b6/995600> <https://goauto.com.au/car-reviews/audi/a4/2-0-sedan/2001-10-25/37488.html> | ADAC car is the 1.9 TDI 96 kW saloon, front-wheel drive |
| Steering wheel turns | 2.9 lock to lock | REFERENCE_BASED | <https://goauto.com.au/car-reviews/audi/a4/2-0-sedan/2001-10-25/37488.html> | Australian launch review, October 2001, saloon; not an Audi page |
| Steering ratio | 16.3 : 1 "on all models" | REFERENCE_BASED | <https://goauto.com.au/car-reviews/audi/a4/2-0-sedan/2001-10-25/37488.html> | Same review |
| Camber front | 1BA -33 min; 1BE sport -47 min; 1BR heavy-duty -21 min; each +/- 25 min | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/wheels_tyres._axle_align/wheel_alignment/wheel_alignment_specifications/> |  |
| Toe per front wheel | +10 min +/- 2 (setting), +/- 5 (checking) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/wheels_tyres._axle_align/wheel_alignment/wheel_alignment_specifications/> |  |
| Toe-constant S, Avant | +14 min +/- 2 (setting), +/- 7 (checking) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/wheels_tyres._axle_align/wheel_alignment/wheel_alignment_specifications/> | The +9 min value is only for early saloons |
| Camber / toe rear | -1 deg 20 min +/- 30 min; +10 min per wheel | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/wheels_tyres._axle_align/wheel_alignment/wheel_alignment_specifications/> | Toe tolerance printed as 5 / 2.5 min |
| Wheelbase (VIN up to 400 000) | 1BA 2645, sport 2651, heavy-duty 2642 mm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/technical_data/technical_data/running_gear/> |  |
| Track front / rear (VIN up to 400 000) | 1BA 1524/1517, sport 1528/1523, heavy-duty 1521/1513 mm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/technical_data/technical_data/running_gear/> | Depends on rim offset (ET 39 or 42) |
| Steering axis coordinates, tie rod end coordinates, caster | - | UNKNOWN | - | No published points found. Any pivot axis in the model is an approximation |
| Tie rod effect | Short, high tie rods give defined toe change over travel | REFERENCE_BASED | <https://aftermarket.zf.com/en/aftermarket-portal/for-workshops/useful-tips/steering/wheel-alignment-on-four-link-suspension> | ZF page names the B5 platform, not the B6 |

## 8. Underbody
| item | value | status | URL | note |
|---|---|---|---|---|
| Front subframe | Bolted under the car; carries engine mountings, lower links and anti-roll bar. 110 Nm + 90 deg and 75 Nm, always renew | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/front_suspension_drive_shafts/servicing_front_suspension/exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-251.png> | What it carries is read from the drawing |
| Rear axle | Trapezium link independent suspension, FWD and quattro | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/technical_data/technical_data/running_gear/> | Site and SSP both say largely shared parts |
| FWD vs quattro rear | Differ in axle mounting, wheel carrier and wheel bearings | REFERENCE_BASED | <https://www.manualslib.com/manual/789821/Audi-A4-2001.html?page=27> |  |
| Rear subframe FWD | Tubular frame on 4 rubber bushes; 110 Nm + 90 deg, always renew | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/rear_suspension_drive_shaft/layout_of_rear_suspension_components/part_i_subframe_front-wheel_drive/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-486.png> | Shape read from the drawing |
| Rear subframe quattro | Different frame that also carries the rear final drive via a front support and rear cross member; same 110 Nm + 90 deg | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/rear_suspension_drive_shaft/layout_of_rear_suspension_components/part_ii_subframe_four-wheel_drive/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-487.png> | Final drive in the centre |
| Rear links per side | Large trapezium link below, transverse link above, track rod | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/rear_suspension_drive_shaft/layout_of_rear_suspension_components/part_iii_trapezium_link_transverse_link_track_rod/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-488.png> | Eccentric bolts for camber and toe; max. 90 deg either way |
| Rear spring | Stands on the trapezium link, separate from the damper | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/rear_suspension_drive_shaft/layout_of_rear_suspension_components/part_iii_trapezium_link_transverse_link_track_rod/> <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/rear_suspension_drive_shaft/layout_of_rear_suspension_components/component_groups/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-488.png> <https://workshop-manuals.com/audi/a4_mk2/images/a4-484.png> | Damper bolts to the hub carrier at its lower end (drawing) |
| Rear anti-roll bar | Rod connects it to the trapezium link; clamps 25 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/rear_suspension_drive_shaft/layout_of_rear_suspension_components/part_vi_anti-roll_bar/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-493.png> |  |
| Handbrake cable | Bracket on the trapezium link | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/running_gear_front-wheel_drive_and_four-wheel_drive/rear_suspension_drive_shaft/layout_of_rear_suspension_components/part_iii_trapezium_link_transverse_link_track_rod/> |  |
| Exhaust, FWD | Turbocharger -> flexible joint and catalytic converter -> front pipe -> clamp -> centre silencer -> clamp -> ONE rear silencer | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/exhaust_system/exhaust_system_without_particulate_filter/exhaust_system_on_vehicles_with_front-wheel_drive_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10927.png> | Version without particulate filter. Clamp bolts face left. Silencers are one unit from the factory |
| Exhaust, quattro | Same front part, then centre silencer with two outlets and TWO rear silencers, left and right | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/exhaust_system/exhaust_system_without_particulate_filter/exhaust_system_on_vehicles_with_four-wheel_drive_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-10933.png> | Page is for the 1.9/2.0 TDI family; whether every 2004 AVF/AWX quattro has it is not stated |
| Side of the car the pipe runs on | - | UNKNOWN | - | Not stated on these pages |
| Fuel tank, FWD | Flat tank across the car, straps 23 Nm, heat shields 2 Nm, filler neck at one side | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/fuel_supply_system_diesel_engines/fuel_supply_gas_operation/fuel_tank_vehicles_with_front-wheel_drive/fuel_tank_with_components_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-4062.png> | Drawing is for the 4-cyl engine |
| Fuel tank, quattro (up to 10.2004) | Saddle tank with two chambers over the propshaft/exhaust tunnel | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_unit/fuel_supply_system_diesel_engines/fuel_supply_gas_operation/fuel_tank_vehicles_with_four-wheel_drive_up_to_10.2004/fuel_tank_with_components_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-4195.png> | Drawing shows a 6-cyl car; shape read by eye |
| Tank position | Ahead of the rear axle | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/power_unit/fuel_supply_system_diesel_engines/fuel_supply_gas_operation/fuel_tank_vehicles_with_front-wheel_drive/fuel_tank_with_components_exploded_view/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-1316.png> | Inferred from the underbody panel for the tank; not stated in words |
| Tank volume | 70 l | REFERENCE_BASED | <https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/audi/a4/b6/995600> | Saloon, front-wheel drive |
| Spare wheel well | Round well in the boot floor behind the rear axle | VERIFIED (figure read by eye) | <https://workshop-manuals.com/audi/a4_mk2/body/general_body_repairs_exterior/exterior_equipment/underbody_trim_panels/floor_trim_(rear)_on_vehicles_with_front-wheel_drive/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-1316.png> | Drawing for front-wheel drive; body style not named |
| Engine noise insulation | Front panel with 3 + 3 quick fasteners; rear panel only with some engines | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/body/general_body_repairs_exterior/body_front/body_front/exploded_view_noise_insulation/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-950.png> |  |
| Front underbody panels | Left and right long panels plus two small aero panels; nuts 2.3 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/body/general_body_repairs_exterior/exterior_equipment/underbody_trim_panels/floor_trim_(front)/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-1315.png> |  |
| Rear underbody panels, FWD | Tank panel and rear left panel; 1.7 / 2.3 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/body/general_body_repairs_exterior/exterior_equipment/underbody_trim_panels/floor_trim_(rear)_on_vehicles_with_front-wheel_drive/> <https://workshop-manuals.com/audi/a4_mk2/images/a4-1316.png> |  |
| Rear underbody panels, quattro | Tank panel and rear left panel; 2.3 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/body/general_body_repairs_exterior/exterior_equipment/underbody_trim_panels/floor_trim_(rear)_on_vehicles_with_four-wheel_drive/> |  |

## Not found, or not safe to state
- Total fluid quantity. No Audi value for the B6.
- An Audi page naming the fluid for this car. G 002 000 comes from a search extract of a US chart that could not be opened.
- Which pump number belongs to AVF and which to AWX, and the maker of 8D0 145 156 T.
- Belt routing without air conditioning from 06.2003; belt part number for this Avant.
- Outside wheel angle at full lock; caster; coordinates for the steering axis and tie rod ends.
- Official Audi figures for ratio and wheel turns. Those here come from one press review.
- An Audi instruction for the steering angle sensor. The rack page does not mention it.
- Exact place of the cooling pipe; side of the exhaust; hose replacement interval.
- Tightening torque for the outer ball joint is on the front suspension page, not on the tie rod page; the match was made by drawing.

## Pages that failed
- `workshop-manuals.com/.../running_gear_front_wheel_drive_and_four/...` and `.../4_cylinder_tdi_unit_injector_engine_1_9/...` (short addresses in the index): 404. The long addresses used above work. The short "power steering rack" pages may be another edition and were not compared.
- auto-data.net: 403. audiworld.com PDF: 403. Neither was worked around.
- Shop and marketplace pages were seen only as search extracts and not opened.
