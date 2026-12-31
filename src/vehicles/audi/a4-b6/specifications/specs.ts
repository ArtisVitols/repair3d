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
  bulbLow: V('Dipped beam bulb', 'H7, 12 V 55 W', 'wm_headview'),
  bulbHigh: V('Main beam bulb', 'H7, 12 V 55 W', 'wm_headview'),
  bulbSide: V('Side light bulb', '12 V 5 W', 'wm_headview', 'The manual gives no base type. A clear glass-base bulb (W5W) is shown.'),
  bulbSideX: V('Side light bulb', 'H6W, 12 V 6 W', 'wm_xview'),
  bulbXenon: V('Gas discharge bulb', 'D1S, 35 W, igniter built in', 'wm_xview', 'Cars up to about 09.2001 had a D2S with a separate igniter. Read the marking on the old bulb.'),
  bulbTurn: V('Front turn signal bulb', '12 V 21 W, orange', 'wm_headview', 'The manual gives no base type.'),
  bulbFog: R('Front fog light bulb', 'H11, 12 V 55 W', 'cararac_fog', 'From a bulb list for the 8E5 Avant. The manual names no type, so read the marking on the old bulb.'),
  bulbIndicator: R('Side turn signal bulb', 'WY5W, 12 V 5 W', 'cararac_turn', 'From a bulb list for the 8E5 Avant.'),
  bulbBrake: V('Brake and tail light bulb', '12 V 21/5 W', 'wm_rearview', 'Sold as P21/5W.'),
  bulbRearTurn: V('Rear turn signal bulb', '12 V 21 W, orange', 'wm_rearview', 'Sold as PY21W.'),
  bulbReverse: V('Reversing light bulb', '12 V 21 W', 'wm_rearview', 'Sold as P21W.'),
  bulbRearFog: V('Rear fog light bulb', '12 V 21 W', 'wm_rearview', 'Sold as P21W.'),
  rearOrder: U('Order of the bulbs in the carrier', 'No source shows which bulb sits where. Fit each new bulb where the old one of the same type was.'),
  bulbPlate: V('Number plate bulb', '12 V 5 W', 'wm_plate', 'The manual gives no base type. Match the old bulb.'),
  brakeLed: V('Light source', 'LEDs; the complete unit is renewed', 'wm_brake'),
  headlightBolt: V('Headlight to lock carrier', '6 Nm', 'wm_head'),
  headlightTool: R('Headlight bolt drive', 'Torx T30', 's4_head', 'Reported by an owner of a B6 S4 and shown by Hella with an extra-long driver. Not stated in the manual.'),
  ballastX: V('Ballast to headlight', '1.5 Nm', 'wm_xview'),
  ballastB: U('Ballast to rear cover', 'The manual contradicts itself: 1.5 Nm in the exploded view, 1 Nm in the procedure. Confirm in ELSA/erWin before tightening.', 'wm_bballast'),
  motorCap: V('Cap with adjuster wheel', '1.5 Nm', 'wm_bmotor'),
  highVoltage: V('Voltage at the bulb when it ignites', 'above 28,000 V', 'wm_hv'),
  fogBolt: V('Fog light to bumper', '5 Nm', 'wm_fog'),
  fogTool: U('Fog light bolt drive', 'Not stated in the manual. Check the bolt head.', 'wm_fog'),
  rearBolt: V('Rear light to body', '6 Nm', 'wm_rear'),
  rearNut: V('Nut for aligning the rear light', '12 Nm', 'wm_rear'),
  rearTool: R('Rear light bolt drive', '8 mm socket', 'ifixit_tail', 'From a guide that does not say which body it covers.'),
  aim: V('Headlight setting', 'Must be checked after refitting', 'wm_head'),
  cable: U('Cable length, winding direction, tension', 'No reliable source found. The routing shown demonstrates the principle only.'),
}

export const PARTS: Record<'regulator' | 'valeo' | 'cableKit', PartReference> = {
  regulator: { number: '8E0 837 461 B', brand: 'Audi', kind: 'OEM', verification: 'REFERENCE_BASED', sourceId: 'valeo', note: 'Candidate; superseding suffixes (…461 C) exist. Confirm by VIN.' },
  valeo: { number: '850596', brand: 'Valeo', kind: 'AFTERMARKET', verification: 'REFERENCE_BASED', sourceId: 'valeo', note: 'Seller lists front left, without motor, A4 B6 Avant (8E5).' },
  cableKit: { number: 'F-0077-N2', brand: 'You.S', kind: 'AFTERMARKET', verification: 'REFERENCE_BASED', sourceId: 'yous', note: 'Seller lists A4 Avant (8E5, B6).' },
}
