/**
 * What the eight finals from June 2023 to June 2026 ask, counted by hand on
 * the papers. Shares are averages over the finals, with the same points for
 * every problem of a paper.
 */
export const FINALS = 8

export interface AskedRow {
  readonly en: string
  readonly ca: string
  /** Finals with at least one question of this kind. */
  readonly finals: number
  /** The lesson that covers it. */
  readonly to: string
}

export const asked: readonly AskedRow[] = [
  {
    en: 'A circuit with phasors',
    ca: 'Un circuit amb fasors',
    finals: 8,
    to: '/phasors',
  },
  {
    en: 'Steps or pulses bouncing on a line',
    ca: 'Graons o polsos que reboten en una línia',
    finals: 8,
    to: '/transients',
  },
  {
    en: 'Impedance and standing wave on a line',
    ca: 'Impedància i ona estacionària en una línia',
    finals: 8,
    to: '/standing-waves',
  },
  {
    en: 'A noise chain',
    ca: 'Una cadena de soroll',
    finals: 8,
    to: '/antennas#noise',
  },
  {
    en: 'A quarter-wave match',
    ca: "Una adaptació amb un quart d'ona",
    finals: 7,
    to: '/matching#quarter',
  },
  {
    en: 'A guide that ends in a mismatched horn or load',
    ca: 'Una guia que acaba en una botzina o càrrega desadaptada',
    finals: 7,
    to: '/waveguides#field',
  },
  {
    en: 'Received power',
    ca: 'Potència rebuda',
    finals: 7,
    to: '/antennas#link',
  },
  {
    en: 'Guide wavelength',
    ca: "Longitud d'ona a la guia",
    finals: 6,
    to: '/waveguides#zigzag',
  },
  {
    en: 'Field and power in a guide',
    ca: 'Camp i potència en una guia',
    finals: 6,
    to: '/waveguides#field',
  },
  {
    en: 'Pattern, planes and beamwidth',
    ca: 'Diagrama, plans i ample de feix',
    finals: 6,
    to: '/antennas#pattern',
  },
  {
    en: 'A chain in decibels',
    ca: 'Una cadena en decibels',
    finals: 5,
    to: '/phasors#levels',
  },
  {
    en: 'Cutoffs and dimensions of a guide',
    ca: "Talls i dimensions d'una guia",
    finals: 5,
    to: '/waveguides#modes',
  },
  {
    en: 'A stub, or a line and one element',
    ca: 'Un stub, o una línia i un element',
    finals: 3,
    to: '/matching#element',
  },
]
