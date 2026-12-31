import type { Drive } from '../../../../engine/assembly/rig'
import type { LightFrame, Params, Simulation } from '../../../../engine/systems/types'
import { HEADLIGHT_NAME, HEADLIGHT_TYPES } from '../headlight'
import { cam } from '../repairs/helpers'

const ILL = 'ILLUSTRATIVE' as const
const H = 'headlight_l__', type = (p: Params) => HEADLIGHT_TYPES[Math.round(p.type)] ?? 'halogen'
const PRE = { halogen: '', xenon: 'x_', bixenon: 'b_' } as const
const all = (...n: string[]) => n.map((x) => H + x)
const OPTICS = [...['', 'x_', 'b_'].flatMap((q) => all(`${q}bowl`, `${q}frame`, `${q}projector_lens`, `${q}shield`)), ...all('b_shutter', 'b_solenoid', 'b_plunger', 'reflector_high')]
const BULBS = all('bulb_low', 'k_bulb', 'bulb_high', 'bulb_side', 'k_bulb_side', 'bulb_turn')
const SHELL = ['headlight_l', ...all('lens', 'bezel', 'b_bezel', 'housing', 'b_housing', 'label', 'x_label', 'cover_low', 'x_cover_low', 'cover_high', 'cover_clip_low', 'cover_clip_high', 'b_cover', 'b_cover_clip', 'b_cover_screw_1', 'b_cover_screw_2', 'vent_1', 'vent_2', 'stop_screw', 'adjuster_1', 'adjuster_2', 'b_motor_cap', 'b_motor_cap_screw')]
const SCREWS = ['x', 'b'].flatMap((q) => [1, 2, 3, 4, 5, 6].map((i) => `${H}${q}_ballast_screw_${i}`))
const INNER = all('plug_low', 'plug_high', 'spring_low', 'spring_high', 'holder_side', 'holder_turn', 'reflector_turn', 'motor_range', 'b_motor_range', 'wire_low', 'wire_high', 'wire_turn', 'wire_side', 'k_plug', 'k_spring', 'k_holder_side', 'k_wire_side', 'x_ballast', 'x_ballast_gasket', 'x_lead', 'x_lead_plug', 'b_ballast', 'b_ballast_gasket', 'b_lead', 'b_lead_plug')
const LAMP = [...OPTICS, ...BULBS, ...SHELL, ...SCREWS, ...INNER]
const CLEAR = Object.fromEntries([...SHELL, ...SCREWS].map((x) => [x, 0.1]))
/** Parts sliced along the axis of the projector. The bulb stays whole. */
const CUT = { parts: [...OPTICS.filter((x) => !/solenoid|plunger/.test(x)), ...SHELL.filter((x) => !/clip|screw|adjuster|cap/.test(x))], axis: 'z' as const, at: 0.6135, keep: -1 as const }
const VIEWS = [
  cam('hl-front', 'Headlight', [-3.05, 0.98, 1.25], [-1.98, 0.66, 0.58], 26), cam('hl-side', 'From the side', [-2.1, 0.73, 1.75], [-2.1, 0.665, 0.6], 15),
  cam('hl-rear', 'From behind', [-1.3, 0.98, 0.95], [-1.94, 0.66, 0.57], 24), cam('hl-under', 'From below', [-2.35, 0.12, 1.05], [-1.95, 0.64, 0.57], 26), cam('hl-wall', 'Light on the wall', [-0.9, 2.05, 2.5], [-5.4, 0.95, 0.2], 46),
]
const MODES = ['Off', 'Side light', 'Dipped beam', 'Main beam', 'Headlight flash']
const [OFF, PARK, LOW, HIGH, FLASH] = [0, 1, 2, 3, 4]
const pct = (v: number) => `${Math.round(v * 100)} %`
const ease = (v: number, goal: number, dt: number, s: number) => (Math.abs(goal - v) < 0.002 ? goal : v + (goal - v) * Math.min(1, dt / s))

/** Glow of a bulb: above 0 a warm filament, below 0 the white arc of a gas discharge bulb. */
const glow = (p: Params): Record<string, number> => {
  const gas = type(p) !== 'halogen', b = p.aged ? 0.7 : 1
  return { [H + (gas ? 'k_bulb' : 'bulb_low')]: gas ? -p.low * b : p.low * b, [`${H}bulb_high`]: p.high, [H + (gas ? 'k_bulb_side' : 'bulb_side')]: p.park * 0.7 }
}

export const headlightWorks: Simulation = {
  id: 'headlight-works', title: 'How the headlight works', summary: 'Switch between halogen, xenon and bi-xenon and follow the light from the bulb to the road.', system: 'lights', modules: ['xenon'], verification: ILL,
  notice: 'A teaching model. Layout and bulb types follow the workshop manual. Ray paths, brightness, colour and the picture on the wall only show the principle; they are not measured values. Never open a xenon headlight that is connected.',
  sources: ['wm_headview', 'wm_xview', 'wm_bview', 'wm_bsolenoid', 'wm_range', 'wm_hv'],
  camera: VIEWS[0], views: VIEWS.slice(1),
  only: (p) => (p.car ? undefined : LAMP), fade: (p) => (p.clear && !p.cut ? CLEAR : {}), cut: CUT,
  headlight: type,
  params: { type: 0, mode: LOW, car: 0, clear: 1, cut: 0, rays: 1, wall: 1, compare: 0, park: 0, low: 0, high: 0, flap: 0, warm: 0, clock: 0, aged: 0 },
  controls: [
    { id: 'type', label: 'Headlight type', kind: 'choice', options: HEADLIGHT_TYPES.map((t) => HEADLIGHT_NAME[t]) }, { id: 'mode', label: 'Light', kind: 'choice', options: MODES },
    { id: 'clear', label: 'Transparent housing', kind: 'toggle' }, { id: 'cut', label: 'Cut the headlight open', kind: 'toggle' }, { id: 'rays', label: 'Show rays', kind: 'toggle' },
    { id: 'wall', label: 'Show the light on a wall', kind: 'toggle', view: 'hl-wall' }, { id: 'compare', label: 'Compare all three types on the wall', kind: 'toggle', view: 'hl-wall', with: { wall: 1, car: 1, cut: 0 } }, { id: 'car', label: 'Show the whole car', kind: 'toggle' },
  ],
  scenarios: [
    { id: 'halogen', title: 'Halogen, dipped beam', text: 'A glowing filament sits at one focus of the reflector bowl. The bowl gathers the light just above the edge of a fixed shield. The lens turns the picture upside down, so the edge of the shield becomes the light-dark border on the road.', set: { type: 0, mode: LOW, cut: 1, car: 0, rays: 1, wall: 1, compare: 0 }, view: 'hl-side' },
    { id: 'halogen-high', title: 'Halogen, main beam', text: 'The second H7 bulb lights a reflector of its own beside the projector. No shield is in the way, so the light goes straight ahead.', set: { type: 0, mode: HIGH, cut: 0, clear: 1, car: 0, rays: 1, wall: 1, compare: 0 }, view: 'hl-front' },
    { id: 'xenon', title: 'Xenon, dipped beam', text: 'An arc between two electrodes replaces the filament. The ballast under the housing lights it with more than 28,000 V and then holds the current steady. It needs a few seconds to reach full brightness and changes colour meanwhile.', set: { type: 1, mode: LOW, cut: 1, car: 0, rays: 1, wall: 1, compare: 0, warm: 0, low: 0 }, view: 'hl-side' },
    { id: 'bi-low', title: 'Bi-xenon, dipped beam', text: 'The shield is a flap on a hinge. A spring holds it up, and its edge cuts the light off as in the other headlights.', set: { type: 2, mode: LOW, cut: 1, car: 0, rays: 1, wall: 1, compare: 0 }, view: 'hl-side' },
    { id: 'bi-high', title: 'Bi-xenon, main beam', text: 'A solenoid pulls the flap down, and the light above the border gets through as well. The arc stays lit all the time. The H7 main beam next to it is switched on too.', set: { type: 2, mode: HIGH, cut: 1, car: 0, rays: 1, wall: 1, compare: 0 }, view: 'hl-side' },
    { id: 'flash', title: 'Headlight flash', text: 'Only the H7 main beam flashes. A gas discharge bulb wears out when it is switched on and off, and it lights up too slowly.', set: { type: 2, mode: FLASH, cut: 0, clear: 1, car: 0, rays: 1, wall: 1, compare: 0 }, view: 'hl-front' },
    { id: 'compare', title: 'Three types side by side', text: 'All three keep below the same border, which rises on the kerb side. The gas discharge bulb gives a wider, whiter and more even carpet of light. For that reason the law asks for automatic range control and washers in many countries.', set: { mode: LOW, compare: 1, wall: 1, car: 1, cut: 0 }, view: 'hl-wall' },
    { id: 'compare-high', title: 'Main beam side by side', text: 'With halogen and xenon the H7 reflector does the work. With bi-xenon the opened projector adds to it.', set: { mode: HIGH, compare: 1, wall: 1, car: 1, cut: 0 }, view: 'hl-wall' },
  ],
  step: (p, dt) => {
    const gas = type(p) !== 'halogen', bi = type(p) === 'bixenon', m = Math.round(p.mode), low = m === LOW || m === HIGH
    p.clock += dt
    p.warm = gas ? (low ? Math.min(1, p.warm + dt / 5) : 0) : low ? 1 : 0
    p.low = low ? (gas ? 0.3 + 0.7 * p.warm : ease(p.low, 1, dt, 0.12)) : ease(p.low, 0, dt, 0.08)
    p.park = ease(p.park, m === OFF || m === FLASH ? 0 : 1, dt, 0.1)
    p.high = ease(p.high, m === HIGH || (m === FLASH && p.clock % 1.6 < 0.7) ? 1 : 0, dt, 0.09)
    p.flap = bi ? ease(p.flap, m === HIGH ? 1 : 0, dt, 0.09) : 0
  },
  channels: () => ({}),
  drives: (p) => flapDrive(p.flap), lit: glow,
  light: (p): LightFrame => ({ side: 'l', type: type(p), low: p.low, high: p.high, flap: p.flap, warm: p.warm, rays: !!p.rays, wall: p.wall ? (p.compare ? 'types' : 'one') : null, both: !!p.car, tarnish: 0, haze: 0, aged: 0, clock: p.clock }),
  readouts: (p) => {
    const t = type(p), gas = t !== 'halogen', m = Math.round(p.mode)
    return [
      { label: 'Dipped beam bulb', value: gas ? 'D1S, 35 W' : 'H7, 55 W' }, { label: 'Main beam', value: t === 'bixenon' ? 'Flap and H7, 55 W' : 'H7, 55 W' }, { label: 'Side light', value: gas ? 'H6W, 6 W' : 'W5W, 5 W' },
      ...(gas ? [{ label: 'Lamp', value: p.low < 0.05 ? 'Off' : p.warm < 1 ? 'Warming up' : 'Full brightness' }] : []), ...(t === 'bixenon' ? [{ label: 'Flap', value: p.flap > 0.5 ? 'Down, main beam' : 'Up, dipped beam' }] : []),
      { label: 'Range control', value: gas ? 'Automatic' : 'By hand, at the switch' }, ...(m === PARK ? [{ label: 'Note', value: 'Side light only' }] : []),
    ]
  },
  procedures: ['bulbs-front-l', 'headlight-halogen-l', 'headlight-check-halogen-l'],
}
/** The flap turns about its lower edge; the plunger of the solenoid follows. */
const flapDrive = (v: number): Record<string, Drive> => Object.fromEntries((['l', 'r'] as const).flatMap((s) => [[`headlight_${s}__b_shutter`, { axis: [0, 0, 1], angle: v * 1.25 }], [`headlight_${s}__b_plunger`, { offset: [v * 0.0035, 0, 0] }]]))

// ---------------------------------------------------------------- worn reflector
const WEAR = ['New', 'Slightly dull', 'Badly dull', 'Coating flaked off'], TARNISH = [0, 0.35, 0.72, 1]
/** Share of the light that still leaves the lens. Teaching values. */
const yieldOf = (tarnish: number, haze: number, aged: number) => (1 - tarnish * 0.72) * (1 - haze * 0.45) * (1 - aged * 0.3)
/** The projector comes apart along its axis; the bulb moves back, everything else forwards. */
const AXIS = [-0.995, 0, 0.0995]
const slide = (d: number): Drive => ({ offset: [AXIS[0] * d, 0, AXIS[2] * d] })
export const reflectorWear: Simulation = {
  id: 'reflector-wear', title: 'Why old headlights get dim', summary: 'A new bulb does not help when the reflector bowl behind the lens has gone dull. See what each part does to the light.', system: 'lights', modules: ['xenon'], verification: ILL,
  notice: 'A teaching model: the brightness figures show the direction of the effect and are not measurements. Do not fit stronger bulbs to make up for a dull reflector. They are not approved, they heat the bowl even more and they dazzle others.',
  sources: ['wm_headview', 'wm_xview', 'hella'], camera: cam('rw-bowl', 'Into the bowl', [-2.3, 0.86, 0.98], [-1.99, 0.66, 0.615], 24),
  views: [VIEWS[1], VIEWS[0], cam('rw-parts', 'Projector in parts', [-2.35, 1.0, 1.5], [-2.12, 0.65, 0.62], 28), VIEWS[4]],
  only: (p) => (p.apart > 0.02 ? [...OPTICS, ...BULBS, ...all('spring_low', 'k_spring', 'plug_low', 'k_plug')] : LAMP), hide: (p) => [`${H}reflector_high`, `${H}bulb_high`, ...all('bulb_side', 'k_bulb_side', 'bulb_turn')].filter(() => p.apart > 0.02),
  fade: (p) => ({ ...(p.cut ? {} : CLEAR), ...(p.apart > 0.02 || p.cut ? {} : { [`${H}${PRE[type(p)]}projector_lens`]: 0.35, [`${H}${PRE[type(p)]}shield`]: 0.3, [`${H}${PRE[type(p)]}frame`]: 0.4 }) }), cut: CUT, headlight: type,
  params: { type: 0, reflector: 0, lens: 0, aged: 0, apart: 0, cut: 0, rays: 1, wall: 1, compare: 0, tarnish: 0, haze: 0, light: 1, clock: 0 },
  controls: [
    { id: 'type', label: 'Headlight type', kind: 'choice', options: HEADLIGHT_TYPES.map((t) => HEADLIGHT_NAME[t]) }, { id: 'reflector', label: 'Reflector bowl', kind: 'choice', options: WEAR }, { id: 'aged', label: 'Bulb is old', kind: 'toggle' }, { id: 'lens', label: 'Cover glass is cloudy', kind: 'toggle' },
    { id: 'apart', label: 'Take the projector apart', kind: 'slider' }, { id: 'cut', label: 'Cut the headlight open', kind: 'toggle' }, { id: 'rays', label: 'Show rays', kind: 'toggle' }, { id: 'wall', label: 'Show the light on a wall', kind: 'toggle', view: 'hl-wall' }, { id: 'compare', label: 'Compare the four cases on the wall', kind: 'toggle', view: 'hl-wall', with: { wall: 1, apart: 0, cut: 0 } },
  ],
  scenarios: [
    { id: 'new', title: 'New reflector', text: 'A layer of aluminium, thinner than a hair, throws the light forward. Nearly all of it reaches the lens.', set: { reflector: 0, aged: 0, lens: 0, apart: 0, compare: 0, cut: 0 }, view: 'rw-bowl' },
    { id: 'slight', title: 'Slightly dull', text: 'Heat has made the layer matt around the bulb. From outside nothing can be seen, but the light on the road is already weaker.', set: { reflector: 1, aged: 0, lens: 0, apart: 0, compare: 0, cut: 0 }, view: 'rw-bowl' },
    { id: 'heavy', title: 'Badly dull', text: 'The bowl looks grey to brown. It scatters the light instead of gathering it. The border on the wall gets soft.', set: { reflector: 2, aged: 0, lens: 0, apart: 0, compare: 0, cut: 0 }, view: 'rw-bowl' },
    { id: 'flaked', title: 'Coating flaked off', text: 'Bare patches throw no light at all. Only a new headlight, or a workshop that renews the coating of the bowl, helps now.', set: { reflector: 3, aged: 0, lens: 0, apart: 0, compare: 0, cut: 0 }, view: 'rw-bowl' },
    { id: 'four', title: 'New bulb, dull reflector, cloudy glass', text: 'From left to right: everything good; new bulb with a dull reflector; old bulb with a good reflector; cloudy cover glass. The dull reflector costs the most, and a new bulb does not bring it back.', set: { reflector: 2, compare: 1, wall: 1, apart: 0, cut: 0 }, view: 'hl-wall' },
    { id: 'parts', title: 'The projector in parts', text: 'From back to front: bulb, reflector bowl, shield, carrier and lens. The bowl sits behind the lens, so its wear stays out of sight.', set: { apart: 1, compare: 0, cut: 0, wall: 0, rays: 0 }, view: 'rw-parts' },
  ],
  step: (p, dt) => { p.clock += dt; p.tarnish = ease(p.tarnish, TARNISH[Math.round(p.reflector)] ?? 0, dt, 0.25); p.haze = ease(p.haze, p.lens ? 1 : 0, dt, 0.25) },
  channels: () => ({}),
  drives: (p): Record<string, Drive> => {
    if (p.apart < 0.01) return {}
    const q = H + PRE[type(p)], gas = type(p) !== 'halogen', a = p.apart, bulb = -0.13 * a
    return { [`${q}projector_lens`]: slide(0.2 * a), [`${q}frame`]: slide(0.13 * a), [`${q}shield`]: slide(0.065 * a), ...(type(p) === 'bixenon' ? { [`${H}b_shutter`]: slide(0.065 * a), [`${H}b_solenoid`]: slide(0.065 * a), [`${H}b_plunger`]: slide(0.065 * a) } : {}), [H + (gas ? 'k_bulb' : 'bulb_low')]: slide(bulb), [H + (gas ? 'k_spring' : 'spring_low')]: slide(bulb * 0.6), [H + (gas ? 'k_plug' : 'plug_low')]: slide(bulb * 1.55) }
  },
  lit: (p) => (p.apart > 0.02 ? {} : glow({ ...p, low: p.light, high: 0, park: 0 })),
  worn: (p) => ({ [`${H}${PRE[type(p)]}bowl`]: p.tarnish, [`${H}lens`]: p.haze }),
  light: (p): LightFrame => ({ side: 'l', type: type(p), low: p.light, high: 0, flap: 0, warm: 1, rays: !!p.rays && p.apart < 0.02, wall: p.wall && p.apart < 0.02 ? (p.compare ? 'wear' : 'one') : null, both: false, tarnish: p.tarnish, haze: p.haze, aged: p.aged, clock: p.clock }),
  readouts: (p) => {
    const y = yieldOf(p.tarnish, p.haze, p.aged)
    return [{ label: 'Reflector bowl', value: WEAR[Math.round(p.reflector)], level: p.reflector > 1 ? 'bad' : p.reflector > 0 ? 'warn' : 'ok' }, { label: 'Bulb', value: p.aged ? 'Old' : 'New' }, { label: 'Cover glass', value: p.lens ? 'Cloudy' : 'Clear', level: p.lens ? 'warn' : 'ok' }, { label: 'Light on the road, model value', value: pct(y), level: y < 0.5 ? 'bad' : y < 0.8 ? 'warn' : 'ok' }]
  },
  procedures: ['headlight-check-halogen-l', 'headlight-replace-halogen-l', 'bulbs-front-l'],
}
