import type { MovementKind, RemovalTransform } from '../../types'
import type { RigNode } from '../assembly/rig'

/** Rules every kind of movement has to follow; the mechanical test checks them. */
export const MOVEMENTS: Record<MovementKind, { name: string; rule: string }> = {
  THREADED_REMOVAL: { name: 'Unscrewed', rule: 'Turns about its own axis and leaves the hole along that axis. Nothing sideways before the thread is free.' },
  CAPTIVE_FASTENER: { name: 'Loosened, stays in place', rule: 'Turns about its own axis and stays with its part.' },
  LINEAR_EXTRACTION: { name: 'Pulled straight out', rule: 'Leaves its seat along one straight line without tilting.' },
  GUIDED_SLIDE: { name: 'Slides in guides', rule: 'Follows its guides until they end.' },
  HINGE_ROTATION: { name: 'Swings on a hinge', rule: 'Turns about its hinge; the hinge itself stays where it is.' },
  CLIP_RELEASE: { name: 'Clip released', rule: 'The clip gives way first, then the part comes off.' },
  CONNECTOR_RELEASE: { name: 'Plug pulled off', rule: 'Leaves its socket along the axis of the pins and stays on its lead.' },
  MULTI_STAGE_EXTRACTION: { name: 'Worked out in stages', rule: 'Shifts and tilts between its neighbours until it is free.' },
  FLEXIBLE_EXTRACTION: { name: 'Pulled out lengthwise', rule: 'Bends and follows its own line into the open.' },
  PRESS_FIT: { name: 'Pressed out', rule: 'Leaves its seat along the axis of the fit.' },
  SUPPORTED_REMOVAL: { name: 'Lowered while supported', rule: 'Is held from below or lifted by a crane while it comes out.' },
}
const HEAVY = /^(undertray|spare_wheel|wheel_|battery$|fuel_tank|brake_.._+disc|rear_spring|door_fl__frame_assembly)/, PRESSED = /(seal|bush|bearing|pin_cap|o_?ring|oring)/, SNAP = /(clip|cap$|_cap_|cover_clip|grille|plug_[lr]$|trim_strip)/

/** Kind of movement of a part: stated in the data, or read from its motion. */
export function movementOf(id: string, r: RemovalTransform, n?: RigNode | null): MovementKind {
  if (r.movement) return r.movement
  if (r.draw || r.free) return 'FLEXIBLE_EXTRACTION'
  if (r.turns) return r.captive || !r.tray ? 'CAPTIVE_FASTENER' : 'THREADED_REMOVAL'
  if (/^(connector_|.*__connector_)|_plug$/.test(id)) return 'CONNECTOR_RELEASE'
  if (r.swingAbout || r.via.some((w) => w.pivot === 'origin' && w.rotation && !w.offset)) return 'HINGE_ROTATION'
  if (HEAVY.test(id)) return 'SUPPORTED_REMOVAL'
  if (SNAP.test(id)) return 'CLIP_RELEASE'
  if (PRESSED.test(id)) return 'PRESS_FIT'
  const tilts = r.via.some((w) => w.rotation?.some((x) => Math.abs(x) > 1e-3))
  if (!tilts && r.via.length <= 1) return n?.axis && r.via[0]?.axial !== undefined ? 'LINEAR_EXTRACTION' : r.via.length ? 'LINEAR_EXTRACTION' : 'MULTI_STAGE_EXTRACTION'
  return 'MULTI_STAGE_EXTRACTION'
}
