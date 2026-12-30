# Engine research: Audi A4 Avant B6 (8E5), MY2004, 1.9 TDI 96 kW PD, AVF / AWX

Status: **V** = VERIFIED (workshop manual page that covers AVB/AVF/AWX or "1.9 ltr"), **R** = REFERENCE_BASED (secondary, or not fully matching), **U** = UNKNOWN.
"figure" = I read it off the manual drawing; it is not written in the text. Left/right are always in driving direction.

## Source keys
WM = https://workshop-manuals.com/audi/a4_mk2 (third-party copy of the Audi manual, 8E B6+B7)
MECH = WM/power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics
INJ = WM/power_unit/4-cylinder_tdi_injection_and_glow_plug_system_(1.9_ltr.;_2.0_ltr._unit_injector_2_valve)/fuel_preparation_system_diesel_injection/servicing_diesel_direct_injection_system
FUEL = WM/power_unit/fuel_supply_system_diesel_engines/fuel_supply_gas_operation
PT = WM/power_transmission

| Key | URL |
|---|---|
| M-OILF | MECH/engine_lubrication/oil_filter_bracket_with_engine_oil_cooler/oil_filter_bracket_with_engine_oil_cooler_exploded_view/ |
| M-OILFR | MECH/engine_lubrication/oil_filter_bracket_with_engine_oil_cooler/removing_and_installing_oil_filter_bracket_with_engine_oil_cooler/ |
| M-OILP | MECH/engine_lubrication/oil_filter_bracket_with_engine_oil_cooler/checking_oil_pressure_and_oil_pressure_switch/ |
| M-OIL | MECH/engine_lubrication/oil_filter_bracket_with_engine_oil_cooler/engine_oil/ (and .../checking_oil_level/) |
| M-SUMP | MECH/engine_lubrication/sump_oil_pump_engine_codes_avb_avf_awx_bke_brb/sump_oil_pump_exploded_view/ |
| M-SUMPR | MECH/engine_lubrication/sump_oil_pump_engine_codes_avb_avf_awx_bke_brb/removing_and_installing_sump/ |
| M-NUM | MECH/technical_data/engine_number/ |
| M-DATA | MECH/technical_data/engine_data/ |
| M-REM | MECH/engine_assycylinder_blockcrankcase/removing_engine/ |
| M-TURBO | MECH/exhaust_turbocharger_g-charger/charge_air_system_with_turbocharger/turbocharger_exploded_view/ |
| M-CAC | MECH/exhaust_turbocharger_g-charger/charge_air_system_with_turbocharger/charge_air_cooler_exploded_view/ |
| M-CACR | MECH/exhaust_turbocharger_g-charger/charge_air_system_with_turbocharger/removing_and_installing_charge_air_cooler/ |
| M-EGR | MECH/exhaust_system/exhaust_gas_recirculation_system_(engine_codes_avb_avf_and_awx)/exhaust_gas_recirculation_system_exploded_view/ |
| M-LOC | INJ/overview_of_fitting_locations/ (bay overview, figure A23-10010) |
| M-AIR | INJ/air_cleaner_exploded_view/ |
| M-AIRR | INJ/removing_and_installing_air_filter_element/ |
| M-MAF | INJ/removing_and_installing_air_mass_meterg70/ |
| M-FF | FUEL/servicing_fuel_filter/fuel_filter_on_vehicles_with_1.9_ltr._4-cylinder_engine_exploded_view_of_components/ |
| M-BLEED | FUEL/bleeding_fuel_system/vehicles_with_4-cylinder_or_2.7_ltr.;_3.0_ltr._6-cylinder_engine/ |
| M-TANDEM | FUEL/servicing_tandem_pump_vehicles_with_4-cylinder_engine/removing_and_installing_tandem_pump_vehicles_with_1.9_ltr._and_2.0_ltr._2v_engine/ |
| M-ALT | WM/vehicle_electrics/electrical_system/starter-current_supply-cc/removing_and_installing_alternator/vehicles_with_1.9_ltr._or_2.0_ltr._2_v_tdi_engine_from_06.2003/ |
| M-BAT | WM/vehicle_electrics/electrical_system/starter-current_supply-cc/battery/disconnecting_and_connecting_battery_in_engine_compartment/ |
| M-PS | WM/running_gear_front-wheel_drive_and_four-wheel_drive/steering/checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/checking_fluid_level_of_power_steering/ |
| G-012 | PT/5-speed_manual_gearbox_012_01w_0a9_front-wheel_drive/technical_data/gearbox_identification/code_letters_allocation_transmission_ratios_capacities/ |
| G-012L | PT/5-speed_manual_gearbox_012_01w_0a9_front-wheel_drive/gearbox_mechanicsoperation_constructiondiff./checking_oil_level_in_manual_gearbox/ |
| G-01A | PT/5-speed_manual_gearbox_01a_four-wheel_drive/technical_data/gearbox_identification/code_letters_allocation_transmission_ratios_capacities/ |
| G-01X | PT/6-speed_manual_gearbox_01x_front-wheel_drive/technical_data/gearbox_identification/code_letters_allocation_transmission_ratios_capacities/ |
| G-02X | PT/6-speed_manual_gearbox_02x_four-wheel_drive/technical_data/gearbox_identification/code_letters_allocation_transmission_ratios_capacities/ |
| G-01E | PT/6-speed_manual_gearbox_01e_four-wheel_drive/technical_data/gearbox_identification/code_letters_allocation_transmission_ratios_capacities/ |
| G-01J | PT/multitronic_01j_front-wheel_drive/technical_data/code_letters_gearbox_allocation_ratios_equipment/ |
| G-01JC | PT/multitronic_01j_front-wheel_drive/technical_data/gearbox_fluid_capacities/ |
| G-01JF | PT/multitronic_01j_front-wheel_drive/automatic_gearbox_control_assembly_housing/servicing_atf_pipes_atf_cooler_and_additional_atf_filter/removing_and_installing_additional_atf_filter_on_vehicles_with_1.8ltr._turbo_engine_2.0ltr._tfsi_engine_and_4-cyl._tdi_engine/ |
| G-01JA | PT/multitronic_01j_front-wheel_drive/automatic_gearbox_control_assembly_housing/atf_in_gearbox/changing_atf_or_filling_up_after_performing_repairs/ |
| G-01V | PT/automatic_gearbox_01v_front-wheel_drive_and_four-wheel_drive/technical_data/gearbox_front_final_drive_transfer_box/gearbox_(four-wheel_drive)_code_letters_gearbox_allocation_ratios_equipment/ |
| H-OIL | https://www.audimanual.ru/en/A4/B6/main/maintenance/zamena-dvigatelnogo-masla-i-maslyanogo-filtra (translated B6 handbook, not Audi) |
| H-CAP | https://www.audimanual.ru/en/A4/B6/main/maintenance/specifikacii-uzlov-i-zapravochnye-obemy |
| H-SCHED | https://www.audimanual.ru/en/A4/B6/main/maintenance/grafik-tekuschego-obsluzhivaniya |
| H-OILS | https://www.audimanual.ru/en/A4/B6/power/lubrication/primenyaemye-dvigatelnye-masla-rashod-masla |
| H-FLUID | https://www.audimanual.ru/en/A4/B6/main/maintenance/proverka-urovney-zhidkostey-kontrol-utechek |
| H-JACK | https://www.audimanual.ru/en/A4/B6/main/description/poddomkrachivanie-i-buksirovka |
| GATES | https://www.techtips.ie/Gates/vag-timing-system-replacement-intervals.pdf (Gates bulletin 020, 09/11/07, "OE recommendations") |
| GW | https://garage.wiki/audi/a4/b6-type-8e2/2001/engine-oil-capacity.html |
| ASP | https://www.aspiremotor.com/products/aftermarket-audi-a4-1-9-tdi-major-service-kit-avb (parts shop, AVB) |
| SKODA | https://www.skoda-auto.com/other/oils-standards |
| MANN-FF | https://www.mann-filter.com/mea-en/catalogue/search-results/product.html/wk853/3x_mann-filter.html |
| MANN-OF | https://www.mann-filter.com/ca-en/catalog/search-results/product.html/hu726/2x_mann-filter.html |
| MAINT-TOC | https://dms.kfz-verlag.de/pub/more_downloads/en-ebook-audi-a4-8e-0010.pdf (contents pages only of "Audi A4 2001 > Maintenance, Edition 11.2015") |

**Main limit:** the workshop manual sends capacity, oil grade, oil level, filter change steps and intervals to a separate Maintenance booklet (803/805). The WM site lists those pages in its index, but the 5 maintenance URLs I tried (across two chapter paths) return 404, as does the site's 8E engine data page. The Wayback Machine has no copy of the 4 maintenance pages I checked there. The publisher's free sample contains only the contents list; the relevant sections are 3.37-3.40 oil (p. 56-76), 3.48 air filter (p. 95), 3.52-3.53 fuel filter (p. 112-115), 2.1 raising (p. 7).

---
## 1. Engine oil and filter

| Item | Value | Status | Source | Note |
|---|---|---|---|---|
| Filter type | Upright housing, element dropped in from above, screw cap on top | V | M-OILF | Oil cooler hangs under the same bracket |
| Housing position | Left side of engine; next to the fuel filter; dipstick tube just ahead of it | V (figures) | M-NUM, M-REM | Front to rear along the left side: dipstick, oil filter, fuel filter (fuel filter also further inboard) |
| Cap shape | Fluted cap with long centre rod carrying the element | V (figure) | M-OILF | Small centre boss on top drawn |
| Cap torque | 25 Nm | V | M-OILF item 20 | Handbook agrees (H-OIL) |
| Cap drive size | not in manual | U | - | H-OIL: filter wrench HAZET 2169 or VW 3417 for the 1.9; it gives 32 mm only for the 2.5 V6. A search summary quoted Autodoc's "76-14F" cap socket for the B6 Avant guide; page returned 403, not read |
| Cap seals | 2 O-rings (large at cap, small at rod/element), renew both | V | M-OILF items 21, 22 | |
| Oil cooler centre bolt | "screw plug" 25 Nm, seals renewed | V | M-OILF items 1-5 | Not part of an oil change |
| Bracket to block | 14 Nm + 90 deg, new bolts; oil supply pipe 25 Nm | V | M-OILFR | |
| Pressure relief in bracket | approx. 5 bar (spring/piston), screw plug 40 Nm | V | M-OILF | |
| Drain plug torque | 30 Nm | V | M-SUMP item 21, M-SUMPR | Conflict: search summary quoted 27 Nm / 19 mm from an Autodoc B6 saloon guide, engine unknown, page not readable |
| Drain plug seal | separate ring, renew | V | M-SUMP item 20 | Manual does not say to renew the plug itself |
| Drain plug size/thread | - | U | - | |
| Drain plug position | in boss at bottom of the deep part of the sump | V (figure) | M-SUMP | Exact side/angle only from the drawing; check a photo |
| Sump | bolted, liquid sealant 2-3 mm; M7 15 Nm, M10 40 Nm, to gearbox 45 Nm; 30 min curing before oil | V | M-SUMPR | Oil level/temperature sender G266 sits in the sump |
| Engine cover | 3 nuts under clip-on caps; pull dipstick first; insulation pad underneath | V | M-LOC | |
| Undertray | front + rear "noise insulation", quick-release fasteners positions 1, 2, 3 | V | M-REM | Figure A10-1320: position 1 = front edge plus both wheel arches, 2 = three at rear edge of front tray, 3 = two on rear tray. Cars with auxiliary heater: heater exhaust bolts first |
| Capacity with filter | 3.5 l / 3.6 l / 3.7 l | R (conflict) | H-CAP 3.5 (one line for 1.6, 1.8, 1.9); GW 3.6 (AVF and AWX listed); ASP 3.6 (AVB) | 3.7 l came from an audiownersclub.com post seen only in a search summary (page 403). Audi value not found |
| Oil approval, fixed service | VW 505 01 | R | H-CAP | SKODA confirms 505.01 covers pump-nozzle diesels and 505.00 does not |
| Oil approval, LongLife | VW 506 01 | R | H-CAP | ASP (AVB) also lists 507 00. No Audi document for AVF/AWX found |
| Dipstick reading | A = above hatched field, do not add; B = hatched field, normal; C = below it, top up to B. Wait 3 min after stopping | R | H-OIL, H-FLUID | Never above Max |
| Min-max quantity | - | U | - | |
| Oil consumption limit | max 0.8 l / 1000 km | R | H-OILS | |
| Oil pressure at idle, 80 C | min 0.8 bar | V | M-OILP | |
| Oil pressure at 2000 rpm, 80 C | min 2.0 bar | V | M-OILP | |
| Oil pressure switch F1 | 0.7 bar, brown, 20 Nm; must switch at 0.55-0.85 bar | V | M-OILF, M-OILP | On the filter bracket. Any engine-speed-dependent warning logic: U |
| Filter part | VW 038 115 466 / 074 115 562 = MANN HU 726/2 x, approx. 2.5 in OD x 6.0 in high | R | MANN-OF | That page lists VW 1.9 TDI only, not the A4 or AVF/AWX. Check fit before use |

**Work order.** No Audi step list could be read, so this is assembled from the sources named.
1. Warm engine; raise and secure the car (H-OIL, H-JACK).
2. Pull dipstick, unclip caps, undo 3 nuts, lift off engine cover and insulation, put dipstick back (M-LOC).
3. Unscrew the oil filter cap so oil in the housing runs down into the sump (H-OIL step 1).
4. Release quick fasteners, remove the undertray (M-REM).
5. Container under sump, remove drain plug, let oil drain (H-OIL).
6. New seal, plug to 30 Nm (M-SUMP).
7. Lift out cap with element; fit new element and both O-rings; cap 25 Nm (M-OILF, H-OIL).
8. Fill through the cylinder head cover, about 0.5 l less than nominal (H-OIL).
9. Start; leave at idle until the oil pressure lamp is out, no revving (turbo protection) (H-OIL).
10. Stop, wait 3 min, read dipstick, correct (H-OIL).
11. Check plug and cap for leaks; refit undertray and engine cover (H-OIL).

**Not found:** Audi capacity, min-max quantity, plug size, cap socket size, Audi step order.

---
## 2. Engine air filter

| Item | Value | Status | Source | Note |
|---|---|---|---|---|
| Position | Right side of engine bay; intake duct comes from the lock carrier at front right | V (figures) | M-LOC, M-AIRR, M-REM | |
| Construction | Two-part housing standing upright: bottom section, element, top section; heat shield screwed on | V | M-AIR | Element is a flat panel (figure) |
| Air ducts | two: lock carrier duct + corrugated duct to housing; two bolts at lock carrier | V | M-AIR, M-AIRR | Bolts 1.5 Nm |
| Top section | two bolts, 1.5 Nm | V | M-AIRR, M-AIR | |
| Other fixings | spreader clip on the housing | V | M-AIR | |
| Mass air flow meter G70 | on the top section, 2 bolts 1.5 Nm, O-ring (renew if damaged) | V | M-MAF, M-AIR | Bolt count from the text ("both") |
| Intake path | lock carrier duct, duct 2, box, G70, corrugated hose (clip), turbo inlet | V | M-AIR, M-TURBO | Crankcase breather joins the turbo inlet hose |
| Water drain | small hole in bottom section, blow out | V | M-AIR, M-AIRR | |
| Element part number and size | - | U | - | MANN C 32 130 was tried; a search summary shows it for later petrol A4s, not this car |

**Work order (M-AIRR, V):**
1. Undo bolts at the lock carrier, remove both air ducts.
2. Unplug G70.
3. Release the clip, pull the turbo hose off G70.
4. Undo two bolts, lift off the top section, take out the element.
5. Cover the meter and hoses; vacuum/blow out the housing and the drain hole; check G70, hose and duct for salt, dirt, leaves.
6. Set the new element centred in the bottom section; fit the top straight, without force, watching the sealing lip.
7. Hose and clip, plug, ducts. No silicone lubricant; hoses free of oil and grease.

---
## 3. Diesel fuel filter

| Item | Value | Status | Source | Note |
|---|---|---|---|---|
| Position | rear of engine, left side | V | M-FF | |
| Hoses | 4: from tank and to tandem pump on the two filter necks; from tandem pump and to tank on the regulating valve | V | M-FF | Supply hose marked white, return blue (M-TANDEM) |
| Regulating valve | plugs into the filter top, 2 O-rings (renew), held by a wire retaining clip; arrow towards tank | V | M-FF | Passage to filter open below +15 C, closed above +31 C |
| Hose clips | spring-band type | V (figure) | M-FF | Manual: same type as original |
| Water drain | knurled plug at filter bottom, seal (renew if damaged) | V | M-FF | Torque, interval and quantity: U |
| Bracket | ring clamp with clamping bolt; 20 Nm, 15 Nm, 10 Nm at items 12, 15, 16 | V | M-FF | Clamping bolt (14) has no torque. Do not use 3 Nm from the handbook, it belongs to the petrol filter |
| Before fitting | fill with diesel | V | M-FF | |
| Bleeding | none needed; self-bleeds while the starter turns, because of the pump in the tank | V | M-BLEED | |
| Safety | system under pressure, fuel up to 100 C; cloth, gloves, goggles, let cool | V | M-TANDEM, M-REM | |
| Filter size | WK 853/3 x: dia. 80 mm, height 177 mm, necks 8 mm; OE 1J0 127 401 A and others | R | MANN-FF | Page lists A4 8E, AVF/AWX, 11/00-12/04 |

**Work order (assembled from M-FF, M-TANDEM, M-BLEED; the Audi step list was not readable):**
1. Let fuel cool; remove engine cover; cloth round the connections.
2. Pull the retaining clip; lift off the regulating valve with its hoses still attached.
3. Release the clips on the two filter necks, mark and pull the hoses, plug them.
4. Loosen the clamping bolt, lift the filter out.
5. Fill the new filter with clean diesel; set it in the bracket; tighten the clamp.
6. New O-rings on the valve; refit valve, arrow to tank; fit clip.
7. Connect supply hoses with original-type clips.
8. Turn the starter until it runs; check for leaks.

**Not found:** Audi drain-water procedure, clamp torque, hand-priming step (none is prescribed).

---
## 4. AVF / AWX and gearboxes

| | AVF | AWX | Status | Source |
|---|---|---|---|---|
| Power | 96 kW at 4000 | 96 kW at 4000 | V | M-DATA |
| Torque | 310 Nm at 1900 | 285 Nm at 1750-2500 | V | M-DATA |
| Displacement, bore x stroke | 1896 cc, 79.5 x 95.5 | same | V | M-DATA |
| Compression, firing order, valves | 19.0, 1-3-4-2, 2 per cyl. | same | V | M-DATA |
| EGR / turbo / intercooler / DPF | yes / yes / yes / no | same | V | M-DATA |

- Torque is the only difference in the engine table. The manual treats both the same for lubrication, air filter, intake, EGR and turbo. V.
- Which gearbox or year goes with which code: **U**. The gearbox tables say only "1.9 ltr. 96 kW TDI".
- The code is on the block at rear left, on the timing belt cover sticker and on the data stickers. V, M-NUM.
- A change that matters more than the code: poly V-belt drive differs up to 05.2003 and from 06.2003. V, M-REM. A MY2004 car should have the later one (inference from date).

| Gearbox with 1.9 TDI 96 kW | Codes and build dates | Oil | Serviceable filter | Status, source |
|---|---|---|---|---|
| 5-speed 012/01W, FWD | FEC 09.00-06.02; GBQ 07.02-05.03 | 2.25 l | none mentioned on pages read | V, G-012 |
| 6-speed 01X, FWD | FYA 04.03-11.03; HCF 11.03-11.06 | 3.0 l | none mentioned | V, G-01X |
| 6-speed 01E, quattro | FTT 09.01-11.01; FYT 11.01-06.02; GBC 05.02-06.03 | 2.5 l | none mentioned | V, G-01E |
| 6-speed 02X, quattro | FYC 04.03-11.03; HCG 11.03-12.04 | 3.5 l | none mentioned | V, G-02X |
| multitronic 01J, FWD | FSK, FZH, GJA, GWX, HPP (no dates) | ATF change 4.5-5 l, first fill 7.5 l; final drive 1.3 l for life | **Yes:** additional ATF filter bolted to a bracket on the gearbox | V, G-01J, G-01JC, G-01JF |

- By build date, a MY2004 car fits 01X (FWD), 02X (quattro) or multitronic. Inference; confirm by gearbox code.
- 5-speed 01A quattro (G-01A) and the 01V four-wheel-drive table (G-01V) list no 1.9 TDI. The 01V front-wheel-drive table was not read, so "no tiptronic" is not fully proven.
- Multitronic ATF filter torques: filter to bracket 20 Nm, bracket to gearbox 40, pipes 21, union nut 29; ATF drain plug 24 (G-01JF, G-01JA). V. The manual asks for a new filter when a replacement gearbox is fitted; a routine filter interval was not found. ATF interval: Maintenance tables; handbook says 60,000 km (H-SCHED, R).
- 012 filler plug: 25 Nm, level 7 mm below the hole. V, G-012L.

---
## 5. Lifting points

| Item | Value | Status | Source | Note |
|---|---|---|---|---|
| Hoist pads, front | vertical reinforcement of the sill seam, level with the side-jack mark | R | H-JACK | Reinforcement centred on the pad |
| Hoist pads, rear | same reinforcement at the stamped jack mark | R | H-JACK | |
| Side jack points | one per wheel; approx. 15 cm from front wheel arch, approx. 25 cm from rear arch | R | H-JACK | Car jack for wheel changes only |
| Do not lift on | powertrain, sump, front or rear suspension | R | H-JACK | Rubber or wooden pads |

The manual's own page is Maintenance booklet 2.1 "Vehicle: raising" (404). The B6 handbook text is the best open source.

---
## 6. Engine bay layout (longitudinal, belt end at the front)

| Part | Position | Status | Source |
|---|---|---|---|
| Timing belt / poly V-belt | front | V | M-LOC (Hall sender at camshaft sprocket, front) |
| Tandem pump | rear of cylinder head | V (figure) | M-LOC item 5, M-TANDEM |
| Turbo + catalytic converter | right side, low | V (figures; the text puts the turbo hose at lock carrier bottom right) | M-REM, M-TURBO |
| Intercooler | one, front left, upright behind the bumper, own air duct; removed downwards | V | M-CAC, M-CACR; the text puts its hose at lock carrier bottom left |
| Charge air pipe | from the cooler up the left side and across the rear of the engine to the intake on the right | V (figures) | M-LOC, M-REM |
| Intake manifold, EGR valve (mechanical, vacuum) | right side; valve at the rear end | V (figures) | M-EGR, M-LOC |
| EGR solenoid N18, flap valve N239 | front right, on longitudinal member | V | M-LOC, M-REM |
| Boost solenoid N75 | on engine, front right | V | M-LOC |
| Glow plugs | left side of head | V (figure) | M-LOC item 17 |
| Oil filter housing | left side of engine | V (figures) | M-NUM, M-REM |
| Dipstick | left side, just ahead of the oil filter | V (figures) | M-NUM, M-LOC |
| Oil filler cap | top of cylinder head cover, towards the rear, right of the centreline | V (figure) | M-LOC |
| Fuel filter | rear left | V | M-FF |
| Air filter box | right side | V (figures) | M-LOC, M-AIRR |
| Coolant expansion tank | rear left | V (figures) | M-LOC, M-REM |
| Power steering reservoir | left, outboard of the ABS unit; dipstick in cap | V (figure; page is not engine-specific) | M-PS |
| Power steering pump | front left, belt driven | V (figures) | M-REM |
| Alternator | front left, high | V (figures) | M-ALT, M-REM |
| AC compressor | front, low, engine-mounted | V | M-REM |
| Battery | plenum chamber behind the engine, near the middle and slightly right | V (figures) | M-LOC, M-REM, M-BAT |
| Electronics box, engine ECU | plenum chamber, left | V | M-LOC |
| Brake servo and fluid reservoir | rear left (LHD) | R / servo V by figure | H-FLUID, M-LOC |

Caution: figure A19-10068 in M-REM shows a round-capped reservoir beside the expansion tank with no label. M-PS shows a differently shaped steering reservoir. Check a photo of a 2004 car before modelling.

---
## 7. Service intervals

| Item | Interval | Status | Source | Note |
|---|---|---|---|---|
| Oil + filter, fixed | 15,000 km or 12 months | R | H-SCHED, H-OILS | Every 7,500 km if sulphur above 0.5 % (H-CAP) |
| Oil + filter, LongLife | up to 2 years, by display | R | H-OILS | km limit for the diesel: U |
| Air filter | 90,000 km | R | H-SCHED | A years limit: U |
| Pollen filter | 30,000 km or 2 years | R | H-SCHED | |
| Fuel filter, 1.9 | 60,000 km | R | H-SCHED | 30,000 km applies to the 2.5 V6 |
| Timing belt, MY2004 on | 120,000 km, tensioner 120,000 km | R | GATES, Audi A4 table | AVB/AVF/AWX named |
| Timing belt, MY2001-2003 | 90,000 km, tensioner 90,000 km | R | GATES, Audi A4 table | |
| Timing belt, conflict | tensioner 240,000 km | R | GATES, VW Passat table, same codes 2004-05 | Use the A4 line |
| Timing belt check | belt and tensioner every 90,000 km | R | H-SCHED | It gives no replacement interval for the 1.9 |

No interval was found in a readable Audi document. M-AIR and M-FF point to booklet 803/805.

---
## 8. Pages that failed or were discarded
- 404: WM Maintenance pages (engine_oil_draining, engine_oil_renewing_oil_filter under two paths, vehicle_raising, maintenance), WM technical_data_for_engines page for 8E.
- 403, not bypassed: club.autodoc.co.uk, audiownersclub.com, device.report. 406 on direct download: MANN PKW catalogue PDF; MANN product pages were read through the fetch tool.
- Discarded: one search summary said the B6 has a transverse engine. The manual figures show it longitudinal.

---
## 9. Turbocharger, intake manifold, exhaust gas recirculation (quality cycle 1)
Pages of the same workshop manual copy, scope AVB, AVF, AWX (BKE where named). V = stated on the page.

| Item | Value | Status |
|---|---|---|
| Turbocharger to manifold, three nuts | 25 Nm, renew, high-temperature paste | V |
| Turbocharger to front exhaust pipe | 23 Nm, renew nuts | V |
| Bracket at turbocharger / at engine | 20 / 25 Nm (gearbox 012, 01W, multitronic) | V |
| Oil return at turbocharger / at block | 15 / 40 Nm | V |
| Oil supply bracket | 10 Nm | V |
| Intake manifold | 25 Nm, renew gasket and self-locking nuts | V |
| Recirculation pipe | first by hand, then 22 Nm (top) and 25 Nm (bottom) | V |
| Hose clips | 3.5 Nm | V |
| First start | idle for about one minute, do not raise the speed | V |
| Turbocharger type and part number | GT1749V, 717858 | R, shop listing, seen as search extract only |
| Socket sizes, oil quantity for filling, test vacuum | not found | U |

Shapes were read from the exploded views. Free photographs of comparable parts served for surfaces only and are not part of the app.
