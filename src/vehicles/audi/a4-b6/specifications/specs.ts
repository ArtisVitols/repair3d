import type { PartReference, TechnicalSpecification } from '../../../../types'

const V = (label: string, value: string, sourceId: string, note?: string): TechnicalSpecification => ({ label, value, verification: 'VERIFIED', sourceId, note })
const R = (label: string, value: string, sourceId: string, note?: string): TechnicalSpecification => ({ label, value, verification: 'REFERENCE_BASED', sourceId, note })
const U = (label: string, note: string, sourceId?: string): TechnicalSpecification => ({ label, value: 'Not verified', verification: 'UNKNOWN', note, sourceId })

/** Values taken from the 8E workshop manual unless marked otherwise. */
export const SPECS = {
  frameFitted: V('Fitted bolts 6 and 9', '32 Nm', 'wm_frame'),
  frame4: V('Bolt 4 (door end face)', '32 Nm', 'wm_frame'),
  frame8: U('Bolt 8', 'The manual contradicts itself: 10 Nm in the call-out, 32 Nm in the procedure. Confirm in ELSA/erWin before tightening.', 'wm_frame'),
  frame10: R('Bolt 10', '10 Nm', 'wm_frame', 'Given in the procedure text only; the call-out list has no entry for it.'),
  rail: V('Rail flange bolts 7', '6 Nm', 'wm_frame'),
  regulatorScrew: V('Countersunk regulator screws', '6 Nm', 'wm_glass'),
  glass: V('Glass clamp bolts (hex socket)', '4 Nm', 'wm_glass'),
  motor: V('Motor bolts (T30)', '3.5 Nm', 'wm_motor'),
  frameTool: R('Frame bolt drive', 'Torx T45', 'one_a', 'Seen on a 2007 car; an owner write-up for the B6 mentions T40. Check the bolt head.'),
  railTool: R('Rail bolt drive', 'Torx T25', 'one_a', 'Seen on a 2007 car.'),
  trimScrews: R('Door trim screws', '4 upper + 2 under the pull', 'one_a', 'Seen on a 2007 car; count and drive may differ on a 2004 car.'),
  trimTorque: U('Door trim screw torque', 'No 8E5 figure found.'),
  clips: U('Number and position of trim clips', 'No parts-catalogue view was accessible. Clips shown are illustrative.'),
  speakerTool: U('Speaker screw drive', 'The reference guide names T35 on removal and T25 on refitting.', 'one_a'),
  init: V('Basic setting', 'Ignition on, then off; raise glass fully and hold the switch about 2 s', 'wm_motor'),
  cable: U('Cable length, winding direction, tension', 'No reliable source found. The routing shown demonstrates the principle only.'),
}

export const PARTS: Record<'regulator' | 'valeo' | 'cableKit', PartReference> = {
  regulator: { number: '8E0 837 461 B', brand: 'Audi', kind: 'OEM', verification: 'REFERENCE_BASED', sourceId: 'valeo', note: 'Candidate; superseding suffixes (…461 C) exist. Confirm by VIN.' },
  valeo: { number: '850596', brand: 'Valeo', kind: 'AFTERMARKET', verification: 'REFERENCE_BASED', sourceId: 'valeo', note: 'Seller lists front left, without motor, A4 B6 Avant (8E5).' },
  cableKit: { number: 'F-0077-N2', brand: 'You.S', kind: 'AFTERMARKET', verification: 'REFERENCE_BASED', sourceId: 'yous', note: 'Seller lists A4 Avant (8E5, B6).' },
}
