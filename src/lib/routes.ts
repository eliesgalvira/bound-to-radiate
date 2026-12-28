import { translator, type Locale } from '@/lib/locale-context.ts'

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
export function unitsFor(locale: Locale): ReadonlyArray<Unit> {
  const t = translator(locale)
  return [
    {
      number: '01',
      title: t('Phasors, power, and decibels', 'Fasors, potència i decibels'),
      tagline: t(
        'Find an unknown load from a scope trace and track power in dBm along a cascade.',
        "Troba una càrrega desconeguda a partir de l'oscil·loscopi i segueix la potència en dBm al llarg d'una cadena.",
      ),
      tema: 'Tema 1',
      weight: t('14 % of final points', '14 % dels punts del final'),
      path: '/phasors',
    },
    {
      number: '02',
      title: t(
        'Transients and bounce diagrams',
        'Transitoris i diagrames de rebots',
      ),
      tagline: t(
        'Follow steps and reflections wave by wave from switch-on to DC steady state.',
        'Segueix graons i reflexions ona a ona des de la connexió fins al règim permanent de CC.',
      ),
      tema: t('Tema 2A and 2B', 'Tema 2A i 2B'),
      weight: t('18 % of final points', '18 % dels punts del final'),
      path: '/transients',
    },
    {
      number: '03',
      title: t(
        'Standing waves and the polar $\\rho$-plane',
        'Ones estacionàries i el pla polar $\\rho$',
      ),
      tagline: t(
        'Link rotation on the $\\rho$-plane to voltage envelopes, ROE, impedance, and power.',
        "Connecta la rotació al pla $\\rho$ amb l'envolupant de tensió, la ROE, la impedància i la potència.",
      ),
      tema: 'Tema 2C',
      weight: t('21 % of final points', '21 % dels punts del final'),
      path: '/standing-waves',
    },
    {
      number: '04',
      title: t('Impedance matching', "Adaptació d'impedàncies"),
      tagline: t(
        'Cancel reflections with quarter-wave sections, stubs, and L-networks.',
        'Cancel·la reflexions amb adaptadors $\\lambda/4$, stubs i xarxes en L.',
      ),
      tema: 'Tema 3',
      weight: t('12 % of final points', '12 % dels punts del final'),
      path: '/matching',
    },
    {
      number: '05',
      title: t('Rectangular waveguides', "Guies d'ona rectangulars"),
      tagline: t(
        'Cutoff frequencies, $\\mathrm{TE}_{10}$ dispersion, group velocity, and slotted-line loads.',
        'Freqüències de tall, dispersió $\\mathrm{TE}_{10}$, velocitat de grup i mesura amb línia ranurada.',
      ),
      tema: 'Tema 4',
      weight: t('14 % of final points', '14 % dels punts del final'),
      path: '/waveguides',
    },
    {
      number: '06',
      title: t('Antennas and receiver noise', 'Antenes i soroll del receptor'),
      tagline: t(
        'Radiation patterns, directivity, Friis link budgets, polarization, and noise cascades.',
        "Diagrames de radiació, directivitat, balanços d'enllaç de Friis, polarització i cadenes de soroll.",
      ),
      tema: 'Tema 5',
      weight: t('20 % of final points', '20 % dels punts del final'),
      path: '/antennas',
    },
  ]
}

export const units: ReadonlyArray<Unit> = unitsFor('ca')

export type NavItem = {
  readonly to: string
  readonly label: string
}

/** Every unit by its short name, for screens with room for all of them. */
export function unitLinksFor(locale: Locale): ReadonlyArray<NavItem> {
  const t = translator(locale)
  return [
    { to: '/phasors', label: t('Phasors', 'Fasors') },
    { to: '/transients', label: t('Transients', 'Transitoris') },
    { to: '/standing-waves', label: t('Standing waves', 'Estacionàries') },
    { to: '/matching', label: t('Matching', 'Adaptació') },
    { to: '/waveguides', label: t('Waveguides', "Guies d'ona") },
    { to: '/antennas', label: t('Antennas', 'Antenes') },
  ]
}
