import katex from 'katex'
import { describe, expect, it } from 'vitest'
import { parseInlineMath } from '@/components/math/render-math.ts'
import type { Drill, DrillPart, DrillVisual } from '@/content/drill-types.ts'
import { getDrill, getDrills } from '@/content/drills.ts'

const en = getDrills('en')
const ca = getDrills('ca')

/** Every string a reader can see in a drill, with a path for the report. */
function proseOf(drill: Drill): ReadonlyArray<readonly [string, string]> {
  const out: Array<readonly [string, string]> = [
    ['title', drill.title],
    ['scene', drill.scene],
    ['source.detail', drill.source.detail],
    ['visual.title', drill.visual.title],
  ]
  if (drill.source.kind !== 'exam-style') {
    out.push(['source.label', drill.source.label])
  }
  drill.statement.forEach((s, i) => out.push([`statement[${String(i)}]`, s]))
  for (const given of drill.givens) {
    out.push(
      [`given ${given.label}`, given.label],
      [`given ${given.label} value`, given.value],
    )
  }
  for (const part of drill.parts) {
    out.push(
      [`${part.id}.question`, part.question],
      [`${part.id}.hint`, part.hint],
      [`${part.id}.why`, part.why],
    )
    if (part.trap !== undefined) {
      out.push([`${part.id}.trap`, part.trap])
    }
    if (part.check.kind === 'choice') {
      part.check.options.forEach((o, i) =>
        out.push([`${part.id}.option[${String(i)}]`, o]),
      )
    } else {
      out.push([`${part.id}.unit`, part.check.unit])
    }
  }
  if (drill.visual.kind === 'pattern-cut') {
    for (const cut of drill.visual.cuts) {
      out.push([`cut ${cut.id}`, cut.label])
    }
  }
  if (drill.visual.kind === 'beam-area') {
    out.push(['labelA', drill.visual.labelA], ['labelB', drill.visual.labelB])
  }
  if (
    drill.visual.kind === 'noise-chain' ||
    drill.visual.kind === 'level-chain'
  ) {
    for (const stage of drill.visual.stages) {
      out.push([`stage ${stage.id}`, stage.label])
    }
  }
  return out
}

/** Raw TeX strings, rendered in display mode by the page. */
function texOf(drill: Drill): ReadonlyArray<readonly [string, string]> {
  const out: Array<readonly [string, string]> = []
  for (const part of drill.parts) {
    out.push(
      [`${part.id}.equation`, part.equation],
      [`${part.id}.result`, part.result],
    )
  }
  if (drill.visual.kind === 'pattern-cut') {
    for (const cut of drill.visual.cuts) {
      out.push([`cut ${cut.id} formula`, cut.formula])
    }
  }
  return out
}

const FOCUS: Record<DrillVisual['kind'], readonly string[]> = {
  'pattern-cut': ['maximum', 'half-power', 'beamwidth', 'probe', 'directivity'],
  'beam-area': ['patch', 'sphere', 'directivity', 'area'],
  polarization: ['aligned', 'projection', 'curve', 'detector', 'range'],
  'link-ladder': [
    'available',
    'delivered',
    'radiated',
    'eirp',
    'toward',
    'density',
    'captured',
    'polarized',
    'ohmic',
    'received',
    'field',
  ],
  'noise-chain': ['sky', 'total', 'output'],
  'phasor-circuit': ['delay', 'phasors', 'load', 'power'],
  'level-chain': ['input'],
  matching: ['load', 'first', 'second', 'centre'],
  waveguide: ['cutoffs', 'wavelength', 'velocity', 'impedance'],
  'slotted-line': ['spacing', 'ratio', 'shift', 'power'],
}

const PRESET_KEYS: Record<DrillVisual['kind'], readonly string[]> = {
  'pattern-cut': ['probeDeg', 'n', 'cut'],
  'beam-area': ['widthADeg', 'widthBDeg'],
  polarization: ['alphaDeg'],
  'link-ladder': ['distanceM', 'patternDb', 'polarizationDeg'],
  'noise-chain': ['antennaTemperatureK', 'gainDb', 'lossDb'],
  'phasor-circuit': ['vMagnitude', 'delayNs'],
  'level-chain': ['metres', 'gainDb'],
  matching: ['solution', 'stage', 'network'],
  waveguide: ['frequencyGhz', 'aMm'],
  'slotted-line': ['shiftMm', 'roe'],
}

function allowedFocus(visual: DrillVisual): readonly string[] {
  return visual.kind === 'noise-chain' || visual.kind === 'level-chain'
    ? [...FOCUS[visual.kind], ...visual.stages.map((s) => s.id)]
    : FOCUS[visual.kind]
}

describe('the drill set', () => {
  it('gives each drill a unique id and code', () => {
    expect(new Set(en.map((d) => d.id)).size).toBe(en.length)
    expect(new Set(en.map((d) => d.code)).size).toBe(en.length)
  })

  it('getDrill finds each drill in both languages and nothing else', () => {
    for (const drill of en) {
      expect(getDrill(drill.id, 'ca')?.code).toBe(drill.code)
    }
    expect(getDrill('nope', 'en')).toBeUndefined()
  })

  it('only waits for an earlier part of the same drill', () => {
    for (const drill of en) {
      drill.parts.forEach((part, i) => {
        if (part.after !== undefined) {
          expect(drill.parts.slice(0, i).map((p) => p.id)).toContain(part.after)
        }
      })
    }
  })

  it('does not always put the right option on the same button', () => {
    const positions = en.flatMap((d) =>
      d.parts.flatMap((p) =>
        p.check.kind === 'choice' ? [p.check.correct] : [],
      ),
    )
    expect(new Set(positions).size).toBeGreaterThanOrEqual(3)
  })

  it('runs through the syllabus, from the circuits to the noise', () => {
    expect(en[0]?.topic).toBe('circuits')
    expect(en.at(-1)?.topic).toBe('noise')
    expect(new Set(en.map((d) => d.topic)).size).toBe(8)
  })
})

describe.each(en.map((drill, i) => [drill.id, drill, ca[i]] as const))(
  '%s',
  (_id, drill, other) => {
    if (other === undefined) {
      throw new Error('missing Catalan drill')
    }

    it('has the same structure in English and Catalan', () => {
      expect(other.id).toBe(drill.id)
      expect(other.code).toBe(drill.code)
      expect(other.topic).toBe(drill.topic)
      expect(other.source.kind).toBe(drill.source.kind)
      expect(other.statement).toHaveLength(drill.statement.length)
      expect(other.givens).toHaveLength(drill.givens.length)
      expect(other.parts.map((p) => p.id)).toEqual(drill.parts.map((p) => p.id))
      expect(other.visual.kind).toBe(drill.visual.kind)
      expect(proseOf(other).map(([path]) => path.split(' ')[0])).toEqual(
        proseOf(drill).map(([path]) => path.split(' ')[0]),
      )
      drill.parts.forEach((part, i) => {
        const twin: DrillPart | undefined = other.parts[i]
        expect(twin?.label).toBe(part.label)
        expect(twin?.preset).toEqual(part.preset)
        expect(twin?.focus).toBe(part.focus)
        expect(twin?.trap === undefined).toBe(part.trap === undefined)
        expect(twin?.check.kind).toBe(part.check.kind)
        if (part.check.kind === 'numeric' && twin?.check.kind === 'numeric') {
          expect(twin.check.answer).toBe(part.check.answer)
          expect(twin.check.tolerance).toBe(part.check.tolerance)
        }
        if (part.check.kind === 'choice' && twin?.check.kind === 'choice') {
          expect(twin.check.correct).toBe(part.check.correct)
          expect(twin.check.options).toHaveLength(part.check.options.length)
        }
      })
    })

    it('is translated: no prose is the same string in both languages', () => {
      drill.parts.forEach((part, i) => {
        const twin = other.parts[i]
        expect(twin?.question).not.toBe(part.question)
        expect(twin?.hint).not.toBe(part.hint)
        expect(twin?.why).not.toBe(part.why)
      })
      expect(other.title).not.toBe(drill.title)
      expect(other.scene).not.toBe(drill.scene)
      expect(other.statement).not.toEqual(drill.statement)
      expect(drill.statementLang).toBe('en')
      expect(other.statementLang).not.toBe('en')
    })

    it('has 3 to 5 parts that mix numeric and choice checks', () => {
      expect(drill.parts.length).toBeGreaterThanOrEqual(3)
      expect(drill.parts.length).toBeLessThanOrEqual(5)
      const kinds = new Set(drill.parts.map((p) => p.check.kind))
      expect(kinds.has('numeric')).toBe(true)
      expect(kinds.has('choice')).toBe(true)
      expect(new Set(drill.parts.map((p) => p.id)).size).toBe(
        drill.parts.length,
      )
    })

    it('has checks that can be graded', () => {
      for (const part of drill.parts) {
        if (part.check.kind === 'numeric') {
          expect(Number.isFinite(part.check.answer)).toBe(true)
          expect(part.check.tolerance).toBeGreaterThan(0)
          expect(part.check.tolerance).toBeLessThan(0.5)
        } else {
          expect(part.check.options.length).toBeGreaterThanOrEqual(3)
          expect(part.check.correct).toBeGreaterThanOrEqual(0)
          expect(part.check.correct).toBeLessThan(part.check.options.length)
          // The page keys the buttons by their text.
          expect(new Set(part.check.options).size).toBe(
            part.check.options.length,
          )
        }
      }
    })

    it('only uses focus values and preset keys its figure knows', () => {
      const focus = allowedFocus(drill.visual)
      const keys = PRESET_KEYS[drill.visual.kind]
      for (const part of drill.parts) {
        if (part.focus !== undefined) {
          expect(focus).toContain(part.focus)
        }
        for (const [key, value] of Object.entries(part.preset ?? {})) {
          expect(keys).toContain(key)
          expect(Number.isFinite(value)).toBe(true)
        }
      }
      if (drill.visual.kind === 'pattern-cut') {
        expect(drill.visual.cuts[drill.visual.cut]).toBeDefined()
        for (const part of drill.parts) {
          const cut = part.preset?.cut
          if (cut !== undefined) {
            expect(drill.visual.cuts[cut]).toBeDefined()
          }
        }
      }
    })

    it.each([
      ['en', drill],
      ['ca', other],
    ] as const)('%s: clean typography and no broken numbers', (_locale, d) => {
      for (const [path, text] of [...proseOf(d), ...texOf(d)]) {
        const where = `${d.id} ${path}: ${text}`
        // Em dash, en dash, horizontal bar, figure dash, curly quotes.
        expect(/[—–―‒“”‘’«»]/.test(text), where).toBe(false)
        // A middle dot is only legal inside the Catalan "l·l".
        expect(/·/.test(text.replaceAll(/l·l/gi, '')), where).toBe(false)
        expect(/NaN|undefined|Infinity|∞|\[object/.test(text), where).toBe(
          false,
        )
        // A plain number has no unit; everything else must say something.
        if (!path.endsWith('.unit')) {
          expect(text.trim().length, where).toBeGreaterThan(0)
        }
      }
    })

    it.each([
      ['en', drill],
      ['ca', other],
    ] as const)('%s: every formula is valid KaTeX', (_locale, d) => {
      const render = (latex: string, where: string) => {
        expect(
          () =>
            katex.renderToString(latex, {
              throwOnError: true,
              strict: 'error',
            }),
          where,
        ).not.toThrow()
      }
      for (const [path, text] of proseOf(d)) {
        expect(
          (text.match(/(?<!\\)\$/g) ?? []).length % 2,
          `${path}: ${text}`,
        ).toBe(0)
        for (const segment of parseInlineMath(text)) {
          if (segment.kind === 'math') {
            render(segment.content, `${d.id} ${path}: ${segment.content}`)
          }
        }
      }
      for (const [path, latex] of texOf(d)) {
        render(latex, `${d.id} ${path}: ${latex}`)
      }
    })

    it('uses a decimal comma in Catalan math and a point in English', () => {
      for (const [path, text] of [...proseOf(other), ...texOf(other)]) {
        if (path.startsWith('statement')) {
          continue
        }
        const math =
          path.includes('equation') ||
          path.includes('result') ||
          path.includes('formula')
            ? [text]
            : parseInlineMath(text)
                .filter((s) => s.kind === 'math')
                .map((s) => s.content)
        for (const m of math) {
          expect(/\d\.\d/.test(m), `${other.id} ${path}: ${m}`).toBe(false)
        }
      }
    })
  },
)

/** The answers a student must reach are the ones the sources print. */
describe('answers against the printed solutions', () => {
  const answer = (drillId: string, partId: string): number => {
    const part = getDrill(drillId, 'ca')?.parts.find((p) => p.id === partId)
    if (part === undefined || part.check.kind !== 'numeric') {
      throw new Error(`no numeric part ${drillId}/${partId}`)
    }
    return part.check.answer
  }

  it.each([
    ['cos-hemisphere', 'beamwidth', 120, 1e-6],
    ['cos-hemisphere', 'directivity', 4, 1e-9],
    ['cos-hemisphere', 'gain', 3.4, 1e-9],
    ['june-2026-p8', 'directivity', 1.5, 1e-3],
    ['june-2026-p8', 'beamwidth-xy', 90, 1e-6],
    ['collection-p14', 'beamwidth-zx', 90, 1e-6],
    ['collection-p14', 'beamwidth-xy', 180, 1e-6],
    ['collection-p14', 'radiated-power', 0.481, 5e-4],
    ['collection-p6', 'field', 2494, 0.5],
    ['june-2017-p14-p16', 'system', 1087.8, 0.05],
    ['june-2017-p14-p16', 'half-loss', 2.91, 0.005],
    ['june-2017-p14-p16', 'signal-out', -51.93, 0.02],
    ['june-2017-p14-p16', 'snr', 23.29, 0.02],
    ['june-2026-p9', 'effective-area', 0.1872, 5e-5],
    ['june-2026-p9', 'directivity', 35, 0.005],
    ['june-2026-p9', 'preamp-temperature', 77.34, 0.005],
    ['june-2026-p9', 'ratio', 0.002, 5e-4],
    ['collection-p16-p17', 'radiated', 1, 0.01],
    ['collection-p16-p17', 'field', 55.1, 0.05],
    ['collection-p16-p17', 'received', -45.36, 0.01],
    ['collection-p16-p17', 'noise', -82, 0.005],
  ] as const)('%s / %s = %f', (drillId, partId, printed, tolerance) => {
    expect(Math.abs(answer(drillId, partId) - printed)).toBeLessThanOrEqual(
      tolerance,
    )
  })
})
