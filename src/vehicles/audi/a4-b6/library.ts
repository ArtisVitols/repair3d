import type { RepairProcedure, SystemId } from '../../../types'
/** Headings of the repair library. */
export const SYSTEMS: { id: SystemId; name: string }[] = [
  { id: 'engine', name: 'Engine and lubrication' }, { id: 'filters', name: 'Filters and maintenance' }, { id: 'wheels', name: 'Wheels and tyres' }, { id: 'suspension', name: 'Suspension' }, { id: 'front_brakes', name: 'Front brakes' }, { id: 'rear_brakes', name: 'Rear brakes' }, { id: 'hydraulics', name: 'Brake hydraulics' }, { id: 'parking_brake', name: 'Parking brake' }, { id: 'steering', name: 'Steering' }, { id: 'doors', name: 'Doors and windows' }, { id: 'sunroof', name: 'Sunroof' }, { id: 'drainage', name: 'Water drainage' }, { id: 'lights', name: 'Lighting' },
]
export const systemOf = (p: RepairProcedure): SystemId => p.system ?? (p.group === 'lights' ? 'lights' : 'doors')
/** Difference notices of the vehicle set-up that matter for a system. */
export const CONCERNS: Partial<Record<SystemId, string[]>> = { front_brakes: ['front_brakes'], rear_brakes: ['rear_brakes'], hydraulics: ['front_brakes', 'rear_brakes'], parking_brake: ['rear_brakes', 'drive'], wheels: ['drive'], suspension: ['drive'], sunroof: ['sunroof'], filters: ['gearbox'], engine: ['gearbox'] }
