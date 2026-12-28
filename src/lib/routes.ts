export type Unit = {
  readonly number: string
  readonly title: string
  /** One sentence on what the unit covers. */
  readonly tagline: string
  readonly tema: string
  /** Average share of the points of a final. */
  readonly weight: string
  readonly path: string
}

/**
 * The course in syllabus order. Shares are averages over the eight finals
 * from June 2023 to June 2026.
 */
export const units: ReadonlyArray<Unit> = [
  {
    number: '01',
    title: 'Phasors, power, and decibels',
    tagline:
      'Find an unknown load from a scope trace and track power in dBm along a cascade.',
    tema: 'Tema 1',
    weight: '14 % of final points',
    path: '/phasors',
  },
  {
    number: '02',
    title: 'Transients and bounce diagrams',
    tagline:
      'Follow steps and reflections wave by wave from switch-on to DC steady state.',
    tema: 'Tema 2A and 2B',
    weight: '18 % of final points',
    path: '/transients',
  },
  {
    number: '03',
    title: 'Standing waves and the polar $\\rho$-plane',
    tagline:
      'Link rotation on the $\\rho$-plane to voltage envelopes, ROE, impedance, and power.',
    tema: 'Tema 2C',
    weight: '21 % of final points',
    path: '/standing-waves',
  },
  {
    number: '04',
    title: 'Impedance matching',
    tagline:
      'Cancel reflections with quarter-wave sections, stubs, and L-networks.',
    tema: 'Tema 3',
    weight: '12 % of final points',
    path: '/matching',
  },
  {
    number: '05',
    title: 'Rectangular waveguides',
    tagline:
      'Cutoff frequencies, $\\mathrm{TE}_{10}$ dispersion, group velocity, and slotted-line loads.',
    tema: 'Tema 4',
    weight: '14 % of final points',
    path: '/waveguides',
  },
  {
    number: '06',
    title: 'Antennas and receiver noise',
    tagline:
      'Radiation patterns, directivity, Friis link budgets, polarization, and noise cascades.',
    tema: 'Tema 5',
    weight: '20 % of final points',
    path: '/antennas',
  },
]

export type NavItem = {
  readonly to: string
  readonly label: string
}

/** Every unit by its short name, for screens with room for all of them. */
export const unitLinks: ReadonlyArray<NavItem> = [
  { to: '/phasors', label: 'Phasors' },
  { to: '/transients', label: 'Transients' },
  { to: '/standing-waves', label: 'Standing waves' },
  { to: '/matching', label: 'Matching' },
  { to: '/waveguides', label: 'Waveguides' },
  { to: '/antennas', label: 'Antennas' },
]
