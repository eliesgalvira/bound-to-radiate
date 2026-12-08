export type Unit = {
  readonly number: string
  readonly title: string
  /** One sentence on what the unit makes visible. */
  readonly tagline: string
  readonly tema: string
  /** Where the topic is examined, with its share of points when known. */
  readonly weight: string
  readonly path: string | null
}

/**
 * The course in syllabus order. Shares of midterm points are averages over
 * the four midterms from November 2024 to April 2026.
 */
export const units: ReadonlyArray<Unit> = [
  {
    number: '01',
    title: 'Phasors, power and decibels',
    tagline:
      'A time delay becomes a phase shift, and voltage across a resistance becomes power in dBm.',
    tema: 'Tema 1',
    weight: '19 % of midterm points',
    path: null,
  },
  {
    number: '02',
    title: 'Bounces on a line',
    tagline:
      'Track a step bouncing between the generator and the load, one reflection at a time.',
    tema: 'Tema 2A and 2B',
    weight: '27 % of midterm points',
    path: '/transients',
  },
  {
    number: '03',
    title: 'Standing waves and the polar $\\rho$-plane',
    tagline:
      'Read every reflection along a sinusoidal line from a single point turning on a circle.',
    tema: 'Tema 2C',
    weight: '54 % of midterm points',
    path: '/standing-waves',
  },
  {
    number: '04',
    title: 'Impedance matching',
    tagline:
      'Cancel the reflection with a quarter-wave section, a stub or one reactance.',
    tema: 'Tema 3',
    weight: 'Final exam and lab 4',
    path: null,
  },
  {
    number: '05',
    title: 'Rectangular waveguides',
    tagline:
      'Below the cutoff frequency waves die out. Above it, the $\\mathrm{TE}_{10}$ mode zigzags down the guide.',
    tema: 'Tema 4',
    weight: 'Final exam and lab 4',
    path: null,
  },
  {
    number: '06',
    title: 'Antennas and noise',
    tagline:
      'Radiation patterns, the Friis link budget, and the thermal noise a receiver picks up from the sky.',
    tema: 'Tema 5',
    weight: 'Final exam and lab 5',
    path: null,
  },
]

export const navLinks: ReadonlyArray<{
  readonly to: string
  readonly label: string
}> = [
  { to: '/transients', label: 'Bounces' },
  { to: '/standing-waves', label: 'Standing waves' },
  { to: '/exams/june-2026-p3', label: 'Exams' },
]
