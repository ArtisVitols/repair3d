import type { SourceReference } from '../../../../types'

const FACTS = 'Consulted for facts only; no text, drawing or image from this source is reproduced.'
const WM = 'https://workshop-manuals.com/audi/a4_mk2/'
const MECH = 'power_unit/4-cylinder_tdi_unit_injector_engine_(1.9_ltr.;_2.0_ltr._2-valve)_mechanics/', LUB = `${MECH}engine_lubrication/`, BELT = `${MECH}enginecrankshaft_group_pistons/poly_v-belt_drive_vehicles_from_06.2003_onwards/`
const INJ = 'power_unit/4-cylinder_tdi_injection_and_glow_plug_system_(1.9_ltr.;_2.0_ltr._unit_injector_2_valve)/fuel_preparation_system_diesel_injection/servicing_diesel_direct_injection_system/'
const TURBO = `${MECH}exhaust_turbocharger_g-charger/charge_air_system_with_turbocharger/`, EGR = `${MECH}exhaust_system/exhaust_gas_recirculation_system_(engine_codes_avb_avf_and_awx)/`
const FUEL = 'power_unit/fuel_supply_system_diesel_engines/fuel_supply_gas_operation/'
const BR = 'brake_system/brake_brake_mechanics/', HYD = 'brake_system/brakes_hydraulics_regulator_servo/'
const ST = 'running_gear_front-wheel_drive_and_four-wheel_drive/steering/', EXT = 'body/general_body_repairs_exterior/', INT = 'body/general_body_repairs_interior/'
const RS = 'running_gear_front-wheel_drive_and_four-wheel_drive/rear_suspension_drive_shaft/', RL = `${RS}layout_of_rear_suspension_components/`
const out: Record<string, SourceReference> = {}
const wm = (id: string, title: string, path: string, note: string) => { out[`wm_${id}`] = { id: `wm_${id}`, title: `A4 Mk2 workshop manual: ${title}`, url: WM + path, note, license: FACTS } }
const web = (id: string, title: string, url: string, note: string) => { out[id] = { id, title, url, note, license: FACTS } }

// engine
wm('oilfilter', 'oil filter bracket with engine oil cooler', `${LUB}oil_filter_bracket_with_engine_oil_cooler/oil_filter_bracket_with_engine_oil_cooler_exploded_view/`, 'Filter cap 25 Nm, both O-rings renewed. Covers the 1.9 l unit injector engine.')
wm('sump', 'sump and oil pump (AVB, AVF, AWX, BKE, BRB)', `${LUB}sump_oil_pump_engine_codes_avb_avf_awx_bke_brb/sump_oil_pump_exploded_view/`, 'Drain plug 30 Nm with a new seal.')
wm('oilpressure', 'checking oil pressure and oil pressure switch', `${LUB}oil_filter_bracket_with_engine_oil_cooler/checking_oil_pressure_and_oil_pressure_switch/`, 'At least 0.8 bar at idle and 2.0 bar at 2000 rpm, oil at 80 °C.')
wm('bay', 'overview of fitting locations', `${INJ}overview_of_fitting_locations/`, 'Engine cover fixings and positions of parts in the engine bay.')
wm('turbo', 'removing and installing turbocharger (AVB, AVF, AWX, BKE)', `${TURBO}removing_and_installing_turbocharger-_engine_codes_avb_avf_awx_and_bke/`, 'Order of work, torques, filling with oil, first start.')
wm('turboview', 'turbocharger, exploded view', `${TURBO}turbocharger_exploded_view/`, 'Parts of the turbocharger, oil pipes, intake hose and their torques.')
wm('manifold', 'removing and installing intake manifold (AVB, AVF, AWX)', `${INJ}removing_and_installing_intake_manifold_-_engine_codes_avb_avf_and_awx/`, 'Order of work and torques.')
wm('manifoldview', 'intake manifold, exploded view (AVB, AVF, AWX)', `${INJ}intake_manifold_exploded_view_of_components_engine_codes_avb_avf_and_awx/`, 'Recirculation valve, connecting pipe, flap, gaskets.')
wm('egrcheck', 'checking the mechanical recirculation valve', `${EGR}checking_mechanical_exhaust_gas_recirculation_valve/`, 'Check with a hand vacuum pump.')
wm('egrhoses', 'hose connection diagram for exhaust gas recirculation', `${EGR}hose_connection_diagram_for_exhaust_gas_recirculation/`, 'Valves N18, N75 and N239, reservoir and non-return valve.')
wm('exhaustmanifold', 'exhaust manifold, exploded view', `${MECH}exhaust_system/exhaust_manifold/exhaust_manifold_exploded_view/`, 'Studs, gasket and heat shield.')
web('engine_listing', 'Shop listing of a turbocharger for the 1.9 TDI 96 kW', 'https://www.manomano.co.uk/p/gt1749v-vgt-turbo-for-audi-a6-20-tdi-c6-turbo-a4-quattro-19tdi-130hp-96kw-76210568', 'Seen only as a search extract. Names type and number; not an Audi document.')
wm('rearspring', 'removing and installing coil spring (rear)', `${RS}coil_spring_(rear)/removing_and_installing_coil_spring/`, 'Spring compressor, four coils, position of the seats and marks.')
wm('reardamper', 'removing and installing shock absorber (rear)', `${RS}shock_absorber/removing_and_installing_shock_absorber/`, 'Order of work and position of the lower mounting.')
wm('damperparts', 'servicing shock absorber (rear)', `${RS}shock_absorber/servicing_shock_absorber/`, 'Mounting, bump stop, boot and nut.')
wm('trackrod', 'removing and installing track rod (rear)', `${RS}track_rod/removing_and_installing_track_rod/`, 'Order of work, first tightening to 20 Nm, wheel alignment.')
wm('couplingrod', 'removing and installing coupling rod for anti-roll bar (rear)', `${RS}anti-roll_bar/removing_and_installing_coupling_rod_for_anti-roll_bar/`, 'Order of work.')
wm('rearlinks', 'trapezium link, transverse link, track rod', `${RL}part_iii_trapezium_link_transverse_link_track_rod/`, 'Exploded view with torques.')
wm('rearhub', 'hub carrier, front-wheel drive', `${RL}part_iv_hub_carrier_front-wheel_drive/`, 'Exploded view of wheel carrier, wheel bearing unit and shock absorber with torques.')
wm('rearbar', 'anti-roll bar (rear)', `${RL}part_vi_anti-roll_bar/`, 'Exploded view with torques.')
wm('rearframe', 'subframe, front-wheel drive', `${RL}part_i_subframe_front-wheel_drive/`, 'Exploded view with torques.')
wm('unladen', 'lifting suspension to unladen position', `${RL}lifting_suspension_to_unladen_position/`, 'Why rubber bushes are tightened at normal height, and how to measure it.')
wm('tray', 'removing engine (noise insulation)', `${MECH}engine_assycylinder_blockcrankcase/removing_engine/`, 'Fasteners of the noise insulation below the engine.')
wm('airfilter', 'removing and installing air filter element', `${INJ}removing_and_installing_air_filter_element/`, 'Order of work, 1.5 Nm, cleaning of housing and drain hole.')
wm('airbox', 'air cleaner, exploded view', `${INJ}air_cleaner_exploded_view/`, 'Parts of the air filter housing.')
wm('fuelfilter', 'fuel filter on vehicles with 1.9 l engine', `${FUEL}servicing_fuel_filter/fuel_filter_on_vehicles_with_1.9_ltr._4-cylinder_engine_exploded_view_of_components/`, 'Regulating valve, O-rings, hoses and switching temperatures. The filter must be filled with diesel before fitting.')
wm('fuelbleed', 'bleeding the fuel system', `${FUEL}bleeding_fuel_system/vehicles_with_4-cylinder_or_2.7_ltr.;_3.0_ltr._6-cylinder_engine/`, 'The system bleeds itself while the starter turns.')
wm('tandem', 'removing and installing tandem pump', `${FUEL}servicing_tandem_pump_vehicles_with_4-cylinder_engine/removing_and_installing_tandem_pump_vehicles_with_1.9_ltr._and_2.0_ltr._2v_engine/`, 'Warnings about hot fuel under pressure; colours of the fuel hoses.')
wm('enginedata', 'engine data', `${MECH}technical_data/engine_data/`, 'Power and torque of AVF and AWX.')
wm('pollen', 'removing and installing dust and pollen filter', 'heating_ventilation_air_conditioning_system/air_conditioning/air_conditioner/components_for_control_and_regulation_of_air_conditioner/removing_and_installing_dust_and_pollen_filter/', 'Two clips, direction of flow. Water runs onto the filter if a clip is not engaged.')
wm('battery', 'removing and installing battery in engine compartment', 'vehicle_electrics/electrical_system/starter-current_supply-cc/battery/removing_and_installing_battery_in_engine_compartment/', 'Plenum cover, battery retainer 12 Nm, terminal clamps 7.5 Nm.')
// brakes
wm('brakedata', 'brakes, technical data', 'brake_system/technical_data/technical_data/brakes/', 'PR codes, disc sizes and wear limits for the whole 8E range.')
wm('fn3', 'front brakes FN 3', `${BR}front_brakes_fn3/servicing_front_brakes/`, 'Parts, torques, grease.')
wm('fn3pads', 'front brakes FN 3, removing and installing pads', `${BR}front_brakes_fn3/removing_and_installing_brake_pads/`, 'Order of work.')
wm('c38', 'rear brakes C38', `${BR}rear_brakes_c38/servicing_brake_calipers/`, 'Parts, torques, bolts that must be renewed.')
wm('c38pads', 'rear brakes C38, removing and installing pads', `${BR}rear_brakes_c38/removing_and_installing_brake_pads/`, 'Order of work; the piston is screwed in clockwise.')
wm('fn3caliper', 'servicing front caliper FN 3', `${HYD}brake_caliper_fn3/servicing_brake_calipers/`, 'New calipers are supplied filled and bled. Bleed valve 10 Nm.')
wm('rearpiston', 'piston of the rear caliper', `${HYD}rear_brake_caliper/removing_and_installing_piston_for_rear_brake_caliper/`, 'Pre-bleeding the rear caliper.')
wm('braketorque', 'brake hoses and lines, tightening torques', `${HYD}brake_hoses_and_brake_lines/tightening_torques/`, 'Table of torques. Differs from the exploded views in two places.')
wm('bleed', 'bleeding sequence for vehicles with ESP', `${HYD}bleeding_brake_system/bleeding_sequence_for_vehicles_with_electronic_stabilisation_program_(esp)/`, 'Front left, front right, rear left, rear right; at least 2 bar.')
wm('bleedgeneral', 'bleeding the brake system', `${HYD}bleeding_brake_system/`, 'New DOT 4 fluid; road test with one ABS stop.')
wm('leaktest', 'high-pressure and low-pressure tests', `${HYD}pressurised_leak_test/high-pressure_and_low-pressure_tests/`, 'Leak test after the hydraulics were opened.')
wm('servo', 'brake servo and master cylinder', `${HYD}tandem_brake_servo/brake_master_cylinder_for_lhd_vehicles_exploded_view_of_components/`, 'Layout of servo, master cylinder and reservoir; function check of the servo.')
wm('handbrake', 'adjusting the handbrake', `${BR}removing_and_installing_handbrake_lever_with_undertray/adjusting_handbrake/`, 'Clearance 1.5 mm; self-adjusting mechanism with two hooks.')
wm('cables', 'handbrake cables, front-wheel drive', `${BR}removing_and_installing_handbrake_cables_front-wheel_drive_vehicles/`, 'Routing, clips and order of work.')
wm('lever', 'handbrake lever', `${BR}removing_and_installing_handbrake_lever/`, 'Resetting the self-adjusting mechanism.')
wm('wheelbolts', 'tightening torques for wheel bolts', 'wheels_and_tyres/wheels_tyres._axle_align/tightening_torques_for_wheel_bolts/', '120 Nm for the 8E.')
wm('wheels', 'fitting wheels', 'wheels_and_tyres/wheels_tyres._axle_align/fitting_wheels/tyres/tyre_pressure_monitor/instructions_for_changing/fitting_wheels/', 'By hand, crosswise to about 30 Nm, final torque on the ground.')
wm('absfront', 'speed sensor on front axle', 'brake_system/abs_adr_tcs_edl_esp/removing_and_installing_parts_of_abs_system_on_front_axle/removing_and_installing_speed_sensor_on_front_axle/', 'Cable clearance over the full steering range.')
// steering
wm('belt', 'poly V-belt drive from 06.2003', `${BELT}poly_v-belt_drive_for_power_steering_pump_alternator_and_air_conditioner_compressor_exploded_view/`, 'One belt drives alternator, steering pump and A/C compressor. Pulley and pump bolts 23 Nm.')
wm('beltoff', 'removing and installing poly V-belt from 06.2003', `${BELT}removing_and_installing_poly_v-belt/`, 'Order of work, direction of rotation.')
wm('pslevel', 'checking fluid level of power steering', `${ST}checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/checking_fluid_level_of_power_steering/`, 'Level cold and hot.')
wm('psbleed', 'bleeding the steering system', `${ST}checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/bleeding_steering_system_after_repairs/`, 'Two different procedures: after a new rack, and after other parts.')
wm('psleak', 'checking the steering system for leaks', `${ST}checking_fluid_level_bleeding_steering_system_and_checking_for_leaks/checking_steering_system_for_leaks/`, 'Full lock for ten seconds at most.')
wm('pspipes', 'steering pump, reservoir and pipes', `${ST}power_steering_pump_reservoir_and_hydraulic_pipes_exploded_view/exploded_view_for_vehicles_with_4-cyl._engine_6-cyl._petrol_engine_(fsi)_and_6-cyl._diesel_engine/`, 'Hydraulic layout and torques.')
wm('pspump', 'removing and installing the steering pump', `${ST}removing_and_installing_power_steering_pump/removing_and_installing_power_steering_pump_(vehicles_with_4-cyl._engine)/`, 'Order of work, filling a new pump.')
wm('pspressure', 'delivery pressure of the steering pump', `${ST}checking_delivery_pressure_of_power_steering_pump/vehicles_with_4-cyl.engine_6-cyl.petrol_engine_(fsi)_and_6-cyl.diesel_engine/`, '110 to 120 bar at idle for the four-cylinder diesel.')
wm('rack', 'power steering box, exploded view', `${ST}power_steering_box/power_steering_box_exploded_view/`, 'Fixings and torques of the rack.')
wm('rackoff', 'removing and installing the power steering box (LHD)', `${ST}power_steering_box/removing_and_installing_power_steering_box_(lhd_vehicles)/`, 'Order of work.')
wm('alignment', 'wheel alignment specifications', 'running_gear_front-wheel_drive_and_four-wheel_drive/wheels_tyres._axle_align/wheel_alignment/wheel_alignment_specifications/', 'Largest wheel angle 38°, toe-out on turns.')
// body
wm('drains', 'sunroof water drain hoses', `${EXT}sliding_roof/water_drain_hoses/removing_and_installing_water_drain_hoses/`, 'Four hoses, front along the A-pillars, rear along the C-pillars. Its drawing shows another model.')
wm('sunroof', 'sliding/tilting sunroof', `${EXT}sliding_roof/exploded_view_sliding/tilting_sunroof/`, 'Layout, panel height, torques.')
wm('headliner', 'moulded headliner (Avant)', `${INT}trim_noise_insulation/roof_trim_(avant)/removing_and_installing_moulded_headliner/`, 'Order of removal.')
wm('curtain', 'curtain airbag (Avant)', `${INT}passenger_protection/servicing_curtain_airbags/removing_and_installing_curtain_airbag_(avant)/`, 'The airbag runs behind the roof edge trims.')
wm('liner', 'rear wheel housing liner', `${EXT}exterior_equipment/wheel_housing_liners/exploded_view_wheel_housing_liner_(rear)/`, 'Screws 1.5 Nm.')
wm('condensate', 'checking the condensation drain', 'heating_ventilation_air_conditioning_system/air_conditioning/air_conditioner/components_for_control_and_regulation_of_air_conditioner/checking_condensate_drain/', 'Factory check for a damp cabin.')
// secondary
web('hb_oil', 'A4 B6 handbook (translated): oil and filter', 'https://www.audimanual.ru/en/A4/B6/main/maintenance/zamena-dvigatelnogo-masla-i-maslyanogo-filtra', 'Order of an oil change. Independent translation, not an Audi page.')
web('hb_data', 'A4 B6 handbook (translated): capacities', 'https://www.audimanual.ru/en/A4/B6/main/maintenance/specifikacii-uzlov-i-zapravochnye-obemy', 'Oil quantity and approvals.')
web('hb_plan', 'A4 B6 handbook (translated): service schedule', 'https://www.audimanual.ru/en/A4/B6/main/maintenance/grafik-tekuschego-obsluzhivaniya', 'Service intervals.')
web('hb_oils', 'A4 B6 handbook (translated): engine oils', 'https://www.audimanual.ru/en/A4/B6/power/lubrication/primenyaemye-dvigatelnye-masla-rashod-masla', 'LongLife interval, oil consumption.')
web('hb_level', 'A4 B6 handbook (translated): fluid levels', 'https://www.audimanual.ru/en/A4/B6/main/maintenance/proverka-urovney-zhidkostey-kontrol-utechek', 'Reading the dipstick.')
web('hb_jack', 'A4 B6 handbook (translated): jacking', 'https://www.audimanual.ru/en/A4/B6/main/description/poddomkrachivanie-i-buksirovka', 'Lifting points at the sill reinforcement.')
web('garagewiki', 'garage.wiki: A4 B6 oil capacity', 'https://garage.wiki/audi/a4/b6-type-8e2/2001/engine-oil-capacity.html', 'Lists 3.6 l for AVF and AWX.')
web('skoda_oil', 'Škoda: oil standards', 'https://www.skoda-auto.com/other/oils-standards', 'VW 505 01 covers unit injector diesels, 505 00 does not.')
web('mann_oil', 'MANN-FILTER HU 726/2 x', 'https://www.mann-filter.com/ca-en/catalog/search-results/product.html/hu726/2x_mann-filter.html', 'Element for VW 1.9 TDI engines. The page does not name the A4.')
web('mann_fuel', 'MANN-FILTER WK 853/3 x', 'https://www.mann-filter.com/mea-en/catalogue/search-results/product.html/wk853/3x_mann-filter.html', 'Lists the A4 8E with AVF and AWX, 11/2000 to 12/2004.')
web('gates', 'Gates bulletin 020: VAG timing belt intervals', 'https://www.techtips.ie/Gates/vag-timing-system-replacement-intervals.pdf', '120,000 km for the A4 from model year 2004.')
web('brembo', 'Brembo catalogue: A4 B6 1.9 TDI', 'https://www.bremboparts.com/africa/en/catalogue/audi-a4-b6-8e2-1-9-tdi/000015511-1', 'PR codes listed for the 96 kW diesel. The page is for the saloon.')
web('brembo_bed', 'Brembo: bedding in', 'https://bremboparts.com/africa/en/support/maintenance/indications-and-bedding-in-90374', 'General advice, about 300 km.')
web('goauto', 'GoAuto: A4 launch review 2001', 'https://goauto.com.au/car-reviews/audi/a4/2-0-sedan/2001-10-25/37488.html', '2.9 turns of the steering wheel, ratio 16.3 : 1. Saloon, not an Audi page.')
web('audizine_plenum', 'Audizine: plenum drains', 'https://audizine.com/threads/be-sure-to-check-your-plenum-drains.929260/', 'Owner report read only as a search extract: two drains with rubber valves.')
web('us_drain', 'US workshop manual, A4 B6 Avant: sunroof drains', 'https://workshop-manuals.com/audi/a4_quattro_wagon/v6-3.0l_(avk)/', 'Rear outlets behind the bumper cover. Its drawing shows the saloon.')
web('us_fluid', 'Audi of America fluid chart 2004', 'https://www.audiworld.com/forums/attachments/a8-s8-d3-platform-discussion-60/60065d1475905636-power-steering-fluid-audi.ns.ai.doc.fluid_a_04.pdf', 'Seen only as a search extract; the file refuses access. A chart for the US market.')
web('us_plan', 'Audi maintenance schedule 2004 (forum copy)', 'https://www.audiworld.com/forums/attachments/s4-b6-b7-platforms-discussion-49/1348d1240930723-2005-s4-w-44k-miles-things-watch-out-audi.s4.maintenance.schedule.pdf', 'Seen only as a search extract; the file refuses access. Written for the S4.')
web('mann_pollen', 'MANN-FILTER CU 3037, shop listing', 'https://spareto.com/products/mann-filter-filter-interior-air/cu-3037', 'Size and cross-reference, seen as a search extract.')
export const SERVICE_SOURCES = out
