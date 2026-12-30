import type { Tool } from '../../../../types'
import { SERVICE_TOOLS } from './serviceTools'
const t = (id: string, name: string, mesh: string | undefined, verification: Tool['verification'], size?: string, note?: string): Tool => ({ id, name, mesh, verification, size, note })
export const TOOLS: Record<string, Tool> = Object.fromEntries([
  t('wedge', 'Plastic trim tool', 'tool_trim_wedge', 'REFERENCE_BASED'),
  t('phillips', 'Phillips screwdriver', 'tool_phillips', 'REFERENCE_BASED', undefined, 'Per 2007-car guide; check the screw head.'),
  t('flat', 'Small flat screwdriver', 'tool_flat_small', 'REFERENCE_BASED'),
  t('t30', 'Torx screwdriver', 'tool_torx_t30', 'VERIFIED', 'T30'),
  t('t25', 'Torx screwdriver', 'tool_torx_t25', 'REFERENCE_BASED', 'T25', 'Per 2007-car guide.'),
  t('torx_ratchet', 'Ratchet, extension and Torx bit', 'tool_ratchet_torx', 'REFERENCE_BASED', 'T45 (check)', 'Size differs between sources.'),
  t('hex_ratchet', 'Ratchet with hex-socket bit', 'tool_ratchet_hex', 'UNKNOWN', 'size not stated', 'The manual says “hexagon socket head bolt” without a size.'),
  t('t30_ratchet', 'Ratchet, extension and Torx bit', 'tool_ratchet_torx', 'REFERENCE_BASED', 'T30', 'Per a guide for 2000–2005 cars.'),
  t('fog_driver', 'Screwdriver to suit the bolt', 'tool_torx_t30', 'UNKNOWN', 'size not stated'),
  t('socket_ratchet', 'Ratchet, extension and socket', 'tool_socket_10', 'REFERENCE_BASED', '8 mm (check)'),
  t('gloves', 'Clean gloves or a lint-free cloth', undefined, 'VERIFIED'),
  t('tape', 'Adhesive tape to protect the paint', undefined, 'VERIFIED'),
  t('hook', 'Pulling hook', undefined, 'VERIFIED', undefined, 'The manual uses special tool 3370.'),
  t('pliers', 'Needle-nose pliers', 'tool_pliers', 'REFERENCE_BASED'),
  t('support', 'Glass support / suction lifter', 'tool_glass_support', 'ILLUSTRATIVE'),
  t('torque', 'Torque wrench, 2–40 Nm range', undefined, 'REFERENCE_BASED'),
  t('hand', 'By hand', undefined, 'ILLUSTRATIVE'),
  ...SERVICE_TOOLS,
].map((x) => [x.id, x]))
