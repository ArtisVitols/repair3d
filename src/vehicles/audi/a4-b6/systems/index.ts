import type { Simulation } from '../../../../engine/systems/types'
import { brakesWork, brakeWear, handbrakeWorks } from './brakes'
import { airFilter, cabinFilter, filterCompare, fuelFilter, oilCircuit, oilLevel } from './engine'
import { beltDrive, powerSteering } from './steering'
import { headlightWorks, reflectorWear } from './lamps'
import { rearAxle } from './suspension'
import { turboWorks } from './turbo'
import { plenumWater, sunroofDrains } from './water'
/** Interactive demonstrations, in the order of the library. */
export const SIMULATIONS: Simulation[] = [oilCircuit, oilLevel, turboWorks, airFilter, cabinFilter, fuelFilter, filterCompare, brakesWork, brakeWear, handbrakeWorks, rearAxle, powerSteering, beltDrive, headlightWorks, reflectorWear, sunroofDrains, plenumWater]
