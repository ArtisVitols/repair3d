import { vi } from 'vitest'
vi.stubGlobal('window', { innerWidth: 1440, innerHeight: 900, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) })
