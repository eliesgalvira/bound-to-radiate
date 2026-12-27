import { describe, expect, it } from 'vitest'
import { abs, complex, type Complex, div, ONE } from '@/domain/lines/complex.ts'
import {
  applyStep,
  designMatch,
  detune,
  lineBetweenPhases,
  type MatchNetwork,
  nodeImpedances,
  reflection,
  returnLossOf,
  stepTrack,
  stubLength,
} from './networks.ts'

const NETWORKS: readonly MatchNetwork[] = [
  'shunt-quarter',
  'series-quarter',
  'quarter-shunt',
  'line-quarter',
  'line-shunt',
  'line-series',
  'l-shunt-first',
  'l-series-first',
]

const LOADS: readonly Complex[] = [
  complex(0.3, 0.4),
  complex(0.3, -1.8),
  complex(2.4, 1.1),
  complex(1.7, -0.9),
  complex(0.6, 0),
  complex(3, 0),
]

function solutions(network: MatchNetwork, zL: Complex) {
  const design = designMatch(network, zL)
  return design.ok ? design.solutions : []
}

const lastNode = (nodes: readonly Complex[]) => nodes.at(-1) ?? complex(0)

describe('every network ends at the centre', () => {
  for (const network of NETWORKS) {
    it(network, () => {
      let solved = 0
      for (const zL of LOADS) {
        for (const { steps } of solutions(network, zL)) {
          solved += 1
          const end = lastNode(nodeImpedances(zL, steps))
          expect(end.re).toBeCloseTo(1, 9)
          expect(end.im).toBeCloseTo(0, 9)
          for (const step of steps) {
            if (step.kind === 'line') {
              expect(step.lengthWl).toBeGreaterThanOrEqual(0)
              expect(step.lengthWl).toBeLessThan(0.5)
              expect(step.zc).toBeGreaterThan(0)
            }
          }
        }
      }
      expect(solved).toBeGreaterThan(0)
    })
  }
})

describe('where each L network works', () => {
  it('has the parallel element on the load only if g < 1', () => {
    expect(designMatch('l-shunt-first', complex(2, 0)).ok).toBe(true)
    expect(designMatch('l-shunt-first', complex(0.5, 0))).toEqual({
      ok: false,
      reason: 'region',
    })
  })

  it('has the series element on the load only if r < 1', () => {
    expect(designMatch('l-series-first', complex(0.5, 0)).ok).toBe(true)
    expect(designMatch('l-series-first', complex(2, 0))).toEqual({
      ok: false,
      reason: 'region',
    })
  })

  it('always has at least one of the two', () => {
    for (const zL of LOADS) {
      expect(
        designMatch('l-shunt-first', zL).ok ||
          designMatch('l-series-first', zL).ok,
      ).toBe(true)
    }
  })

  it('refuses a load that absorbs nothing', () => {
    expect(designMatch('line-shunt', complex(0, 1))).toEqual({
      ok: false,
      reason: 'reactive',
    })
  })
})

describe('closed forms', () => {
  // The parallel case for a load r = 2 on Z₀ = 1: y = 0.5, so the total
  // susceptance is √(0.5·0.5) = 0.5 and x = 0.5/(0.25 + 0.25) = 1.
  it('solves the L network of z = 2 by hand', () => {
    const [first] = solutions('l-shunt-first', complex(2, 0))
    expect(first?.steps[0]).toMatchObject({ kind: 'shunt' })
    const [shunt, series] = first?.steps ?? []
    expect(shunt?.kind === 'shunt' ? shunt.b : 0).toBeCloseTo(0.5, 12)
    expect(series?.kind === 'series' ? series.x : 0).toBeCloseTo(1, 12)
  })

  // The sheet: B₁ = ±2|ρ|/√(1 − |ρ|²), and with the angles in radians
  // ℓ = (λ/4π)(±π/2 ± atan(|B₁|/2) + φ_L).
  it('agrees with the B₁ and ℓ formulas of the sheet', () => {
    const zL = complex(0.4, 0.7)
    const rho = reflection(zL)
    const mag = abs(rho)
    const phase = Math.atan2(rho.im, rho.re)
    const b1 = (2 * mag) / Math.sqrt(1 - mag ** 2)
    const lengths = [1, -1].map((sign) => {
      const l =
        (sign * (Math.PI / 2 + Math.atan(b1 / 2)) + phase) / (4 * Math.PI)
      return l < 0 ? l + 0.5 : l
    })
    solutions('line-shunt', zL).forEach(({ steps }, i) => {
      const [line, element] = steps
      expect(line?.kind === 'line' ? line.lengthWl : -1).toBeCloseTo(
        lengths[i] ?? -1,
        12,
      )
      const y = div(ONE, applyStep(zL, line ?? { kind: 'shunt', b: 0 }))
      expect(y.re).toBeCloseTo(1, 12)
      expect(Math.abs(y.im)).toBeCloseTo(b1, 12)
      expect(element?.kind === 'shunt' ? element.b : 0).toBeCloseTo(-y.im, 12)
    })
  })

  it('gives a quarter wave the impedance √(Z₀ R)', () => {
    const [only] = solutions('shunt-quarter', complex(4, 0))
    expect(only?.steps[1]).toEqual({ kind: 'line', lengthWl: 0.25, zc: 2 })
  })
})

describe('stubs', () => {
  it('needs λ/8 for a unit susceptance', () => {
    expect(stubLength(-1, 'short')).toBeCloseTo(0.125, 12)
    expect(stubLength(1, 'open')).toBeCloseTo(0.125, 12)
    expect(stubLength(1, 'short')).toBeCloseTo(0.375, 12)
    expect(stubLength(-1, 'open')).toBeCloseTo(0.375, 12)
  })

  it('separates the open and the shorted stub by λ/4', () => {
    for (const b of [-2.2, -0.4, 0.7, 3.1]) {
      const gap = Math.abs(stubLength(b, 'open') - stubLength(b, 'short'))
      expect(gap).toBeCloseTo(0.25, 12)
    }
  })
})

describe('tracks', () => {
  it('starts at the load and ends at the next node', () => {
    const zL = complex(0.4, 0.7)
    const step = { kind: 'line', lengthWl: 0.18, zc: 1 } as const
    const track = stepTrack(zL, step)
    expect(track[0]?.re).toBeCloseTo(reflection(zL).re, 12)
    expect(track.at(-1)?.im).toBeCloseTo(reflection(applyStep(zL, step)).im, 12)
    for (const rho of track) {
      expect(abs(rho)).toBeCloseTo(abs(reflection(zL)), 12)
    }
  })

  it('turns clockwise by the length of line between two phases', () => {
    expect(lineBetweenPhases(0, -Math.PI)).toBeCloseTo(0.25, 12)
    expect(lineBetweenPhases(-Math.PI / 2, 0)).toBeCloseTo(0.375, 12)
  })

  it('reads 6 dB of return loss for a load of three times Z₀', () => {
    expect(returnLossOf(complex(3, 0))).toBeCloseTo(20 * Math.log10(2), 12)
  })
})

describe('away from the design frequency', () => {
  const steps = [
    { kind: 'line', lengthWl: 0.1, zc: 1 },
    { kind: 'shunt', b: 0.8 },
    { kind: 'series', x: -0.8 },
  ] as const

  it('changes nothing at ratio 1', () => {
    for (const step of steps) expect(detune(step, 1)).toEqual(step)
  })

  it('stretches lines and follows C and L', () => {
    expect(steps.map((step) => detune(step, 1.25))).toEqual([
      { kind: 'line', lengthWl: 0.125, zc: 1 },
      { kind: 'shunt', b: 1 },
      { kind: 'series', x: -0.64 },
    ])
  })

  it('spoils the match', () => {
    const zL = complex(0.4, 0.7)
    for (const { steps: design } of solutions('line-shunt', zL)) {
      const off = nodeImpedances(
        zL,
        design.map((step) => detune(step, 1.1)),
      )
      expect(abs(reflection(lastNode(off)))).toBeGreaterThan(0.05)
    }
  })
})
