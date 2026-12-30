import type { ChannelId, RepairProcedure, Vec3 } from '../../../../../types'
import { SERVICE as S } from '../../specifications/serviceSpecs'
import { cam, seq, warn, type Seq } from '../helpers'
import { at as corner, loosen, up, wheelOff, wheelOn, wheelTorque } from './brakes'
import { CAM, lift, LIFTED, N, REF, SAFETY, service, step } from './common'

type Side = 'l' | 'r'
/** Names and views of one side of the rear axle. Views stand still relative to the car body. */
function axle(s: Side) {
  const c = `r${s}` as 'rl' | 'rr', k = s === 'l' ? 1 : -1, w = corner(c), view = (id: string, name: string, a: Vec3, t: Vec3, fov = 28) => cam(`${id}-${s}`, name, [a[0], a[1], a[2] * k], [t[0], t[1], t[2] * k], fov), p = (x: string) => `${x}_${s}`
  return {
    c, s, w, p, n: s === 'l' ? 'left' : 'right', spring: p('rear_spring'), damper: p('rear_damper_body'), rod: p('rear_damper_rod'), track: p('rear_track_rod'), coupling: p('rear_coupling_rod'), tool: [p('spring_compressor'), p('spring_compressor_jaw')], jack: [p('axle_jack'), p('axle_jack_ram')], held: `spring_${c}` as ChannelId, raised: `axle_${c}` as ChannelId, tops: [`rear_damper_top_${s}_1`, `rear_damper_top_${s}_2`],
    front: view('ax-front', 'Rear axle from the front', [0.42, 0.02, 1.62], [1.25, 0.31, 0.53], 27), wide: view('ax-wide', 'Rear axle and bench', [0.75, 0.75, 3.7], [1.6, 0.0, 1.15], 40), low: view('ax-low', 'Shock absorber, lower bolt', [0.72, 0.0, 1.2], [1.26, 0.25, 0.61], 22), top: view('ax-top', 'Shock absorber, upper bolts', [0.75, 0.2, 1.25], [1.31, 0.6, 0.56], 24), rear: view('ax-rear', 'Rear axle from behind', [2.25, -0.12, 1.25], [1.42, 0.22, 0.47], 27), bar: view('ax-bar', 'Coupling rod and anti-roll bar', [0.72, 0.02, 0.95], [1.35, 0.25, 0.55], 20), jacking: view('ax-jack', 'Jack below the axle', [0.1, 0.1, 3.4], [1.25, -0.12, 0.7], 36), bench: view('ax-bench', 'Bench', [2.95, 0.55, 2.95], [2.3, -0.24, 1.72], 32),
  }
}
type Ax = ReturnType<typeof axle>
/** Parts between the camera and the axle once the wheel is off. */
const clear = (x: Ax, more: string[] = []): Seq => seq().fade(['wheel_liners', 'floor_underside', 'underbody_covers', 'body_structure', `body_side_${x.s}`, 'spare_wheel_well', 'fuel_tank', 'sill_trim', ...more], 0.12, 0.4)
const brakeThin = (x: Ax) => ['disc', 'caliper', 'carrier', 'pad_inner', 'pad_outer', 'hose', 'lever', 'lever_spring', 'spindle'].map((q) => `brake_${x.c}__${q}`)
const FORCE = warn('danger', 'A compressed spring stores enough energy to kill. Use only a compressor that fits this spring, never stand in line with it, and never use an impact wrench on the spindle.')
const RENEW = warn('caution', 'Bolts tightened by angle and self-locking nuts are used once only.')
const UNLADEN = 'Rubber bushes are bonded to their sleeves and only twist a little. If they are tightened while the wheel hangs down, they stay twisted all the time and tear early.'

// ---------------------------------------------------------------- shared steps
const order = (x: Ax) => step('order', 'Compare the parts', 'Read the running gear version on the vehicle data sticker in the spare wheel well and compare it with the new parts. Springs of different versions look alike but lift the car differently.', [], CAM.car, null, { specs: [S.springVersion], sources: ['wm_rearlinks', 'wm_reardamper'], critical: true, warnings: [warn('info', `Shown here: ${x.n} side of a car with front-wheel drive. The four-wheel drive axle is built differently.`)] })
const measure = (x: Ax) => step('unladen-measure', 'Measure the normal height', `Before the car goes up: measure from the wheel centre to the lower edge of the wheel housing and write it down. The car stands empty on level ground. ${UNLADEN}`, [x.w.wheel], x.w.ground, seq().show([x.w.wheel], 2.4), { tools: ['tape'], specs: [S.unladen], sources: ['wm_unladen'], critical: true })
const toolOn = (x: Ax) => step('compressor-on', 'Attach the spring compressor', 'Hook the two retainers between the coils so that four coils lie between them. Check that the spring sits fully in both retainers. Do not scratch the trapezium link.', [...x.tool, x.spring], x.front, clear(x, brakeThin(x)).install(x.tool[0], 3).install(x.tool[1], 2.6).show(x.tool, 1.2), { tools: ['compressor'], specs: [S.springCoils], sources: ['wm_rearspring'], warnings: [FORCE], critical: true })
const squeeze = (x: Ax) => step('compress', 'Compress the spring', 'Turn the spindle and watch both retainers. The spring leaves its upper seat. Go on until the compressor reaches its stop.', [...x.tool, x.spring, x.p('rear_spring_top')], x.front, clear(x, brakeThin(x)).tool('compressor_key', x.tool[0], 5.4).together(0.7).channel(x.held, 1, 4.4), { tools: ['compressor_key'], specs: [S.springCoils], sources: ['wm_rearspring'], warnings: [FORCE], critical: true })
const springOut = (x: Ax, keep: boolean) => step('spring-out', 'Take the spring out', keep ? 'Lift the spring out together with the compressor and put it on the bench. It stays compressed until it goes back in, so nobody should handle it meanwhile.' : 'Lift the spring out together with the compressor and put both on the bench. Look at the two rubber seats: cracked ones are replaced.', [x.spring, ...x.tool, x.p('rear_spring_seat'), x.p('rear_spring_top')], x.wide, clear(x).remove(x.spring, 4.6, keep ? 1 : 0.97), { sources: ['wm_rearspring'], warnings: [FORCE], critical: true })
const springIn = (x: Ax, id: string) => step('spring-in', 'Put the spring in', 'The pin of the lower seat must sit in the hole of the trapezium link. Lift the spring in with the marks at the bottom, turn it until its end touches the stop of the seat, and put the upper seat on.', [id, ...x.tool, x.p('rear_spring_seat'), x.p('rear_spring_top')], x.wide, clear(x).install(id, 4.6).show([x.p('rear_spring_seat')], 1.4), { specs: [S.springEnd], sources: ['wm_rearspring'], warnings: [FORCE], critical: true })
const relax = (x: Ax, id: string) => step('relax', 'Slacken the compressor', 'Turn the spindle back slowly and guide the upper seat into its recess in the body. Check once more that the lower end still touches its stop.', [id, ...x.tool, x.p('rear_spring_top'), x.p('rear_spring_seat')], x.front, clear(x, brakeThin(x)).tool('compressor_key', x.tool[0], 5.4).together(0.7).channel(x.held, 0, 4.4), { tools: ['compressor_key'], specs: [S.springEnd], sources: ['wm_rearspring'], warnings: [FORCE], critical: true })
const toolOff = (x: Ax, id: string) => step('compressor-off', 'Take the compressor off', 'Unhook both retainers once the spring stands firmly between its seats.', [...x.tool, id], x.wide, clear(x).remove(x.tool[1], 2.4).remove(x.tool[0], 2.8), { sources: ['wm_rearspring'], tools: ['compressor'] })
const jackUp = (x: Ax) => step('jack-up', 'Lift the axle to its normal height', `Strap the car to the lift arms, then raise the wheel carrier with the jack until the height you measured is reached. ${UNLADEN}`, [...x.jack, x.p('trapezoid_link')], x.jacking, clear(x).channel(x.raised, 1, 6), { tools: ['axle_jack', 'straps', 'tape'], specs: [S.unladen], sources: ['wm_unladen'], warnings: [warn('danger', 'Without straps the jack can lift the car off the arms of the lift. Never stand below the car while the axle is being raised.')], critical: true })
const jackDown = (x: Ax) => step('jack-down', 'Lower the jack', 'Let the axle down slowly and roll the jack away. Then take the straps off.', [...x.jack], x.jacking, clear(x).channel(x.raised, 0, 6), { tools: ['axle_jack'], sources: ['wm_unladen'] })
const down = lift('lift-down', 'ground', 'Lower the car', 'Look below the car for tools first. Then lower it until the tyres carry the weight.', 0.5)
const align = step('alignment', 'Have the wheel alignment checked', 'The track rod decides where the rear wheel points. The alignment is measured and set on a test stand with equipment approved by Audi. Until then drive only the short way to the workshop.', [], CAM.car, null, { specs: [S.alignment, S.eccentric], sources: ['wm_trackrod', 'wm_rearlinks'], critical: true })
const last = (text: string) => step('road', 'Check before the first drive', text, [], CAM.car, null, { verification: REF, sources: ['hb_jack'], warnings: [warn('danger', 'Stop at once if the axle knocks, the car sits crooked or it pulls to one side.')], critical: true })

const base = { notice: SAFETY, system: 'suspension', difficulty: 'Advanced', modules: [...LIFTED], initial: { lift: 0 }, simulations: ['rear-axle'], appliesTo: 'Rear axle of front-wheel drive cars with trapezium link.' } satisfies Partial<RepairProcedure>
const OPEN = ['Socket sizes: the manual does not name them', 'Spring version of your car']
const variant = (id: string, s: Side) => ({ id: s === 'l' ? id : `${id}-r`, bay: `susp_r${s}` as const, variantLabel: s === 'l' ? 'Rear left' : 'Rear right', ...(s === 'l' ? {} : { variantOf: id }) })
const each = (f: (x: Ax) => RepairProcedure) => (['l', 'r'] as const).map((s) => f(axle(s)))

// ---------------------------------------------------------------- coil spring
const springs = each((x) => { const fresh = x.spring + N; return service({
  ...base, ...variant('rear-spring', x.s), title: 'Replace a rear spring', summary: 'Compress the spring in the car, take it out, put a new one in the right way up.', equipment: x.tool, replaces: [x.spring], related: ['rear-damper', 'track-rod'], symptoms: ['rear-knock', 'rear-low'], consumables: [S.springVersion], outstanding: OPEN,
  steps: [
    order(x), loosen([x.w]), up, wheelOff(x.w), toolOn(x), squeeze(x), springOut(x, false),
    step('bench-old', 'Relieve the old spring', 'Turn the spindle back until the old spring is loose, then take the compressor off.', [x.spring, ...x.tool], x.bench, seq().tool('compressor_key', x.tool[0], 4).together(0.4).channel(x.held, 0, 3.4).remove(x.tool[1], 1.8).remove(x.tool[0], 1.8).remove(x.spring, 0.6), { tools: ['compressor_key', 'compressor'], sources: ['wm_rearspring'], warnings: [FORCE], critical: true }),
    step('bench-new', 'Compress the new spring', 'Hook the compressor into the new spring in the same way and compress it. The narrow end with the coloured marks is the lower one.', [fresh, ...x.tool], x.bench, seq().install(x.tool[0], 1.8).install(x.tool[1], 1.8).tool('compressor_key', x.tool[0], 4.6).together(0.4).channel(x.held, 1, 4), { tools: ['compressor', 'compressor_key'], specs: [S.springCoils, S.springEnd], sources: ['wm_rearspring'], warnings: [FORCE], critical: true }),
    springIn(x, fresh), relax(x, fresh), toolOff(x, fresh), wheelOn(x.w), down, wheelTorque([x.w]), last('Bounce the rear of the car and compare the height of both sides. Then drive slowly over a rough road and listen.'),
  ],
}) })

// ---------------------------------------------------------------- shock absorber
const dampers = each((x) => { const bolt = x.p('rear_damper_bolt'), nut = x.p('rear_damper_nut'), fresh = x.damper + N; return service({
  ...base, ...variant('rear-damper', x.s), title: 'Replace a rear shock absorber', summary: 'Spring out, three bolts, new shock absorber in, tightened at normal height.', equipment: x.tool, replaces: [x.damper, bolt, nut], fitted: [], related: ['rear-spring', 'track-rod'], symptoms: ['rear-knock', 'rear-bounce'], consumables: [S.damperBolt, S.damperRod], outstanding: [...OPEN, 'Way of emptying the old shock absorber before disposal'],
  steps: [
    order(x), measure(x), loosen([x.w]), up, wheelOff(x.w), toolOn(x), squeeze(x), springOut(x, true),
    step('damper-low', 'Undo the lower bolt', 'Hold the bolt and unscrew the nut, then pull the bolt out to the rear.', [nut, bolt, x.damper], x.low, clear(x).unscrew([nut], 'ratchet_18', 2.4).unscrew([bolt], 'ratchet_18', 2.6), { tools: ['ratchet_18', 'spanner_19'], specs: [S.damperBolt], sources: ['wm_reardamper', 'wm_rearhub'], warnings: [RENEW] }),
    step('damper-top', 'Undo the upper bolts', 'Two bolts hold the mounting in the wheel housing. The housing liner can stay in. Hold the shock absorber while you undo the second one.', [...x.tops, x.damper], x.top, clear(x).unscrew(x.tops, 'ratchet_13', 2), { tools: ['ratchet_13'], specs: [S.damperTop], sources: ['wm_reardamper', 'wm_rearhub'] }),
    step('damper-out', 'Take the shock absorber out', 'Lower it, tilt it forwards and take it out of the wheel housing.', [x.damper, x.rod], x.wide, clear(x).remove(x.damper, 4.4), { sources: ['wm_reardamper'], warnings: [warn('danger', 'The shock absorber is filled with gas under pressure. Do not open, heat or drill it. It must be emptied by a workshop before it is thrown away.')] }),
    step('damper-parts', 'Change over the mounting', 'Mounting, bump stop and boot belong to the shock absorber. Check them and renew cracked ones. The nut on the piston rod is self-locking and always new.', [x.rod + N, x.rod], x.bench, seq().show([x.rod + N], 2.6), { specs: [S.damperRod], tools: ['spanner_19'], sources: ['wm_damperparts'], warnings: [warn('info', 'The model shows the new shock absorber with its mounting already fitted.')] }),
    step('damper-in', 'Put the new shock absorber in', 'The lower eye has a longer collar on one side. It must sit in the centring recess of the wheel carrier.', [fresh, x.rod + N, `upright_r${x.s}`], x.wide, clear(x).install(fresh, 4.4), { sources: ['wm_reardamper', 'wm_rearhub'], critical: true }),
    step('damper-top-on', 'Fit the upper bolts', 'Turn both bolts in by hand, then tighten them.', [...x.tops, fresh], x.top, clear(x).screw(x.tops, 'ratchet_13', 1.8, 0.03).torque(x.tops, 'torque_small', 36, 1.5), { tools: ['ratchet_13', 'torque_small'], specs: [S.damperTop], sources: ['wm_reardamper', 'wm_rearhub'], critical: true }),
    step('damper-low-on', 'Insert the new lower bolt', 'Push the new bolt in from the rear and turn the new nut on by hand. Do not tighten it yet.', [bolt + N, nut + N], x.low, clear(x).screw([bolt + N], 'ratchet_18', 2.4, 0.02).screw([nut + N], 'ratchet_18', 2.2, 0.05), { tools: ['ratchet_18'], sources: ['wm_reardamper'], warnings: [RENEW] }),
    jackUp(x),
    step('damper-torque', 'Tighten the lower bolt', 'Tighten to 150 Nm, then turn a further 90°. The axle must still stand at its normal height.', [bolt + N, nut + N], x.low, clear(x).torque([nut + N], 'torque_18', 150, 2.2).torque([bolt + N], 'torque_18', 150, 2.2).tool('ratchet_18', bolt + N, 1.8), { tools: ['torque_18', 'ratchet_18'], specs: [S.damperBolt, S.unladen], sources: ['wm_reardamper', 'wm_rearhub', 'wm_unladen'], critical: true }),
    jackDown(x), springIn(x, x.spring), relax(x, x.spring), toolOff(x, x.spring), wheelOn(x.w), down, wheelTorque([x.w]), last('Push the rear of the car down and let go. It must come up once and stand still. Then drive slowly over a rough road and listen.'),
  ],
}) })

// ---------------------------------------------------------------- track rod
const rods = each((x) => { const bolt = x.p('track_rod_bolt'), flange = x.p('track_rod_flange_nut'), nut = x.p('track_rod_nut'), all = [bolt, flange, nut], fresh = x.track + N; return service({
  ...base, ...variant('track-rod', x.s), title: 'Replace a rear track rod', summary: 'Two bolts behind the trapezium link, and a wheel alignment check afterwards.', equipment: x.tool, replaces: [x.track, ...all], related: ['rear-spring', 'rear-damper'], symptoms: ['rear-knock', 'rear-wander'], consumables: [S.linkBolt], outstanding: [...OPEN, 'Version of the track rod: compare part numbers'],
  steps: [
    measure(x), loosen([x.w]), up, wheelOff(x.w), toolOn(x), squeeze(x), springOut(x, true),
    step('rod-outer', 'Undo the outer bolt', 'Hold the flange nut in front and unscrew the bolt from behind. It also joins wheel carrier and trapezium link, which stay connected at their front joint.', [bolt, flange, x.track], x.rear, clear(x, ['exhaust']).unscrew([flange], 'ratchet_18', 2.2).unscrew([bolt], 'ratchet_18', 2.8), { tools: ['ratchet_18', 'spanner_19'], specs: [S.linkBolt], sources: ['wm_trackrod', 'wm_rearlinks'], warnings: [RENEW] }),
    step('rod-inner', 'Undo the inner nut', 'Unscrew the nut at the subframe. The bolt behind it carries the trapezium link and stays where it is.', [nut, x.track], x.rear, clear(x, ['exhaust']).unscrew([nut], 'ratchet_18', 2.4), { tools: ['ratchet_18'], specs: [S.linkBolt], sources: ['wm_trackrod', 'wm_rearlinks'], warnings: [RENEW] }),
    step('rod-out', 'Take the track rod off', 'Pull it off to the rear. Compare length and shape with the new one.', [x.track, fresh], x.wide, clear(x).remove(x.track, 3.6), { sources: ['wm_trackrod'] }),
    step('rod-in', 'Fit the new track rod', 'Push it onto the inner bolt first, then line up the outer eye.', [fresh], x.rear, clear(x, ['exhaust']).install(fresh, 3.6), { sources: ['wm_trackrod'] }),
    step('rod-first', 'Tighten to 20 Nm for now', 'New bolt, new nuts. This only seats the parts, the final tightening comes later.', all.map((i) => i + N), x.rear, clear(x, ['exhaust']).screw([bolt + N], 'ratchet_18', 2.6, 0.03).screw([flange + N, nut + N], 'torque_18', 2, 0.06), { tools: ['ratchet_18', 'torque_18'], specs: [S.linkFirst], sources: ['wm_trackrod'], warnings: [RENEW], critical: true }),
    springIn(x, x.spring), relax(x, x.spring), toolOff(x, x.spring), jackUp(x),
    step('rod-torque', 'Final tightening', 'Tighten both connections to 85 Nm, then turn each a further 90°, with the axle at its normal height.', all.map((i) => i + N), x.rear, clear(x, ['exhaust']).torque([flange + N], 'torque_18', 85, 1.6).torque([bolt + N], 'torque_18', 85, 2).tool('ratchet_18', bolt + N, 1.6).torque([nut + N], 'torque_18', 85, 2).tool('ratchet_18', nut + N, 1.6), { tools: ['torque_18', 'ratchet_18'], specs: [S.linkBolt, S.unladen], sources: ['wm_trackrod', 'wm_rearlinks', 'wm_unladen'], critical: true }),
    jackDown(x), wheelOn(x.w), down, wheelTorque([x.w]), align,
  ],
}) })

// ---------------------------------------------------------------- coupling rod of the anti-roll bar
const couplings = each((x) => { const clamp = [1, 2].map((i) => `coupling_bolt_${x.s}_${i}`), bar = `coupling_bolt_${x.s}_3`; return service({
  ...base, ...variant('coupling-rod', x.s), difficulty: 'Intermediate', title: 'Remove and fit a rear coupling rod', summary: 'Short link between anti-roll bar and trapezium link, a common source of knocking.', related: ['rear-damper', 'track-rod'], symptoms: ['rear-knock'], outstanding: [OPEN[0]],
  steps: [
    loosen([x.w]), up, wheelOff(x.w),
    step('coupling-low', 'Undo the clamp', 'Unscrew the two bolts below the trapezium link.', [...clamp, x.coupling], x.rear, clear(x, ['exhaust']).unscrew(clamp, 'ratchet_13', 1.8), { tools: ['ratchet_13'], specs: [S.couplingLink], sources: ['wm_couplingrod', 'wm_rearbar'] }),
    step('coupling-top', 'Undo the bolt at the anti-roll bar', 'Hold the joint with an open-end spanner, otherwise the rubber twists with the bolt.', [bar, x.coupling, 'roll_bar_rear'], x.bar, clear(x, [...brakeThin(x), x.spring, x.damper, `dust_shield_r${x.s}`, 'subframe_rear']).unscrew([bar], 'ratchet_16', 2.4), { tools: ['ratchet_16', 'spanner_19'], specs: [S.couplingBar], sources: ['wm_couplingrod', 'wm_rearbar'] }),
    step('coupling-out', 'Take the coupling rod out', 'Pull it down through the opening of the link. Turn the joint by hand: it must move without play, and the rubber must not be cracked.', [x.coupling], x.wide, clear(x).remove(x.coupling, 3.4), { sources: ['wm_couplingrod'] }),
    step('coupling-in', 'Fit the coupling rod', 'Fit the new rod, or the old one if it is still sound, in the same position.', [x.coupling, bar, ...clamp], x.rear, clear(x, ['exhaust']).install(x.coupling, 3.4).screw([bar], 'ratchet_16', 2, 0.04).screw(clamp, 'ratchet_13', 1.5, 0.04), { tools: ['ratchet_16', 'ratchet_13'], sources: ['wm_couplingrod'] }),
    step('coupling-torque', 'Tighten all three bolts', 'Bolt at the anti-roll bar to 45 Nm while holding the joint, then both clamp bolts to 25 Nm.', [bar, ...clamp], x.rear, clear(x, ['exhaust']).torque([bar], 'torque_18', 45, 1.8).torque(clamp, 'torque_small', 25, 1.5), { tools: ['torque_18', 'torque_small', 'spanner_19'], specs: [S.couplingBar, S.couplingLink], sources: ['wm_couplingrod', 'wm_rearbar'], critical: true }),
    wheelOn(x.w), down, wheelTorque([x.w]), last('Drive slowly over a rough road with one side of the car. The knocking must be gone.'),
  ],
}) })

export const SUSPENSION_PROCEDURES: RepairProcedure[] = [...dampers, ...springs, ...rods, ...couplings]
