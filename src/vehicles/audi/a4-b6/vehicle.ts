import type { CameraPreset, Vehicle } from '../../../types'
const s = (label: string, value: string, verification: 'REFERENCE_BASED' | 'ILLUSTRATIVE' = 'REFERENCE_BASED') => ({ label, value, verification, sourceId: 'spec' })

export const vehicle: Vehicle = {
  id: 'audi-a4-b6-avant-8e5-2004-19tdi', manufacturer: 'Audi', model: 'A4 Avant', generation: 'B6', platform: '8E5', year: 2004, body: 'Five-door estate',
  variant: { id: '19tdi-96kw', engine: '1.9 TDI', engineCodes: ['AVF', 'AWX'], powerKw: 96, powerHp: 130, fuel: 'Diesel', steering: 'LHD', market: 'Europe' },
  dimensions: [s('Length', '4548 mm'), s('Width', '1772 mm'), s('Height', '1428 mm'), s('Wheelbase', '2650 mm'), s('Track front / rear', '1528 / 1526 mm'), s('Tyres', '195/65 R15'), s('Load volume', '442–1184 l')],
  assets: { exterior: 'models/exterior.glb', interior: 'models/interior.glb', engine: 'models/engine.glb', doorDetail: 'models/door.glb', tools: 'models/tools.glb' },
}

const c = (id: string, name: string, position: CameraPreset['position'], target: CameraPreset['target'], fov = 32): CameraPreset => ({ id, name, position, target, fov })
export const CAMERAS: CameraPreset[] = [
  c('front34', 'Front three-quarter', [-4.6, 1.6, 4.0], [-0.02, 0.62, 0.0]),
  c('rear34', 'Rear three-quarter', [4.6, 1.65, 4.0], [0.05, 0.66, 0.0]),
  c('front', 'Front', [-6.4, 0.95, 0], [0, 0.66, 0]),
  c('rear', 'Rear', [6.4, 1.0, 0], [0, 0.68, 0]),
  c('left', 'Left', [0, 0.95, 7.6], [0, 0.66, 0]),
  c('right', 'Right', [0, 0.95, -7.6], [0, 0.66, 0]),
  c('top', 'Top', [0, 8.6, 0.02], [0, 0.6, 0]),
  c('under', 'Underbody', [-2.6, -3.4, 2.8], [0, 0.25, 0], 40),
  c('interior', 'Driver interior', [0.12, 1.1, 0.34], [-0.75, 0.84, 0.2], 62),
  c('engine', 'Engine compartment', [-3.35, 2.15, 0.75], [-1.5, 0.66, 0], 34),
  c('cargo', 'Load compartment', [4.3, 1.75, 0.7], [1.6, 0.78, 0], 34),
  c('door', 'Driver door interior', [1.45, 1.15, 1.85], [-0.6, 0.72, 1.28], 36),
]
/** Opening angles in degrees. Estimated from photographs. */
/**
 * Where a door or the bonnet really turns, measured from the origin of its node, in metres. Doors turn about a pin that lies
 * inside the leading edge, so that the edge dives behind the fender. The bonnet sits on arms that lift its rear edge first.
 */
export const HINGE_PIVOT: Record<string, { pivot: [number, number, number]; rise?: { by: [number, number, number]; until: number } }> = {
  door_fl: { pivot: [0.031, 0, 0.034] }, door_fr: { pivot: [0.031, 0, -0.034] }, door_rl: { pivot: [0.03, 0, 0.026] }, door_rr: { pivot: [0.03, 0, -0.026] },
  tailgate: { pivot: [-0.04, 0.003, 0] },      // hinges under the roof skin ahead of the gap: the front edge of the gate rises over the roof
  hood: { pivot: [0.12, -0.01, 0], rise: { by: [-0.012, 0.03, 0], until: 0.12 } },
}
export const OPEN_ANGLE = { front: 70, rear: 68, hood: 52, tailgate: 80, seat: 93, cargoFloor: 38 }
