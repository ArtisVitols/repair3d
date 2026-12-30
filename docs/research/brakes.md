# Brakes: Audi A4 Avant B6 (8E5), MY2004, 1.9 TDI 96 kW (AVF/AWX), LHD

Accessed 2026-12-30. Main source: third-party copy of the factory workshop manual for the 8E, which covers **both B6 and B7** plus S4/RS 4. VERIFIED = the page is that manual and its scope covers 8E with this caliper type or driveline; the manual never ties a value to engine code AVF/AWX. REFERENCE_BASED = parts catalogue, other secondary source, or a reading of a drawing. UNKNOWN = not found.

**Which hardware is on a given car is decided by the PR code on its data sticker, not by the engine.** The simulator should make the PR code selectable.

"Figure" remarks are my own reading of manual line drawings and were not confirmed in text.

## 1. Brake variants by PR code

Complete table from <https://workshop-manuals.com/audi/a4_mk2/brake_system/technical_data/technical_data/brakes/> (all VERIFIED for 8E). Front:

| PR | caliper | size class | piston mm | disc Ø x thickness mm | disc wear limit mm | pad thickness mm incl. backplate and damper plate | listed for 1.9 TDI 96 kW? |
|---|---|---|---|---|---|---|---|
| 1LZ | C 54 | 15" | 54 | 280 x 22 vented | 20 | 19.3 | yes (Brembo) |
| 1LB / 1LE | FN 3 | 15" | 57 | 288 x 25 vented | 23 | 20.3 | yes (Brembo) |
| 1LT / 1LF | FN 3 | 16" | 57 | 312 x 25 vented | 23 | 20.3 | yes (Brembo; Avant fit confirmed by Winparts) |
| 1LA / 1LD | FNR-G 60 | 16" | 60 | 320 x 30 vented | 28 | 20.3 | not listed by Brembo for this engine |
| 1LJ | FNR-G 60 | 17" | 60 | 345 x 30 vented | 28 | 20.3 | yes (Brembo); looks like a sports option, not confirmed |
| 1LP | Brembo 18" | 18" | 28/32 | 365 x 34 vented | 32 | 20.3 | not listed |

Rear (same page):

| PR | caliper | size class | piston mm | disc Ø x thickness mm | disc wear limit mm | pad thickness mm incl. backplate | pad wear limit mm incl. backplate | listed for 1.9 TDI 96 kW? |
|---|---|---|---|---|---|---|---|---|
| 1KD | C38 | 15" | 38 | 245 x 10 | 8 | 16 | 7 | yes (Brembo) |
| 1KP | C38 | 16" | 38 | 255 x 12 | 10 | 16 | 7 | yes (Brembo) |
| 1KW | C41 | 16" | 41 | 288 x 12 | 10 | 16 | 7 | not listed by Brembo for this engine |
| 1KE | C43 | 16" | 43 | 300 x 22 | 20 | 17.5 | 8 | not listed |
| 1KY | C43 | 18" | 43 | 335 x 22 | 20 | - | - | not listed |

| item | value | status | URL | note |
|---|---|---|---|---|
| PR codes listed for 1.9 TDI 96 kW, 11/00-12/04 | front 1LB/1LE, 1LF/1LT, 1LJ, 1LZ; rear 1KD, 1KP | REFERENCE_BASED | <https://www.bremboparts.com/africa/en/catalogue/audi-a4-b6-8e2-1-9-tdi/000015511-1> | Brembo page is for the **saloon 8E2**; the Avant (8E5) page was not found. Its disc diameters, thicknesses and minimum thicknesses agree with the manual table. |
| 312 x 25 disc on the Avant 8E5 | fits 1.9 TDI 130 hp AVF/AWX and 1.9 TDI quattro AVF | REFERENCE_BASED | <https://www.winparts.co.uk/brake-system/brake-discs/c632/brake-disc-brembo-max-line-09-8690-75/p163218.html> | Engine codes and body named explicitly |
| Avant 8E5 disc sizes on sale | front 280x22, 288x25, 312x25, 320x30; rear 245x10, 255x12 | REFERENCE_BASED | <https://www.der-ersatzteile-profi.de/audi/a4-avant-8e5-b6/bremsscheiben-g125> | Not split by engine |
| Rear disc type | solid for 245x10 and 255x12 | REFERENCE_BASED | <https://www.bremboparts.com/africa/en/catalogue/audi-a4-b6-8e2-1-9-tdi/000015511-1> | Manual does not state solid/vented for the rear. 288x12: not stated; 300x22 is drawn as vented (figure in <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/servicing_brake_calipers/>) |
| Disc geometry (280, 288, 312 front) | 5 bolt holes, centre bore 68 mm, overall height 46 mm | REFERENCE_BASED | <https://www.bremboparts.com/africa/en/catalogue/audi-a4-b6-8e2-1-9-tdi/000015511-1> | Rear 245 and 255: height 40 mm. Height = hat offset, useful for modelling |
| Bolt circle | 112 mm | REFERENCE_BASED | <https://spareto.com/products/ate-brake-disc/24-0130-0113-1> | Stated on an ATE listing for the 320x30 disc; same 68 mm centre bore |
| C 54 maker | Lucas | REFERENCE_BASED | <https://spareto.com/products/nk-brake-caliper/214787> | NK listing: 54 mm piston, for 280x22, OE 8E0 615 123 |
| FN 3 maker | ATE (Teves) | REFERENCE_BASED | <https://www.mecatechnic.com/en-GB/p/brake-caliper_ZZ00512><br><https://www.bremboparts.com/africa/en/catalogue/audi-a4-b6-8e2-1-9-tdi/000015511-1> | 57 mm ATE caliper for 288x25; Brembo gives "Teves" as system for the 1LB/1LE pads |
| C38 maker | TRW (Lucas) | REFERENCE_BASED | <https://spareto.com/products/budweg-caliper-brake-caliper/343740><br><https://www.bremboparts.com/africa/en/catalogue/audi-a4-b6-8e2-1-9-tdi/000015511-1> | 38 mm piston, for 245 and 255 mm discs, OE 8E0 615 423 B/G |
| Rear pads for 1KD changed during production | up to chassis 8E-4-180000: 17 mm pad; from 8E-4-180001: 15 mm pad | REFERENCE_BASED | <https://www.bremboparts.com/africa/en/catalogue/audi-a4-b6-8e2-1-9-tdi/000015511-1> | Change point falls **inside model year 2004**. Conflicts with the single 16 mm value in the manual (<https://workshop-manuals.com/audi/a4_mk2/brake_system/technical_data/technical_data/brakes/>); record both |
| Hairline cracks in disc surface | up to 10 mm length acceptable; cracks right across the surface: renew | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/technical_data/technical_data/brakes/> |  |
| Brake system | diagonally split dual circuit; ABS Bosch 5.7 or 8.0 with EBPD/ESP | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/technical_data/technical_data/brakes/> | Which unit is on a MY2004 1.9 TDI: not stated |
| Master cylinder Ø | 25.4 mm or 26.99 mm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/technical_data/technical_data/brakes/> | Allocation by engine not stated |
| Brake servo | 8"+9" tandem; factor 5.5, or dual rate 5.5/12 | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/technical_data/technical_data/brakes/> | Allocation not stated |
| Front pad wear limit | - | UNKNOWN | - | No row in the table; manual refers to maintenance booklet 803 |
| Friction material thickness without backplate | - | UNKNOWN | - | Not on any page read |
| PR codes 1LG, 1ZE, 1KZ | - | UNKNOWN | - | Do not appear in the 8E table at all |
| Which PR code quattro cars got | - | UNKNOWN | - | 1KW/1KE not found for the 1.9 TDI quattro; do not assume |

## 2. Front brake pads

| item | value | status | URL | note |
|---|---|---|---|---|
| **FN 3** guide pins | 2, unscrew from the inboard side; 30 Nm; protective caps over them | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/removing_and_installing_brake_pads/> | Not marked as single-use |
| FN 3 retaining spring | both ends in holes in the housing, then pressed **under** the brake carrier | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/removing_and_installing_brake_pads/> | Wrong fitting: outer pad wear not taken up, longer pedal travel |
| FN 3 inner pad | has spring clip to piston and a direction arrow; arrow must follow forward disc rotation | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/removing_and_installing_brake_pads/> |  |
| FN 3 outer pad | adhesive foil on backplate; pull off protective film; sits on the carrier | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/removing_and_installing_brake_pads/> | Remove old adhesive from the caliper first (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/servicing_front_brakes/>) |
| FN 3 carrier to wheel bearing housing | 190 Nm, ribbed bolt; clean ribs if reused | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_hoses_and_brake_lines/tightening_torques/> | So reuse is allowed. Thread size not given for FN 3 |
| FN 3 brake line, at bracket and at caliper | 15 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/servicing_front_brakes/> | Bracket to caliper: 10 Nm |
| **C 54** caliper to guide pins | 2 self-locking bolts, 30 Nm, **always renew**, counter-hold guide pin | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/removing_and_installing_brake_pads/> |  |
| C 54 carrier to wheel bearing housing | 190 Nm, ribbed bolt; clean ribs if reused | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/servicing_front_brakes/> | **Conflict:** <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_hoses_and_brake_lines/tightening_torques/> prints 30 Nm for carrier-to-housing and 190 Nm for caliper-to-carrier on the C 54. This is the reverse of the exploded view and of every other caliper on the same page, so most likely a swap in the table. Use 190 carrier / 30 caliper |
| C 54 heat shield | inserted in the piston | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/servicing_front_brakes/> |  |
| **FNR-G 60** guide pins | 30 Nm, with caps | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fnrg60/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fnrg60/removing_and_installing_brake_pads/> |  |
| FNR-G 60 carrier bolt | 190 Nm, M14 x 1.5 x 38, ribbed; clean ribs if reused | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fnrg60/servicing_front_brakes/> |  |
| FNR-G 60 brake line | 15 Nm at hose, 17 Nm at caliper; bracket bolt M8x16 25 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fnrg60/servicing_front_brakes/> |  |
| Pad wear sensor | on the inner pad, left and right; lights dash lamp | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/servicing_front_brakes/> | FNR-G 60: wire on inner pad. Connector: lift locking lug, turn 90 degrees, pull out of bracket |
| Piston retraction | pressed straight in with T10145, no turning | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/removing_and_installing_brake_pads/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/removing_and_installing_brake_pads/> | Draw off reservoir fluid first |
| Grease | C 54: G 000 650 on guide surfaces; FN 3 and FNR-G 60: G 052 142 A2 thin film | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fnrg60/servicing_front_brakes/> | Caliper cleaned with methylated spirits only |
| Splash plate bolts | M6x12, 10 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/servicing_front_brakes/> |  |

**Work order: front pads, FN 3 (1LB/1LE/1LT/1LF) - source <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/removing_and_installing_brake_pads/>**

1. Raise car, remove wheels. Mark pads if they will be reused.
2. Pull off the two protective caps.
3. Unplug wear sensor; lift lug, turn lower half 90 degrees, pull it out of the bracket.
4. Lever out the retaining spring with a screwdriver.
5. Unscrew both guide pins.
6. Lift off the housing and support it; never let it hang on the hose. Take out the pads.
7. Clean housing with methylated spirits. Draw some fluid from the reservoir, then press the piston back (T10145).
8. Clip inner pad into piston, arrow in forward rotation direction.
9. Peel film off outer pad and fit it on the carrier.
10. Fit housing, tighten both guide pins to 30 Nm, fit caps.
11. Fit retaining spring: both ends in the holes, then under the carrier.
12. Connect wear sensor, fit wheels.
13. Pump the pedal firmly several times at standstill, check fluid level.

**Work order: front pads, C 54 (1LZ) - source <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/removing_and_installing_brake_pads/>**

1. Remove wheels. Unplug wear sensor and turn it out of the bracket.
2. Remove securing bolts while counter-holding the guide pins.
3. Swing the housing **upwards** and take the pads out.
4. Draw off fluid, press piston back (T10145).
5. Fit pads, swing housing down, fit **new** self-locking bolts, 30 Nm. (Repair kit has four.)
6. Fit wheels, pump pedal, check fluid level.

**Work order: front pads, FNR-G 60 (1LA/1LD/1LJ) - source <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fnrg60/removing_and_installing_brake_pads/>**

1. Lever out retaining spring; unplug wear sensor and free the wire.
2. Unclip brake line from bracket; remove caps; unscrew guide pins.
3. Lift off housing, support it, take pads out, press piston back.
4. Fit **both** pads in the housing, then offer the assembly to the carrier.
5. Guide pins 30 Nm, caps on, hose not twisted.
6. Fit spring onto both studs and under the carrier; clip in line; connect sensor and tuck wire into the caps.
7. Fit wheels, pump pedal, check fluid level.

## 3. Front discs and wheel bolts

| item | value | status | URL | note |
|---|---|---|---|---|
| Disc retaining screw | Torx screw, 5 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fnrg60/servicing_front_brakes/> | The FNR-G 60 pad page calls it a cross-head screw in one line and Torx in another (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fnrg60/removing_and_installing_brake_pads/>). Thread size and Torx number not given |
| Disc renewal | always both sides of the axle; take the caliper off first | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/servicing_front_brakes/> |  |
| Hub/disc contact face | thin G 052 142 A2 (stated for FNR-G 60 only) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fnrg60/servicing_front_brakes/> | C 54 and FN 3 pages do not mention it; wheel page wants the faces clean (<https://workshop-manuals.com/audi/a4_mk2/wheels_and_tyres/wheels_tyres._axle_align/fitting_wheels/tyres/tyre_pressure_monitor/instructions_for_changing/fitting_wheels/>) |
| Wheel bolt torque | 120 Nm (A4 8E) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/wheels_and_tyres/wheels_tyres._axle_align/tightening_torques_for_wheel_bolts/> | Brembo gives the same (<https://www.bremboparts.com/africa/en/catalogue/audi-a4-b6-8e2-1-9-tdi/000015511-1>) |
| Wheel bolt tightening | all by hand, then crosswise to about 30 Nm, lower car, final torque crosswise | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/wheels_and_tyres/wheels_tyres._axle_align/fitting_wheels/tyres/tyre_pressure_monitor/instructions_for_changing/fitting_wheels/> | No impact wrench for tightening |
| Wheel bolt thread, length, seat, socket size | - | UNKNOWN | - | Manual refers to the parts catalogue; it warns of differing lengths and seat diameters. 17 mm socket appears only in search snippets |

**Work order: front discs**

1. Do the pad removal steps for the caliper type (section 2).
2. Unscrew the two carrier bolts and take off the carrier (190 Nm bolts). Source for parts and torque: <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/servicing_front_brakes/>.
3. Remove the Torx screw, take off the disc. Clean the hub face and centring flange (<https://workshop-manuals.com/audi/a4_mk2/wheels_and_tyres/wheels_tyres._axle_align/fitting_wheels/tyres/tyre_pressure_monitor/instructions_for_changing/fitting_wheels/>).
4. Fit disc, Torx screw 5 Nm.
5. Fit carrier, ribs of the bolts clean, 190 Nm.
6. Refit pads and caliper as in section 2, fit wheels, 120 Nm (<https://workshop-manuals.com/audi/a4_mk2/wheels_and_tyres/wheels_tyres._axle_align/tightening_torques_for_wheel_bolts/>).

The manual has **no separate disc work order**; steps 2-5 are assembled from the exploded views and their notes.

## 4. Rear pads and discs

| item | value | status | URL | note |
|---|---|---|---|---|
| Caliper to guide pins (C38, C41, C43) | 35 Nm, 2 self-locking bolts, **always renew**, counter-hold guide pin | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c38/servicing_brake_calipers/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/servicing_brake_calipers/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_hoses_and_brake_lines/tightening_torques/> |  |
| Carrier to wheel bearing housing, C38 | 75 Nm, ribbed bolts, **always renew**; one M10x1.25x60, one M10x1.25x50; socket T40027 | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c38/servicing_brake_calipers/> | Figure: the x50 bolt (item 4) goes to the upper hole, the x60 bolt (item 2) to the lower. Reading of a drawing only |
| Carrier bolts, C41/C43 | 75 Nm, M10x60 socket head, **always renew** | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/servicing_brake_calipers/> |  |
| Piston wind-back | screw in **clockwise** with tool 3272 (or T10165); tool collar against the piston | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c38/removing_and_installing_brake_pads/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/removing_and_installing_brake_pads/> | No left/right difference is stated. If stiff: 13 mm spanner on the flats (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/rear_brake_caliper/removing_and_installing_piston_for_rear_brake_caliper/>) |
| Piston removal | screw out anti-clockwise | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/rear_brake_caliper/removing_and_installing_piston_for_rear_brake_caliper/> |  |
| Pad retaining springs C41/C43 | always renew with pads | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/servicing_brake_calipers/> | C38 has none in its parts list |
| Pad shape | C38 pads have a spring clip on the edge | REFERENCE_BASED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c38/servicing_brake_calipers/> | Figure only |
| Disc screw | Torx, 5 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c38/servicing_brake_calipers/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/servicing_brake_calipers/> |  |
| Hub/disc contact face | G 052 142 A2 (C41/C43 page) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/servicing_brake_calipers/> |  |
| Rear wear sensor | not mentioned in parts lists | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c38/servicing_brake_calipers/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/servicing_brake_calipers/> | Brembo also lists the rear pads without indicator (<https://www.bremboparts.com/africa/en/catalogue/audi-a4-b6-8e2-1-9-tdi/000015511-1>) |
| Socket sizes for caliper bolt and guide pin flats | - | UNKNOWN | - | 13/15 mm appear only on a B7 guide tool list, not transferable |

**Work order: rear pads, C38 (1KD/1KP) - source <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c38/removing_and_installing_brake_pads/>**

1. Raise car, remove wheels, mark pads if reused.
2. Remove caliper bolts, counter-holding the guide pins. Take off housing and support it.
3. Remove pads. Draw some fluid from the reservoir.
4. Put tool 3272 with its collar against the piston; screw piston in clockwise.
5. Fit pads.
6. Fit housing with **new** self-locking bolts, 35 Nm. (Kit has four.)
7. Pump the pedal firmly several times. Fit wheels, check fluid level.
8. Adjust the handbrake: the manual requires it after new pads or discs (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever_with_undertray/adjusting_handbrake/>).

**Work order: rear pads, C41/C43 (1KW/1KE) - source <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/removing_and_installing_brake_pads/>**

1. As above, but pull the retaining clip and unhook the handbrake cable at the caliper; on quattro the cable must come off before the lower bolt can be renewed.
2. Remove pads and guide clips; clean housing with methylated spirits.
3. Screw piston in clockwise (3272).
4. Fit new retaining springs, then pads; check they sit in the retainers.
5. New bolts 35 Nm, hose not twisted, hook cable in and fit clip.
6. Pump pedal, fit wheels, check fluid, adjust handbrake.

**Work order: rear discs**

1. Remove caliper and pads as above.
2. Unscrew the two carrier bolts (T40027 for C38) and discard them (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c38/servicing_brake_calipers/>).
3. Remove Torx screw, take off disc, clean hub face.
4. Fit disc (Torx 5 Nm), carrier with **new** bolts 75 Nm.
5. Refit pads and caliper; adjust handbrake (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever_with_undertray/adjusting_handbrake/>).

Assembled from the exploded views; no separate disc work order in the manual.

## 5. Calipers, carriers, hoses, bleeding, fluid

| item | value | status | URL | note |
|---|---|---|---|---|
| Rear brake hose to caliper (banjo bolt) | **45 Nm** in C41/C43 exploded view; **38 Nm** in torque table for C38 and C43 | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/servicing_brake_calipers/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_hoses_and_brake_lines/tightening_torques/> | CONFLICT inside the manual. For C38 (this car's likely caliper) only 38 Nm is given. Two seals, drawn one each side |
| Front brake line | 15 Nm; counter-hold hose hexagon; FNR-G 60 at caliper 17 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/servicing_front_brakes/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fnrg60/servicing_front_brakes/> | Front uses a short rigid line between hose bracket and caliper |
| Brake pipes to hoses | 15 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_hoses_and_brake_lines/tightening_torques/> |  |
| Bleed valve | 10 Nm; FNR-G 60: 15 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_hoses_and_brake_lines/tightening_torques/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_caliper_fn3/servicing_brake_calipers/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_caliper_fnrg60/servicing_brake_calipers/> | Listed under the front calipers. **Rear bleed valve torque not given** (UNKNOWN); thread greased with G 052 150 A2 |
| Carrier | supplied assembled and greased; torn boots or damaged pins: repair kit with grease sachet | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c38/servicing_brake_calipers/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/servicing_brake_calipers/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_c54/servicing_front_brakes/> |  |
| New front calipers | supplied filled and pre-bled | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_caliper_fn3/servicing_brake_calipers/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_caliper_c54/servicing_brake_calipers/> |  |
| Rear caliper housing | renew if leaking at the handbrake lever; pre-bleed after repair | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/rear_brake_caliper/servicing_brake_calipers/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/rear_brake_caliper/removing_and_installing_piston_for_rear_brake_caliper/> |  |
| Piston seal grease | G 052 150 A2 on bore, piston, seal; remove seal with wedge 3409 | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_caliper_fn3/removing_and_installing_piston_for_front_brake_caliper/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/rear_brake_caliper/removing_and_installing_piston_for_rear_brake_caliper/> |  |
| Bleeding order | front left, front right, rear left, rear right (LHD and RHD) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/bleeding_brake_system/bleeding_sequence_for_vehicles_with_electronic_stabilisation_program_(esp)/> | Page is headed for ESP cars. No page found for cars without ESP |
| Bleeding pressure | at least 2 bar needed for the hydraulic unit | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/bleeding_brake_system/bleeding_sequence_for_vehicles_with_electronic_stabilisation_program_(esp)/> | Maximum pressure not given. Equipment VAS 5234 or V.A.G 1869 |
| Clutch bleeding | 2.5 bar; about 100 cm3; valve open **before** switching on; bleed valve 4.5 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/power_transmission/5-speed_manual_gearbox_012_01w_0a9_front-wheel_drive/clutch_control/servicing_clutch_mechanism/bleeding_clutch_system/><br><https://workshop-manuals.com/audi/a4_mk2/power_transmission/6-speed_manual_gearbox_01e_four-wheel_drive/clutch_control/servicing_clutch_mechanism/bleeding_clutch_system/> | Read for 5-speed 012/01W FWD and 6-speed 01E quattro. Fed from the brake fluid reservoir |
| Brake fluid | new fluid to FMVSS 116 DOT 4 | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/bleeding_brake_system/> |  |
| Change interval | 2 years, regardless of mileage | REFERENCE_BASED | - | Weak: only search-result extracts of a 2004 Audi schedule posted at https://www.audiworld.com/forums/attachments/s4-b6-b7-platforms-discussion-49/1348d1240930723-2005-s4-w-44k-miles-things-watch-out-audi.s4.maintenance.schedule.pdf (page refused, 403, so not read directly). Manual page <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/bleeding_brake_system/changing_brake_fluid/> only refers to booklet 803 |
| Fluid quantity | - | UNKNOWN | - |  |
| After opening hydraulics | bleed, then high- and low-pressure test | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/abs_adr_tcs_edl_esp/general_information_on_the_anti-lock_brake_system/notes_for_repair_work_on_the_abs/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/pressurised_leak_test/high-pressure_and_low-pressure_tests/> |  |
| High-pressure test | 50 bar, max. drop 4 bar in 45 s | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/pressurised_leak_test/high-pressure_and_low-pressure_tests/> | Gauge V.A.G 1310A at a front bleed point, pedal depressor |
| Low-pressure test | 6 bar, max. drop 1 bar in 3 min | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/pressurised_leak_test/high-pressure_and_low-pressure_tests/> | Failure: renew hydraulic unit |
| New hydraulic unit | check coding with VAS 5051; keep plugs in until each line is fitted; bleed | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/abs_adr_tcs_edl_esp/general_information_on_the_anti-lock_brake_system/notes_for_repair_work_on_the_abs/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/abs_adr_tcs_edl_esp/anti-lock_brake_system_(abs)_bosch5.7/removing_and_installing_hydraulic_control_unit/> | Lines 12 Nm (M10 and M12, 5 mm pipe), 20 Nm (M12, 8 mm pipe), for Bosch 5.7 |
| Basic setting after hydraulic work | none stated on the pages read | UNKNOWN | - | Bleeding pages ask for no basic setting. Not proof that none exists for ESP sensors |
| Final road test | at least one ABS-controlled stop, pulsing felt in the pedal | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/bleeding_brake_system/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/abs_adr_tcs_edl_esp/general_information_on_the_anti-lock_brake_system/notes_for_repair_work_on_the_abs/> |  |

**Work order: front caliper**

1. Fit pedal actuator V.A.G 1869/2 to hold the pedal down before opening a line (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/bleeding_brake_system/bleeding_sequence_for_vehicles_with_electronic_stabilisation_program_(esp)/> allows the actuator for component work; <https://workshop-manuals.com/audi/a4_mk2/brake_system/abs_adr_tcs_edl_esp/anti-lock_brake_system_(abs)_bosch5.7/removing_and_installing_hydraulic_control_unit/> gives at least 60 mm pedal travel). That this stops the reservoir draining is my explanation.
2. Undo brake line at caliper, plug it at once.
3. Remove housing as for the pads. Carrier only if needed (190 Nm).
4. Fit new caliper (pre-filled), guide pins 30 Nm (C 54: new bolts), line 15 Nm.
5. Bleed, leak test, pump pedal, check level.

**Work order: rear caliper**

1. Unhook handbrake cable (clip) (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_front-wheel_drive_vehicles/>).
2. Undo banjo bolt, plug hose; remove the two caliper bolts.
3. **Pre-bleed** the new or repaired caliper: open bleed valve, feed fluid until it runs bubble-free from the hose hole, tilting and tapping the body (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/rear_brake_caliper/removing_and_installing_piston_for_rear_brake_caliper/>).
4. Fit with new bolts 35 Nm; banjo with new seals 38 Nm (see conflict).
5. Hook cable, bleed, then adjust handbrake.

The caliper swap orders are assembled from several pages; the manual has no single page for them. Renewal of the banjo seals is general practice implied by the kit note ("fit all supplied parts"), not stated for the seals.

**Work order: bleeding - source <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/bleeding_brake_system/bleeding_sequence_for_vehicles_with_electronic_stabilisation_program_(esp)/>**

1. Connect bleeder VAS 5234 or V.A.G 1869, at least 2 bar.
2. Open valves in order front left, front right, rear left, rear right; use pedal pressure if needed.
3. Close each valve once clear, foam-free fluid comes out.
4. Clutch, if opened: separate procedure at 2.5 bar (<https://workshop-manuals.com/audi/a4_mk2/power_transmission/5-speed_manual_gearbox_012_01w_0a9_front-wheel_drive/clutch_control/servicing_clutch_mechanism/bleeding_clutch_system/>).
5. Leak tests, road test with one ABS stop.

## 6. Parking brake

| item | value | status | URL | note |
|---|---|---|---|---|
| Principle | lever, equaliser with two spring-loaded hooks (self-adjusting), one cable per rear caliper | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever_with_undertray/adjusting_handbrake/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever/> | No adjusting nut |
| When to adjust | only after renewing cables, calipers, pads or discs | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever_with_undertray/adjusting_handbrake/> |  |
| Clearance A, lever to stop at caliper | set 1.5 mm with feeler gauges, both sides; check afterwards 0 to 1.5 mm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever_with_undertray/adjusting_handbrake/> |  |
| Lever nuts to mounting plate | 2 flange nuts, 25 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever_with_undertray/> | Rear nut via ashtray opening, front nut via cut-out in storage tray |
| Lever carrier bolts | 6 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever/> |  |
| Lever with undertray, body bolts | 25 Nm (item 3 and adapter, item 4) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever_with_undertray/> | Removed **downwards**, from under the car |
| Cable bracket bolts | 25 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_front-wheel_drive_vehicles/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_four-wheel_drive_vehicles/> |  |
| Quattro tunnel retainer nuts | 1.5 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_four-wheel_drive_vehicles/> | As printed |
| Routing FWD | caliper, bolted bracket near the rear suspension (figure), clip on fuel tank, then to compensator; the cables **cross**, cable 1 under cable 2 | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_front-wheel_drive_vehicles/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever_with_undertray/> | Which is left/right is not stated in text |
| Routing quattro | caliper, bracket, exhaust mount holder, tank clip, tunnel retainer, compensator; cables run parallel (figure) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_four-wheel_drive_vehicles/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever_with_undertray/> | Clip side of the tunnel retainer faces the outside of the car |
| Position marks | clips go between the two rings on the cable sheath | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_front-wheel_drive_vehicles/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_four-wheel_drive_vehicles/> |  |
| End of cable at caliper | hooked into lever, sheath held by a slide-in clip; do not damage rubber boot | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_front-wheel_drive_vehicles/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_four-wheel_drive_vehicles/> |  |
| Number of clicks, holding force | - | UNKNOWN | - | Not on pages read |
| Which lever version applies to MY2004 | - | UNKNOWN | - | Two pages exist (with and without undertray), no date split |

**Work order: adjustment - source <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever_with_undertray/adjusting_handbrake/>**

1. Footbrake bled and working; lever, cables, brackets all fitted.
2. Insert feeler gauges at both rear calipers so that A = 1.5 mm.
3. Press the brake pedal firmly at least three times.
4. Press the release button on the mechanism so both hooks catch the cable eyelets; let go.
5. Pull the handbrake firmly at least three times.
6. Lever to rest position. Press the release button again (both hooks catch), let go.
7. Remove feeler gauges.
8. Check A at both calipers: 0 to 1.5 mm.

**Work order: cables, FWD - source <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_front-wheel_drive_vehicles/>**

1. Remove centre console extension and wheels.
2. Remove rear underbody panels left and right, left underbody panel (about 8 bolts), inner panel at exhaust; detach rear exhaust.
3. Pull clip, unhook cable at each caliper.
4. Unclip cables from fuel tank and brackets.
5. **Remove lever and reset the mechanism** before fitting new cables (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever/>).
6. Click new cables into the compensator; cable 1 passes under cable 2.
7. Clip into brackets between the rings, 25 Nm; clip to tank and underbody.
8. Hook in at calipers, fit clips. Fit heat shields and console, adjust.

**Work order: cables, quattro - source <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_cables_four-wheel_drive_vehicles/>**

1. Remove console extension and wheels; detach rear exhaust; remove tank heat shield and both tunnel shields (below and above the propshaft).
2. Unhook at calipers; unclip from bracket, exhaust mount and tunnel retainer.
3. Remove lever, reset mechanism.
4. Click in new cables; tunnel retainer 1.5 Nm, bracket 25 Nm, rings inside clips.
5. Hook in at calipers, fit shields, adjust, refit console.

**Work order: lever and resetting - source <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/removing_and_installing_handbrake_lever/>**

1. Remove console extension; release grip with a screwdriver; remove cover, carrier (6 Nm).
2. Hold the release with a screwdriver and slowly work the lever to slacken; unhook cables.
3. Unplug handbrake switch, remove two nuts, lift lever off.
4. Reset: clamp one hook in a vice, release the mechanism and push the second hook back.
5. Refit, centre lever in the console slot, nuts 25 Nm, adjust.

## 7. Pedal, servo, master cylinder, ABS sensors

| item | value | status | URL | note |
|---|---|---|---|---|
| Servo position | on the driver's side bulkhead, pushrod to pedal bracket; reached from the plenum chamber | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/tandem_brake_servo/brake_master_cylinder_for_lhd_vehicles_exploded_view_of_components/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/removing_and_installing_brake_master_cylinder_with_brake_servo/> | Plenum cover comes off first |
| Master cylinder and reservoir | cylinder on the servo front, reservoir plugged in on top; not repairable | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/tandem_brake_servo/brake_master_cylinder_for_lhd_vehicles_exploded_view_of_components/> |  |
| Servo to bulkhead bolts | 25 Nm (long bolts through the servo, Torx T45) | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/tandem_brake_servo/brake_master_cylinder_for_lhd_vehicles_exploded_view_of_components/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/removing_and_installing_brake_master_cylinder_with_brake_servo/> |  |
| Master cylinder nuts | 50 Nm, **always renew**; seal renewed on removal | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/tandem_brake_servo/brake_master_cylinder_for_lhd_vehicles_exploded_view_of_components/> | As printed |
| Brake lines at master cylinder | 15 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/tandem_brake_servo/brake_master_cylinder_for_lhd_vehicles_exploded_view_of_components/> |  |
| Reservoir trunnion bolt | 8 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/tandem_brake_servo/brake_master_cylinder_for_lhd_vehicles_exploded_view_of_components/> |  |
| Ball head length, LHD | 159 mm +/- 0.5; ball head 30 Nm | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/tandem_brake_servo/brake_master_cylinder_for_lhd_vehicles_exploded_view_of_components/adjusting_ball_head_on_lhd_vehicles/> | Pedal clips on; released with T40024 |
| Pedal bracket bolts | 25 Nm, tightened after the servo is fitted; pedal pin bolts 5 Nm; pin clips always renew | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/brake_pedal_on_lhd_models_exploded_view_of_components/> |  |
| Brake light switch | turn 45 degrees anti-clockwise to remove; adjust on refitting | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/removing_and_installing_brake_master_cylinder_with_brake_servo/> |  |
| Hydraulic unit | left side of engine bay | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/abs_adr_tcs_edl_esp/anti-lock_brake_system_(abs)_bosch5.7/removing_and_installing_hydraulic_control_unit/> | Bosch 5.7 page |
| Servo check | engine off, pump pedal, hold, start engine: pedal must give slightly | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/tandem_brake_servo/brake_master_cylinder_for_lhd_vehicles_exploded_view_of_components/> |  |
| Vacuum source on the TDI | - | UNKNOWN | - | The page describes petrol engines only |
| Front speed sensor | push fit in wheel bearing housing with sealing collar, G 000 650; no bolt in the text | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/abs_adr_tcs_edl_esp/removing_and_installing_parts_of_abs_system_on_front_axle/removing_and_installing_speed_sensor_on_front_axle/> | Rotor is on the outer CV joint. Turn wheels lock to lock and check cable clearance |
| Rear speed sensor | held by one bolt, 10 Nm; seal greased G 000 650 | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/abs_adr_tcs_edl_esp/removing_and_installing_parts_of_abs_system_on_rear_axle_(vehicles_with_front-wheel_drive)/removing_and_installing_speed_sensor_on_rear_axle/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/abs_adr_tcs_edl_esp/removing_and_installing_parts_of_abs_system_on_rear_axle_(vehicles_with_four-wheel_drive)/removing_and_installing_speed_sensor_on_rear_axle/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/brake_hoses_and_brake_lines/tightening_torques/> | FWD: rotor on hub. Quattro: rotor on drive shaft joint. Plug is under the rear seat |

## 8. Bedding-in and final checks

| item | value | status | URL | note |
|---|---|---|---|---|
| After fitting pads | pump pedal firmly several times at standstill, check fluid level | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/front_brakes_fn3/removing_and_installing_brake_pads/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c38/removing_and_installing_brake_pads/> |  |
| Bedding-in distance | about 300 km, watching for vibration and noise | REFERENCE_BASED | <https://bremboparts.com/africa/en/support/maintenance/indications-and-bedding-in-90374> | Brembo general advice, not car-specific. The Audi manual pages read give no bedding-in instruction |
| ATE / TRW bedding-in sheets | - | UNKNOWN | - | Not found |
| Roller test speed | max. 6 km/h | VERIFIED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/technical_data/brake_test/vehicles_with_front-wheel_drive/><br><https://workshop-manuals.com/audi/a4_mk2/brake_system/technical_data/brake_test/vehicles_with_four-wheel_drive/> | C41/C43 page says roller speed max. 5.5 km/h (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c41/_c43/servicing_brake_calipers/>). Quattro: faster testing ruins the Torsen differential |

**Work order: final checks**

1. Wheel bolts 120 Nm, crosswise, car on its wheels.
2. Pedal firm, fluid at the mark, warning lamps off.
3. Handbrake clearance 0 to 1.5 mm both sides; wheels turn freely with lever down.
4. No leaks, hoses not twisted, clear on full lock (<https://workshop-manuals.com/audi/a4_mk2/brake_system/abs_adr_tcs_edl_esp/removing_and_installing_parts_of_abs_system_on_front_axle/removing_and_installing_speed_sensor_on_front_axle/>).
5. Road test, one ABS stop if the hydraulics were opened (<https://workshop-manuals.com/audi/a4_mk2/brake_system/brakes_hydraulics_regulator_servo/bleeding_brake_system/>).

"Warning lamps off" and "wheels turn freely" are common-sense additions, not quoted from the manual.

## 9. Position on the axle

| item | value | status | URL | note |
|---|---|---|---|---|
| Rear caliper | **behind** the axle | REFERENCE_BASED | <https://spareto.com/products/budweg-caliper-brake-caliper/343740> | Listing for the 38 mm TRW caliper, OE 8E0 615 423 |
| Front caliper | **behind** the axle | REFERENCE_BASED | <https://spareto.com/products/nk-brake-caliper/214787> | Listing for the 54 mm C 54, OE 8E0 615 123. For FN 3 only a search extract of an Autodoc listing (57 mm ATE) says the same; page not opened. An NK listing saying "in front" (2147227) is for a solid 288x15 disc, so not this car |
| Rear carrier side | carrier bolts to wheel bearing housing/hub carrier from inboard | REFERENCE_BASED | <https://workshop-manuals.com/audi/a4_mk2/brake_system/brake_brake_mechanics/rear_brakes_c38/servicing_brake_calipers/> | Figure |
| Carrier bolt spacing, front and rear | - | UNKNOWN | - |  |
| Clock angle of calipers | - | UNKNOWN | - | No text; take it from photos |

## Could not be found

- PR code allocation for the Avant 8E5 1.9 TDI from a parts catalogue page that names it; quattro allocation of 1KW/1KE.
- Front pad wear limit; friction thickness without backplate for all pads.
- PR codes 1LG, 1ZE, 1KZ: absent from the 8E table.
- Rear bleed valve torque; maximum bleeding pressure; bleeding order for cars without ESP; fluid quantity.
- Official fluid change interval (manual points to booklet 803).
- Wheel bolt thread, length and seat; disc screw thread; hex sizes of caliper bolts and guide pins.
- Carrier bolt spacing and caliper clock angle.
- Number of handbrake clicks; which handbrake lever version belongs to MY2004.
- Any ESP basic setting after hydraulic work; which Bosch unit (5.7/8.0) and master cylinder size this engine has.
- Vacuum source for the diesel servo.
- Maker bedding-in sheets from ATE or TRW.

**Conflicts to keep in mind:** C 54 torques swapped in the table; rear banjo 38 vs 45 Nm; 1KD pad thickness 16 vs 17/15 mm.

**Pages that failed:** club.autodoc.co.uk, audizine.com, audiworld.com attachment and one spareto.co.uk page (403, not retried); Brembo caliper PDF (404); technical_data_elsa page of the manual (404).

**Navigation tip:** the manual's own landing links partly fail. Working indexes: <https://workshop-manuals.com/audi/a4_mk2/fullindex/chapter-1/> (running gear, brakes, wheels) and <https://workshop-manuals.com/audi/a4_mk2/fullindex/chapter-3787/> (gearbox, clutch). Drawings: `https://workshop-manuals.com/audi/a4_mk2/images/a4-NN.png`, e.g. 69 (C 54), 75 (FN 3), 110 (C38), 115 (C41/C43), 143 (clearance A), 213 (servo).


## Shapes read from the exploded views (cycle 2)

Figures A46-10118 (FN 3) and A46-10048 (C 38), read by eye, REFERENCE_BASED. No dimension was taken from them.

- FN 3: window in the bridge, two triangular recesses beside it, bands along the outer edge, tall outer plate with a notch towards the hub. The carrier has two arches over the disc and **no** tie bar across the outer pad.
- C 38: bridge with long openings between ribs, outer plate with two fingers, carrier with a base plate, two claws and round sleeves for the guide pins, **no** outer tie bar (also visible in A46-0048). Both pads carry a coil spring clip on the edge.
