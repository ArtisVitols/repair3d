import type { TechnicalSpecification } from '../../../../types'
import { SERVICE as S } from '../specifications/serviceSpecs'
/** `km`/`months` only where a source names them. Items without either are judged by condition. */
export interface MaintenanceItem { id: string; name: string; km?: number; months?: number; spec?: TechnicalSpecification; kind: 'schedule' | 'condition'; hint: string; procedure?: string }
export const MAINTENANCE: MaintenanceItem[] = [
  { id: 'oil', name: 'Engine oil and filter', km: 15000, months: 12, spec: S.oilInterval, kind: 'schedule', hint: 'LongLife service only with the right oil and if the car is set to it.', procedure: 'oil-change' },
  { id: 'air', name: 'Engine air filter', km: 90000, spec: S.airInterval, kind: 'schedule', hint: 'Sooner on dusty roads.', procedure: 'air-filter' },
  { id: 'cabin', name: 'Pollen filter', km: 30000, months: 24, spec: S.pollenInterval, kind: 'schedule', hint: 'Best before the pollen season.', procedure: 'cabin-filter' },
  { id: 'fuel', name: 'Fuel filter', km: 60000, spec: S.fuelInterval, kind: 'schedule', hint: 'Drain water in between if the fuel is poor.', procedure: 'fuel-filter' },
  { id: 'brake-fluid', name: 'Brake fluid', months: 24, spec: S.brakeFluidInterval, kind: 'schedule', hint: 'It takes up water even if the car is not driven.', procedure: 'brake-bleeding' },
  { id: 'timing', name: 'Timing belt', km: 120000, spec: S.timingBelt, kind: 'schedule', hint: 'Not covered by a procedure here. A torn timing belt destroys the engine.' },
  { id: 'pads-front', name: 'Front pads and discs', kind: 'condition', hint: 'Measure at every wheel change.', procedure: 'pads-front' },
  { id: 'pads-rear', name: 'Rear pads and discs', kind: 'condition', hint: 'Measure at every wheel change.', procedure: 'pads-rear' },
  { id: 'handbrake', name: 'Handbrake', kind: 'condition', hint: 'Check holding and release on a slope.', procedure: 'handbrake-inspection' },
  { id: 'belt', name: 'Ribbed belt', kind: 'condition', hint: 'Look for cracks, shine and loose threads.', procedure: 'belt-inspection' },
  { id: 'steering', name: 'Power steering fluid', kind: 'condition', hint: 'Check level and look for leaks.', procedure: 'ps-fluid-check' },
  { id: 'sunroof', name: 'Sunroof drains', kind: 'condition', hint: 'Check when leaves fall, or if the headliner is damp.', procedure: 'sunroof-drains' },
  { id: 'plenum', name: 'Plenum chamber drains', kind: 'condition', hint: 'Check in autumn and at every battery change.', procedure: 'plenum-inspection' },
]
