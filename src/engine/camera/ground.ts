/** Views of the whole car keep their height above the workshop floor while the lift moves. */
let apply: ((floor: number) => void) | null = null, last = 0
export const setGroundView = (f: ((floor: number) => void) | null) => { apply = f }
export function followFloor(floor: number) { if (floor !== last) { last = floor; apply?.(floor) } }
export const floorNow = () => last
