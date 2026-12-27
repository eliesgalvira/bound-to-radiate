export type Unit = {
  readonly number: string
  readonly title: string
  /** One sentence on what the unit makes visible. */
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
    title: 'Phasors, power and decibels',
    tagline: 'Read a time delay as a phase angle and express power in dBm.',
    tema: 'Tema 1',
    weight: '14 % of final points',
    path: '/phasors',
  },
  {
    number: '02',
    title: 'Bounces on a line',
    tagline:
      'How soon can the generator tell what sits at the far end of the line?',
    tema: 'Tema 2A and 2B',
    weight: '18 % of final points',
    path: '/transients',
  },
  {
    number: '03',
    title: 'Standing waves and the polar $\\rho$-plane',
    tagline: 'How can two moving waves leave a voltage minimum standing still?',
    tema: 'Tema 2C',
    weight: '21 % of final points',
    path: '/standing-waves',
  },
  {
    number: '04',
    title: 'Impedance matching',
    tagline:
      'Cancel the reflection with a quarter-wave section, a stub or one reactance.',
    tema: 'Tema 3',
    weight: '12 % of final points',
    path: '/matching',
  },
  {
    number: '05',
    title: 'Rectangular waveguides',
    tagline:
      'Below the cutoff frequency waves die out. Above it, the $\\mathrm{TE}_{10}$ mode zigzags down the guide.',
    tema: 'Tema 4',
    weight: '14 % of final points',
    path: '/waveguides',
  },
  {
    number: '06',
    title: 'Antennas and noise',
    tagline:
      'Trace a signal from a transmitting antenna to a receiver through sky noise.',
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
  { to: '/transients', label: 'Bounces' },
  { to: '/standing-waves', label: 'Standing waves' },
  { to: '/matching', label: 'Matching' },
  { to: '/waveguides', label: 'Waveguides' },
  { to: '/antennas', label: 'Antennas' },
]
