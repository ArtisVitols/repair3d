import { useSyncExternalStore } from 'react'
const q = () => window.matchMedia('(min-width: 1100px)')
export const useIsWide = () => useSyncExternalStore((f) => { const m = q(); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, () => q().matches)
