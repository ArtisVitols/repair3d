import type { Assembly } from '../../../../types'
import { COMPONENTS } from '../components/catalog'
const a = (id: string, name: string, children: string[] = [], description?: string): Assembly => ({ id, name, description, children: [...children, ...COMPONENTS.filter((c) => c.parent === id).map((c) => c.id)] })
export const ASSEMBLIES: Record<string, Assembly> = Object.fromEntries([
  a('vehicle', 'Audi A4 Avant (8E5)', ['door_fl', 'lights', 'exterior', 'tailgate', 'doors', 'glazing', 'wheels', 'cabin', 'cargo', 'engine_bay']),
  a('door_fl', 'Front left door', ['door_fl_trim', 'door_fl_shell', 'door_fl_frame', 'door_fl_regulator', 'door_fl_electrics', 'door_fl_fasteners'], 'Fully detailed demonstration assembly.'),
  a('door_fl_trim', 'Interior trim'), a('door_fl_shell', 'Door structure and lock'), a('door_fl_frame', 'Window frame and glass'), a('door_fl_regulator', 'Window regulator'), a('door_fl_electrics', 'Electrics'), a('door_fl_fasteners', 'Fasteners'),
  a('lights', 'Lights', ['lights_front_l', 'lights_front_r', 'lights_fog', 'lights_side', 'lights_rear_l', 'lights_rear_r', 'lights_plate', 'lights_high'], 'All lamps with their bulbs.'), a('lights_front_l', 'Headlight assembly, left'), a('lights_front_r', 'Headlight assembly, right'), a('lights_fog', 'Front fog lights'), a('lights_side', 'Side turn signals'), a('lights_rear_l', 'Rear light assembly, left'), a('lights_rear_r', 'Rear light assembly, right'), a('lights_plate', 'Number plate lights'), a('lights_high', 'Upper brake light'),
  a('exterior', 'Exterior'), a('tailgate', 'Tailgate'), a('doors', 'Other doors', ['door_fr', 'door_rl', 'door_rr']), a('door_fr', 'Front right door'), a('door_rl', 'Rear left door'), a('door_rr', 'Rear right door'),
  a('glazing', 'Glazing'), a('wheels', 'Wheels and brakes'), a('cabin', 'Interior'), a('cargo', 'Load compartment'), a('engine_bay', 'Engine compartment'),
].map((x) => [x.id, x]))
export function leaves(id: string): string[] { const n = ASSEMBLIES[id]; return n ? n.children.flatMap(leaves) : [id] }
