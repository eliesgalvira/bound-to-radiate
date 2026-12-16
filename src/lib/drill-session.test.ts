import { describe, expect, it } from 'vitest'
import { grade, num, parseNumber, tally } from '@/lib/drill-session.ts'

describe('parseNumber', () => {
  it('reads Catalan and English notations', () => {
    expect(parseNumber('2 520', 'ca')).toBe(2520)
    expect(parseNumber('2.520', 'ca')).toBe(2520)
    expect(parseNumber('1,644', 'ca')).toBe(1.644)
    expect(parseNumber('2,520', 'en')).toBe(2520)
    expect(parseNumber('77.9', 'en')).toBe(77.9)
    expect(parseNumber('−3', 'ca')).toBe(-3)
    expect(parseNumber('x', 'ca')).toBeNull()
  })
  it('formats with the decimal comma in Catalan', () => {
    expect(num(1.644, 3, 'ca')).toBe('1,644')
    expect(num(-0.0001, 2, 'en')).toBe('0.00')
  })
})

describe('grade and tally', () => {
  it('grades numbers within tolerance and choices by index', () => {
    const numeric = {
      kind: 'numeric' as const,
      answer: 1.5,
      tolerance: 0.02,
      unit: '',
    }
    expect(grade(numeric, '1,52', 'ca')).toBe('correct')
    expect(grade(numeric, '1.7', 'en')).toBe('wrong')
    const choice = { kind: 'choice' as const, options: ['a', 'b'], correct: 0 }
    expect(grade(choice, '0', 'en')).toBe('correct')
    expect(
      tally(
        {
          'd/a': { status: 'correct', answer: '1' },
          'd/b': { status: 'revealed' },
        },
        ['d/a', 'd/b'],
      ),
    ).toEqual({ correct: 1, attempted: 1, revealed: 1, total: 2 })
  })
})
