import { detail } from './assembly/detail'
import { quality } from '../components/viewport/quality'
import { useApp } from '../stores/app'
import { useRepair } from '../stores/repair'
import * as actions from './actions'
import * as camera from './camera/controller'
import { channels, frame, rig } from './runtime'
import { byComponent } from './assembly/visibility'
import { PROCEDURES } from '../vehicles/audi/a4-b6/repairs'
import { SIMULATIONS } from '../vehicles/audi/a4-b6/systems'
import { stepDuration } from './animation/timeline'

/** Read-only style handle for the browser tests and for debugging in the console. */
declare global { interface Window { __repair3d?: unknown } }
window.__repair3d = { procedures: PROCEDURES, simulations: SIMULATIONS, stepDuration, app: useApp, repair: useRepair, actions, camera, channels, rig, frame, quality, detail, byComponent }
