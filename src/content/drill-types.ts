import type { LinkSpec } from '@/domain/antennas/link.ts'
import type { NoiseStageSpec } from '@/domain/antennas/noise.ts'
import type { CutShape } from '@/domain/antennas/patterns.ts'
import type { Amplitude } from '@/domain/lines/sinusoidal.ts'
import type { MatchNetwork } from '@/domain/matching/networks.ts'

/**
 * Exam-drill schema. Content lives in `drills.ts` (antennas) and in
 * `drills-circuits.ts`, `drills-matching.ts`, `drills-guides.ts` and
 * `drills-receiver.ts`, one builder per drill, `(locale) => Drill`; the page
 * renders it and owns the session score. Every number in a `check`,
 * `equation` or `result` comes from `src/domain/`.
 *
 * Strings are already localized by the builder. Prose strings go through
 * `MathText` (inline `$...$`), `equation` and `result` through `MathBlock`
 * (raw TeX, no dollars).
 */

export type Locale = 'en' | 'ca'

/** The study path runs in syllabus order, from the circuits to the noise. */
export type DrillTopic =
  | 'circuits'
  | 'matching'
  | 'guides'
  | 'pattern'
  | 'directivity'
  | 'polarization'
  | 'link'
  | 'noise'

/**
 * Where a drill comes from.
 * - `past-exam`: a real past exam on disk. `label` names it without any
 *   course code, university or instructor.
 * - `collection`: a problem of the course collection whose result is printed
 *   in its solutions. `detail` gives the problem number and the page.
 * - `practice`: the preliminary study of a lab session. It has no printed
 *   answers, so the results are the engine's.
 * - `exam-style`: written for this app, with its own data. `detail` says how
 *   often the finals ask that kind of question.
 */
export type DrillSource =
  | {
      readonly kind: 'past-exam'
      readonly label: string
      readonly detail: string
    }
  | {
      readonly kind: 'collection'
      readonly label: string
      readonly detail: string
    }
  | {
      readonly kind: 'practice'
      readonly label: string
      readonly detail: string
    }
  | {
      readonly kind: 'exam-style'
      readonly detail: string
    }

/**
 * What the student commits to before the solution of a part is revealed.
 * Numeric answers are accepted within a relative `tolerance` (0.02 = 2 %)
 * of `answer`; `unit` is shown next to the input.
 */
export type DrillCheck =
  | {
      readonly kind: 'numeric'
      readonly answer: number
      readonly tolerance: number
      readonly unit: string
    }
  | {
      readonly kind: 'choice'
      readonly options: readonly string[]
      readonly correct: number
    }

export interface DrillGiven {
  readonly label: string
  readonly value: string
}

export interface DrillPart {
  readonly id: string
  /** Short label as the exam would print it: `a)`, `b)`. */
  readonly label: string
  readonly question: string
  readonly check: DrillCheck
  /** Study mode only: one nudge that does not give the answer away. */
  readonly hint: string
  /**
   * The motivated explanation, revealed after the attempt: the plain question
   * this quantity answers, why it has to take this form (from the figure),
   * and what the naive alternative would give.
   */
  readonly why: string
  /** Solution steps, TeX for `MathBlock`. */
  readonly equation: string
  readonly result: string
  /** The trap examiners set on this part, if any. */
  readonly trap?: string
  /**
   * Initial state for the figure when this part is open. Keys are the
   * slider keys of the figure (see `DrillVisual`), values override the
   * drill-level defaults.
   */
  readonly preset?: Readonly<Record<string, number>>
  /** Which element of the figure to highlight (per figure, see below). */
  readonly focus?: string
  /** Id of an earlier part whose answer this question would give away. */
  readonly after?: string
}

/** One plane through the maximum of a pattern, for `pattern-cut`. */
export interface PatternCut {
  readonly id: string
  /** Tab label, for example `Plane XZ`. */
  readonly label: string
  readonly shape: CutShape
  /** The spherical angle that sweeps this cut. */
  readonly angleSymbol: 'θ' | 'φ'
  /** Axis drawn at 0° of the cut, and at 90°. */
  readonly zeroAxis: string
  readonly quarterAxis: string
  /** t on this cut, TeX, printed next to the tab. */
  readonly formula: string
}

/**
 * Interactive figure attached to a drill. The figure starts from these
 * values, the student can move the sliders, and a part's `preset` resets
 * them when that part opens. The full drawing spec, with axis labels in both
 * languages, is `visual-spec.md` next to the QA renders.
 *
 * - `pattern-cut`: polar plot of the normalized power pattern
 *   $t = \wp/\wp_{\max}$ on one plane, radius linear in $t$ from 0 to 1, with
 *   the half-power circle $t = 0.5$ and the two radii that bound the
 *   $-3$ dB beam. `cuts` are the planes (tabs); `cut` is the index shown
 *   first. Sliders: `probeDeg` (the direction being read), `n` (exponent,
 *   only when the active cut is `cos-n`), `cut` (tab index). With
 *   `showDirectivity` the readout adds the exact $D = 2(n+1)$ and the
 *   approximate $D \approx 4\pi/\Delta\theta^2$ of the `cos-n` cut. Computed
 *   by `cutValue`, `cutReadout`, `cosPowerDirectivity` and
 *   `directivityFromBeamwidths` in `src/domain/antennas/patterns.ts`.
 *   focus: `maximum` | `half-power` | `beamwidth` | `probe` | `directivity`.
 * - `beam-area`: every direction of space as a square of $4\pi$ sr
 *   ($41\,253$ square degrees) and the beam as a patch of `widthADeg` by
 *   `widthBDeg` inside it; $D \approx 4\pi/(\Delta_A\Delta_B)$ is how many
 *   patches fill the square. With `frequencyHz` the readout adds
 *   $A_{ef} = \lambda^2 D/4\pi$. Sliders: `widthADeg`, `widthBDeg`. Computed
 *   by `beamArea` (patterns.ts) and `effectiveArea` (link.ts).
 *   focus: `patch` | `sphere` | `directivity` | `area`.
 * - `polarization`: two linear antennas seen along the line that joins
 *   them, one turned `alphaDeg`; the received field is the projection
 *   $E\cos\alpha$, and the curve $C_p = \cos^2\alpha$ carries a marker. The
 *   detector panel converts $C_p$ to the reading
 *   $V = V_{\max} + \kappa\,10\log C_p$ and greys it out below 0.9 V or
 *   above 1.9 V. Slider: `alphaDeg`. Computed by `polarizationCoefficient`,
 *   `detectorVoltage` and `detectorInRange` in polarization.ts.
 *   focus: `aligned` | `projection` | `curve` | `detector` | `range`.
 * - `link-ladder`: the link as rungs of a ladder in dB, one factor per
 *   rung, from the generator to the receiver (see `linkLadder` in link.ts
 *   for the rung ids). `link` is the engine's own spec. Sliders:
 *   `distanceM`, `patternDb`, `polarizationDeg`, which replace the fields of
 *   the same name in `link`. `sliders` lists the ones this drill shows.
 *   focus: a rung id (`available` | `delivered` | `radiated` | `eirp` |
 *   `toward` | `density` | `captured` | `polarized` | `ohmic` | `received`)
 *   or `field` for the rms field readout.
 * - `noise-chain`: the receiver as blocks in a row, each with its own
 *   equivalent temperature, and under them one stacked bar of what each
 *   block adds once moved to the antenna, on top of $T_a$. Sliders:
 *   `antennaTemperatureK`, `gainDb` (gain of the first amplifier),
 *   `lossDb` (loss of the first line). Computed by `noiseChain` in noise.ts.
 *   focus: `sky` (the $T_a$ segment) | a stage `id` | `total` | `output`.
 * - `phasor-circuit`: $V_g$, $V_L$ and the drop in $R_g$ as arrows, next to
 *   the two scope traces. Sliders: `vMagnitude`, `delayNs`.
 *   focus: `delay` | `phasors` | `load` | `power`.
 * - `level-chain`: the level after each cable and amplifier, in dBm.
 *   Sliders: `metres` (first cable), `gainDb` (first amplifier).
 *   focus: `input` | a stage `id`, whose level is hidden in the drill.
 * - `matching`: the network as a circuit and as a path on the ρ-plane.
 *   Presets: `solution` (0 or 1), `stage`, how many steps are drawn, and
 *   `network: -1` to leave the network for the student to pick.
 *   focus: `load` | `first` | `second` | `centre`.
 * - `waveguide`: frequency against β for each mode, and the TE10 field.
 *   Presets: `frequencyGhz`, `aMm`.
 *   focus: `cutoffs` | `wavelength` | `velocity` | `impedance`.
 * - `slotted-line`: the field a probe reads with a metal plate and with the
 *   load. Presets: `shiftMm`, `roe`.
 *   focus: `spacing` | `ratio` | `shift` | `power`.
 *
 * In a drill these last five keep their numbers behind a button.
 */
export type DrillVisual =
  | {
      readonly kind: 'pattern-cut'
      readonly title: string
      readonly cuts: readonly PatternCut[]
      readonly cut: number
      readonly n: number
      readonly probeDeg: number
      readonly showDirectivity: boolean
    }
  | {
      readonly kind: 'beam-area'
      readonly title: string
      readonly widthADeg: number
      readonly widthBDeg: number
      readonly labelA: string
      readonly labelB: string
      /** For the effective area readout, or null to leave it out. */
      readonly frequencyHz: number | null
    }
  | {
      readonly kind: 'polarization'
      readonly title: string
      readonly alphaDeg: number
      /** Detector reading with the antennas aligned, mV. */
      readonly vMaxMv: number
      readonly kappaMvPerDb: number
    }
  | {
      readonly kind: 'link-ladder'
      readonly title: string
      readonly link: LinkSpec
      readonly sliders: readonly (
        | 'distanceM'
        | 'patternDb'
        | 'polarizationDeg'
      )[]
    }
  | {
      readonly kind: 'noise-chain'
      readonly title: string
      readonly antennaTemperatureK: number
      readonly stages: readonly (NoiseStageSpec & { readonly label: string })[]
      readonly bandwidthHz: number | null
      /** Signal a lossless antenna would deliver, W, or null if not given. */
      readonly signalW: number | null
      readonly sliders: readonly ('antennaTemperatureK' | 'gainDb' | 'lossDb')[]
    }
  | {
      readonly kind: 'phasor-circuit'
      readonly title: string
      readonly vg: number
      readonly rg: number
      readonly frequencyHz: number
      readonly amplitude: Amplitude
      /** What the scope shows on the load when the figure opens. */
      readonly vMagnitude: number
      readonly delayNs: number
    }
  | {
      readonly kind: 'level-chain'
      readonly title: string
      readonly inputDbm: number
      /** For the level in dBµV. */
      readonly z0: number
      readonly stages: readonly LevelStage[]
    }
  | {
      readonly kind: 'matching'
      readonly title: string
      readonly z0: number
      readonly rl: number
      readonly xl: number
      readonly network: MatchNetwork
      /** The networks the reader can switch to. */
      readonly networks: readonly MatchNetwork[]
      /** For the value of the coil or capacitor, or null to leave it out. */
      readonly frequencyHz: number | null
      /** Adds the slider that moves the frequency off the design. */
      readonly detune: boolean
    }
  | {
      readonly kind: 'waveguide'
      readonly title: string
      readonly aMm: number
      readonly bMm: number
      readonly epsilonR: number
      readonly frequencyGhz: number
      readonly fMaxGhz: number
      /** For the field it produces, or null to leave it out. */
      readonly powerW: number | null
      readonly showWallLoss: boolean
    }
  | {
      readonly kind: 'slotted-line'
      readonly title: string
      readonly aMm: number
      readonly bMm: number
      readonly epsilonR: number
      readonly frequencyGhz: number
      readonly shiftMm: number
      readonly roe: number
      /** Largest rms field on the guide, V/m, or null if not given. */
      readonly eMax: number | null
    }

export type LevelStage =
  | {
      readonly id: string
      readonly label: string
      readonly kind: 'amplifier'
      readonly gainDb: number
    }
  | {
      readonly id: string
      readonly label: string
      readonly kind: 'cable'
      readonly dbPerMetre: number
      readonly metres: number
    }

export interface Drill {
  readonly id: string
  /** Short code shown in the drill picker, for example `A1`. */
  readonly code: string
  readonly topic: DrillTopic
  readonly title: string
  /** The plain question the whole problem answers, one sentence. */
  readonly scene: string
  readonly source: DrillSource
  /**
   * The statement, one entry per paragraph. In `ca` it is the text as
   * printed, in the language of `statementLang`; in `en` it is a
   * translation.
   */
  readonly statement: readonly string[]
  /** Language of `statement`, for the `lang` attribute. */
  readonly statementLang: 'ca' | 'es' | 'en'
  readonly givens: readonly DrillGiven[]
  readonly parts: readonly DrillPart[]
  readonly visual: DrillVisual
}
