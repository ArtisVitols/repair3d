# Sunroof, drains, plenum chamber, pollen filter, water ingress, trims: Audi A4 Avant B6 (8E5), MY2004, 1.9 TDI, LHD

Status: **VERIFIED** = manual page that applies to this car. **REFERENCE_BASED** = secondary or not fully matching source. **UNKNOWN** = not found.

Source base URLs used below:
- `EU` = https://workshop-manuals.com/audi/a4_mk2/ : European manual for 8E (B6 and B7, saloon and Avant). Pages rarely state a model year; week/date splits are quoted where given.
- `EXT` = EU + `body/general_body_repairs_exterior/` ; `INT` = EU + `body/general_body_repairs_interior/`
- `ROOF` = EXT + `sliding_roof/exploded_view_sliding/tilting_sunroof/`
- `US` = https://workshop-manuals.com/audi/a4_quattro_wagon/v6-3.0l_(avk)/ : US manual, **B6 Avant** quattro 3.0 (2002). Right generation and body, other engine/market. Most sunroof pages are shared word for word with the B6/B7 saloon.
- `B8` = https://workshop-manuals.com/audi/a4_mk3/ : NEXT generation (8K). Comparison only.
- "Search extract" = text seen only in a search result; the page itself refused automated access (HTTP 403) and was NOT opened. Weak evidence. Named threads are where the search attributed the text.

Sides: "left/right" = vehicle left/right (driver's side is left on LHD).

## 1. Sunroof

| Item | Value | Status | URL | Note |
|---|---|---|---|---|
| Type | One moving glass panel, slides under the roof skin and tilts, single frame, electric motor, rotary switch | VERIFIED | ROOF ; US `body_and_frame/roof_and_associated_components/sunroof/moonroof/sunroof/moonroof_motor/component_information/locations/` | Solar-panel version also existed (EU pages describe both). Which one this car has: check car |
| Frame shape | One-piece frame: curved front cross member, two long side rails running back past the opening, one cross member behind the opening | VERIFIED | ROOF drawing https://workshop-manuals.com/audi/a4_mk2/images/a4-1080.png ; US drawing Page-2810001.png | Drawing A60-10195 is shared with the B8 saloon chapter; older A60-0045 (US) shows the same layout and is the safer model reference |
| Frame fixing | Nuts at front and front sides, bolts further back on the side rails; both 8 Nm. Start front centre, work rearwards | VERIFIED | ROOF | US page gives nuts 8 Nm only |
| Frame centring | Ø12 mm drill at front right after first nut; Ø10 mm drill in slot at rear left before last bolt | VERIFIED | ROOF ; images a4-1081.png, a4-1082.png | |
| Frame removal route | Saloon: through rear door. **Avant: through tailgate opening** | VERIFIED | ROOF | Only explicit saloon/Avant difference found for the sunroof itself |
| Motor position | Front centre of frame, reached through the interior-light opening in the headliner | VERIFIED | ROOF | |
| Motor bolts | 3 bolts. EU: 4 Nm. US 2002: 3 Nm, T25 combination bolt | VERIFIED (conflict) | ROOF ; US motor `locations/` | Record both |
| Bolts of motor cover/trim | 3.5 Nm (+0.5) | REFERENCE_BASED | US motor `locations/page_9568/`, `page_9569/` | US page |
| Motor removal rule | Only with roof closed (cable drive and motor both at zero) | VERIFIED | ROOF ; US `locations/page_9568/` | |
| Drive | Cable drive, tilt arm with guide pin running in slotted guide | VERIFIED | US `locations/page_9568/` ; ROOF `checking_and_adjusting_zero_position_(slotted_guide)/` | Cable count/route/diameter not given |
| Panel bolts | Torx T25, left and right, 4.5 ± 0.5 Nm | VERIFIED | ROOF `removing_sliding/tilting_sunroof_panel/` ; US `moonroof_panel/component_information/service_and_repair/.../page_9593/` | Number per side not stated in text |
| Glass height, front | 0 to 1 mm BELOW roof; never higher | VERIFIED | ROOF `adjusting_sliding/tilting_sunroof_panel/` ; drawing a4-1093.png | Values are only in the drawing |
| Glass height, rear | 0 to 1 mm ABOVE roof; never lower | VERIFIED | same | |
| Where measured | Where rounded corners meet the straight edges, front and rear | VERIFIED | same | Close from open (not tilted) position first |
| Panel seal | Pressed on panel edge; fit new one starting centre of rear edge, soap solution | VERIFIED | ROOF `renewing_panel_seal/` | |
| Seal preload check | 0.3 mm card should slide through with firm resistance all round | REFERENCE_BASED | US `moonroof_panel/component_information/adjustments/sunroof_glass_panel_adjusting/page_9590/` | US B6 Avant page |
| Sunshade | Sliding headliner panel, glass roof only; 4 springs (front/rear, both sides), countersunk bolts 1.5 Nm | VERIFIED | ROOF `exploded_view_sliding/tilting_sunroof_panel/` | Spring count read from drawing a4-1085.png |
| Side covers of mechanism | From week 27/2002: folding **bellows** instead of upper/lower trim strips | VERIFIED | ROOF `removing_and_installing_bellows_vehicles_from_week_27/2002_onwards/` | An MY2004 car has bellows |
| Wind deflector | Front edge, sprung, two retaining pins in brackets | VERIFIED | ROOF `removing_and_installing_wind_deflector/` | |
| Basic setting (motor zero) | Motor removed but plugged in, switch to "closed", motor runs to zero and stops, refit with roof closed | VERIFIED | ROOF `adjusting_zero_position_(motor)/` ; US `locations/page_9567/` | B8 adds a separate motor adaption; not in the 8E text |
| Zero check of guide | Guide pin in tilt arm centred on mark on slotted guide | VERIFIED | ROOF `checking_and_adjusting_zero_position_(slotted_guide)/` | |
| Switch E8 | In front interior light; 1.5 Nm | VERIFIED | EU `vehicle_electrics/electrical_system/lights_lamps_switches_inside_anti-theft_system/switches/removing_and_installing__sunroof_switch_e8/` | |
| Emergency closing | Exact procedure, socket size, key storage: not confirmed for B6 | UNKNOWN | - | Search extract: a poster found a hex crank in the fuse panel (audizine thread 707130, page not opened, car not confirmed). A8 2008 manual uses a crank behind the light lens: other car |
| Travel, opening size, tilt height, glass thickness | not found | UNKNOWN | - | Do not label dimensions |

## 2. Sunroof water drains

**The sources conflict on the rear outlets, and no source draws the Avant.**

| Item | Value | Status | URL | Note |
|---|---|---|---|---|
| Number | 4: two front, two rear | VERIFIED | EXT `sliding_roof/water_drain_hoses/removing_and_installing_water_drain_hoses/` ; US `.../moonroof_drain/component_information/service_and_repair/` | |
| Front route | Clipped along A-pillars | VERIFIED | same two | |
| Front outlet | Between door and A-pillar, via grommet in the A-pillar | VERIFIED | same two | Exit is in the door gap, not under the car. Both sources agree |
| Rear route | Down the **C-pillars** | VERIFIED | same two | Not the D-pillar. Text not body-specific, but the US page is filed for the B6 Avant |
| Rear outlet, source A | At the sides **behind the bumper cover**; bumper cover must come off to clean | VERIFIED text, body not stated | US drain page (also filed for B6 and B7 saloon and Avant) | Its drawing A60-0082 (Page-2814001.png) shows **saloons**, and there the rear hose ends at the front/top of the rear wheel arch, not at the bumper |
| Rear outlet, source B | At the side **beneath the wheel housing liner**, grommet reached by loosening the front part of the rear liner | REFERENCE_BASED | EU drain page | Drawing (a4-1099.png) is a **B8 saloon**, and is the same file (identical checksum) as in the B8 manual; text also matches the B8 saloon page almost word for word |
| Rear outlet, B8 Avant | Also beneath the wheel housing liner | REFERENCE_BASED | B8 `body/general_body_repairs_exterior/sliding_roof/water_drain_hoses/water_drain_hoses_(avant)/` | Other generation |
| Rear outlet, owners | Top of rear wheel well / water leaves via wheel well on Avants | REFERENCE_BASED (weak) | Search extracts, audizine 702118 (title "03 A4 Avant Sunroof Drain Leak Question") and 409620 | Pages not opened; which post said it is not certain |
| Rear outlet, exact for B6 Avant | **Not settled.** | UNKNOWN | - | Wheel arch has more support (source B, drawing in A, B8 Avant, owners). If shown, mark it "reference based" |
| Hose end at frame | Grommet pushed onto frame stub to the stop | VERIFIED | EU drain page, a4-1100.png | |
| Lower ends | Grommets at A-pillar and C-pillar | VERIFIED (front) / REFERENCE_BASED (rear) | EU drain page | No end valve mentioned; "no valve" is not proven |
| Hose diameter, length, part numbers | not found | UNKNOWN | - | Tool length below hints at length only |
| Cleaning tool, old | Self-made from a speedometer inner cable, about 2300 mm | VERIFIED | US drain page | |
| Cleaning tool, new | VAS 6620 cleaning and insertion aid (long thin flexible cable) | VERIFIED | EXT `sliding_roof/water_drain_hoses/` | |
| Direction | Front: from sunroof opening downwards. Rear: from the lower end upwards | VERIFIED | both drain pages | Both agree |
| Compressed air | Not mentioned, neither recommended nor warned against | UNKNOWN | - | Forums suggest it; no B6 factory warning found |

## 3. Plenum chamber

| Item | Value | Status | URL | Note |
|---|---|---|---|---|
| Cover | Plastic cover with grilles, battery panel and round opening for brake fluid reservoir; removed towards the front after pulling the rubber seal | VERIFIED | EXT `body_front/body_front/removing_and_installing_cowl_panel_trim/` ; EU `vehicle_electrics/electrical_system/starter-current_supply-cc/battery/removing_and_installing_battery_in_engine_compartment/` ; images a4-945.png, a4-19574.png | No screws mentioned |
| Cowl panel trim | Separate part under windscreen; wiper arms off, locking elements out, pull from windscreen strip | VERIFIED | same cowl page ; EU `.../relay_carriers_fuse_carriers/removing_and_installing_plenum_chamber_electronics_box/` | Soap solution so it does not tear. Not needed for filter or battery |
| Battery position | In plenum chamber, about the middle, under the battery panel of the cover | VERIFIED | battery page | "Middle" read from drawings. A luggage-compartment battery page also exists; which cars is not stated |
| Battery terminals | Earth towards vehicle right, positive towards vehicle left | VERIFIED (read from drawing) | a4-19575.png | Drawing seen from front of car |
| Battery torques | Retainer bolt 12 Nm; terminal clamps 7.5 Nm | VERIFIED | battery page | Retainer at front, lug at rear of tray; central vent hose |
| Electronics box | In plenum chamber, holds engine control unit; 3 Nm to body | VERIFIED | electronics box page | Drawings suggest driver's side (left): inference |
| Pollen filter | Right side (passenger, LHD) | VERIFIED | see topic 4 | |
| Brake servo / fluid reservoir | Left side on LHD | REFERENCE_BASED | a4-19574.png | From drawing: opening on vehicle left |
| Drain openings | Two: one under the battery, one under the brake servo | REFERENCE_BASED (weak) | Search extract, https://audizine.com/threads/be-sure-to-check-your-plenum-drains.929260/ | Poster names the B6. One German forum extract says 3 (motor-talk, generation not confirmed): conflict |
| Valves | Rubber flap valves; let water out, keep engine fumes out | REFERENCE_BASED (weak) | same extract | Owners remove or shorten them; forum advice, not Audi |
| Servo-side access | Through the gap between intake and brake reservoir | REFERENCE_BASED (weak) | same extract | |
| 8E factory page for drains | Not found in the EU or US indexes | UNKNOWN | - | |
| Later-model factory text | Two valve sockets, left and right, clipped in from above; blocked by leaves/needles, can freeze; rising water enters the A/C intake; clean with flexible gripper, then rinse; valve must not be gummed up and must close | REFERENCE_BASED | B8 `heating_ventilation_air_conditioning_system/air_conditioning/air_conditioner/components_for_control_and_regulation_of_air_conditioner_not_located_in_passenger_compartment/removing/installing_checking_and_cleaning_plenum_chamber_water_drain/` | Written for A5/A4 B8. Do not present as B6 |
| Symptoms | Wet footwells, water in heater intake, servo corrosion/failure, wet electronics | REFERENCE_BASED (weak) | Search extracts: https://repairpal.com/rainwater-may-accumulate-in-plenum-tray-due-to-clogged-drains-182 ; audiworld 2380021 ; motor-talk t4663595 | Pages refused access |
| US recall/campaign on plenum drains | Mentioned by B6 owners; no official document found | UNKNOWN | audiworld 2380021 (extract) | Do not claim a recall |
| Convenience control unit J393 | In electronics box in driver's footwell, under floor covering | VERIFIED | EU `vehicle_electrics/electrical_system/wiring/relay_carriers_fuse_carriers/removing_and_installing__convenience_system_central_control_unit_j393/` | So a wet driver's footwell can reach it (inference). A different box from the plenum one |

## 4. Pollen filter

| Item | Value | Status | URL | Note |
|---|---|---|---|---|
| Location | Right side, beneath plenum chamber cover | VERIFIED | EU `heating_ventilation_air_conditioning_system/air_conditioning/air_conditioner/components_for_control_and_regulation_of_air_conditioner/removing_and_installing_dust_and_pollen_filter/` | NOT behind the glovebox |
| Filter housing cover | Clipped at two fasteners, comes off to the front | VERIFIED | same ; a4-21346.png | No screws |
| Airflow | Arrow on filter edge must match flow; drawn pointing **down** | VERIFIED | same | Direction read from drawing |
| Leak relation | If both clips are not engaged, water runs onto the filter and into the A/C unit | VERIFIED | same | Factory statement |
| Carbon version | Fitted with air quality sensor G238; may be fitted to any car | VERIFIED | EU `.../dust_and_pollen_filter_with_activated_charcoal_filter_element/` | |
| Size | about 300 x 204 x 30 mm (31 mm in one listing) | REFERENCE_BASED | Search extracts: https://spareto.com/products/mann-filter-filter-interior-air/cu-3037 ; https://www.napaonline.com/en/p/MANCU3037 | MANN CU 3037 / carbon CUK 3037. MANN's own sheet not seen |
| OE number | 8E0 819 439 (4B0 819 439 C also listed) | REFERENCE_BASED | Search extract, carid.com CUK 3037 | Check by VIN |
| Interval, Audi | Manual only refers to the maintenance booklet | UNKNOWN | filter page | |
| Interval, third party | 2 years / 30,000 km | REFERENCE_BASED | Search extract, https://club.autodoc.co.uk/manuals/how-to-change-pollen-filter-on-audi-a4-b6-replacement-guide-10984 | Parts seller |

## 5. Other water ingress paths

| Path | What is published | Status | URL | Reliability |
|---|---|---|---|---|
| Pollen filter cover not clipped | Water into A/C unit | VERIFIED | topic 4 | High (factory) |
| A/C condensate drain | Hose twisted/crushed, valve gummed with wax or underseal, mat touching valve | VERIFIED | EU `.../components_for_control_and_regulation_of_air_conditioner/checking_condensate_drain/` | High; factory check list for a damp cabin |
| Rear drain hose blocked/leaking | Water behind amplifier into spare wheel well, right rear | REFERENCE_BASED (weak) | Search extract, audizine 702118 | Single owner |
| Rear light (up to 10.2004, Avant) | Seal: retainer to be renewed if seal damaged, O-ring if damaged; nut 12 Nm, bolt 6 Nm | VERIFIED (parts only) | EU `.../lights_lamps_switches_outside/rear_lights_vehicles_up_to_10.2004/rear_light_(avant)_exploded_view/` | Page does not say it is a known leak. German owner reports exist, generation not confirmed |
| Roof rail | Sealing elements with bonded seals must sit correctly; nuts 18 Nm | VERIFIED (parts only) | EXT `exterior_equipment/roof_rail/removing_and_installing_roof_rail/` | Potential path, not a documented known leak |
| Tailgate seal | Fit starting at the bottom corners | VERIFIED (fitting only) | EXT `bonnet_flaps_cab_central_locking/rear_lid_avant/removing_and_installing_seal_for_rear_lid/` | No published B6 Avant leak found |
| Door inner carrier/membrane | Leak reports found are for SEAT/Passat | REFERENCE_BASED (other cars) | Search extract, https://www.seatcupra.net/forums/threads/water-leak-into-footwell-dodgy-seal-info-and-diy-repair-guide-image-links-dead.330176 | Low for B6 |
| Roof aerial | nothing found | UNKNOWN | - | |

US bulletins checked: "Moisture in footwell" (2009+ A4 B8 and others) and sunroof leak bulletins (Q5, Q3, e-tron) do **not** cover the B6.

## 6. Headliner and pillar trims (Avant)

| Item | Value | Status | URL |
|---|---|---|---|
| Front hoses covered by | A-pillar trim top and bottom | VERIFIED | EU drain page |
| Rear hoses covered by | C-pillar trim, plus D-pillar trim and rear headliner to reach the upper end | REFERENCE_BASED (page has the B8 drawing) | EU drain page |
| A-pillar top | 2 bolts 4 Nm, 3 clips; bolt behind airbag label at B-pillar end; tucks under B-pillar trim | VERIFIED | INT `trim_noise_insulation/trim_panels/removing_and_installing_a-pillar_trim_(top)/` |
| A-pillar bottom | 2 + 2 clips, 1 hook; intermediate piece first | VERIFIED | INT `.../trim_panels/removing_and_installing_a-pillar_trim_(bottom)/` |
| C-pillar, Avant | 2 bolts 3.5 Nm + spring clip; needs side padding, luggage side trim, cover over rear door, belt guide off; rear curtain airbag bolts loosened | VERIFIED | INT `trim_noise_insulation/trim_panels_avant/removing_and_installing_c-pillar_trim/` |
| D-pillar, Avant | Bolt 9 Nm behind sliding plate of load-guard lug; clips from top down; trim over side window 2 bolts 3.5 Nm | VERIFIED | INT `.../trim_panels_avant/removing_and_installing_d-pillar_trim/` |
| Roof end trim, Avant | 4 spring clips | VERIFIED | INT `.../trim_panels_avant/removing_and_installing_roof_end_trim/` |
| Cover over rear door, Avant | Bolts 3.5 Nm, one 9 Nm, 1 spring clip | VERIFIED | INT `.../trim_panels_avant/removing_and_installing_cover_above_rear_door/` |
| Headliner, Avant | 16 spring clips round sunroof opening; second mechanic; out through tailgate | VERIFIED | INT `trim_noise_insulation/roof_trim_(avant)/removing_and_installing_moulded_headliner/` |
| Sun visor / grab handle bolts | 4 Nm / 3.5 Nm; renew, clean threads | VERIFIED | INT `.../roof_trim_(avant)/removing_and_installing_sun_visor/`, `.../removing_and_installing_roof_grab_handle/` |
| Rear wheel housing liner | Wheel off; screws 1.5 Nm; one extra bolt on right side only; out downwards | VERIFIED | EXT `exterior_equipment/wheel_housing_liners/exploded_view_wheel_housing_liner_(rear)/` |
| Curtain airbag | Runs along roof edge from A- to D-pillar behind these trims; two versions; bolts 3.5 Nm, always new | VERIFIED | INT `passenger_protection/servicing_curtain_airbags/removing_and_installing_curtain_airbag_(avant)/` |
| Airbag rules | Qualified staff only; disconnect battery earth with ignition ON, cover terminal, wait 10 s; nobody in car on reconnection; no test lamp/ohmmeter; discharge static; do not twist, pull or clamp the bag; damaged pillar trims are renewed, not repaired | VERIFIED | INT `passenger_protection/safety_regulations_and_test_methods_for_pyrotechnic_electrical_and_mechanical_components_of_the_restraint_system/general_safety_regulations/` and `.../additional_safety_regulations_for_curtain_airbags/` |

## Work orders (paraphrased)

**W1 Clean front drains** (both drain pages)
1. Open sunroof fully.
2. Feed VAS 6620 or the about 2300 mm speedometer cable into the front drain from the roof opening.
3. Check that water leaves between door and A-pillar (the water test itself is a suggestion, not from the manual).

**W2 Clean rear drains** (outlet conflict, see topic 2)
1. Source A (US): remove rear bumper cover. Source B (EU, B8 drawing): remove rear wheel, loosen front part of rear liner and push aside.
2. Clean from the lower hose end upwards.
3. Refit; liner screws 1.5 Nm.

**W3 Replace front hose** (EU drain page)
1. Remove A-pillar trims top and bottom, sun visors, front interior light, front grab handles; lower front of headliner.
2. Pull hose off frame, release A-pillar grommet, pull hose out downwards.
3. Feed new hose in from the bottom up; press in grommet; push onto frame stub to the stop; clip to pillar.

**W4 Remove glass panel** (ROOF `removing_sliding/tilting_sunroof_panel/`, bellows page)
1. Tilt roof; push sliding headliner fully back.
2. Detach bellows from glass and frame, starting at the top.
3. Remove T25 bolts left and right; lift panel out upwards.
4. Refit at 4.5 ± 0.5 Nm; close from the open position; set height front 0/-1 mm, rear 0/+1 mm.

**W5 Motor and zero position** (ROOF `adjusting_zero_position_(motor)/`)
1. Close roof; remove interior light; unplug; remove 3 bolts; take motor out.
2. Plug motor in loose; switch to "closed"; it runs to zero and stops.
3. Fit with roof closed; 4 Nm (EU) or 3 Nm (US).

**W6 Wind deflector** (ROOF): open fully; press out of bracket; take out rearwards. Refit: spring on pin and in groove, stop under roof edge, one pin in, then press the other side inwards until it engages.

**W7 Pollen filter** (filter page)
1. Pull off plenum rubber seal; remove plenum cover to the front.
2. Release 2 clips; take filter cover off to the front.
3. Take filter out; fit new one with the arrow in flow direction.
4. Engage BOTH clips; refit cover and seal.

**W8 Battery out, for access to plenum floor** (battery page)
1. Ignition off, key out. Seal and plenum cover off.
2. Earth clamp first, then positive.
3. Loosen retainer bolt; unplug vent hose; lift battery out.
4. Refit: rear lug in base recess; retainer 12 Nm; positive first, then earth, 7.5 Nm; vent hose on.
Drain cleaning itself: no B6 factory steps found.

**W9 Headliner, Avant** (headliner page): visors and centre bracket > A-pillar top trims > roof end trim > D-pillar trims > trims over rear doors > make-up lights > front light > motor plug > mirror plug > fold seats > 16 clips at opening > lower front, release rear clip, lower rear (two people) > separate wiring > out through tailgate.

## Not found
- A drawing or text that shows the rear drain outlets specifically on the B6 Avant (sources conflict).
- Hose diameter, length, part numbers; whether the lower ends have valves.
- B6 factory page on plenum drains: number, exact position, valve part number, cleaning steps.
- Emergency closing procedure, key size and storage place for the B6.
- Audi's own pollen filter interval (booklet not available).
- Sunroof opening size, travel, tilt height; cable details.
- Any official recall or bulletin on B6 plenum drains.
- Documented B6 Avant leaks at door carrier, rear light, tailgate, aerial or roof rail.

Refused automated access (403), not bypassed: audizine, audiworld, motor-talk, carwiki, repairpal, honestjohn, audiownersclub, autodoc club. iFixit's B6 page opened but has nothing on these topics. No Webasto document was searched for specifically.
