import { describe, expect, it } from 'vitest'
import { complex, polarDeg } from '@/domain/lines/complex.ts'
import { polarText, rectangular, si } from '@/lib/format.ts'

describe('format', () => {
  it('writes impedances the way the course does, with a true minus', () => {
    expect(rectangular(complex(195.734, -75.821))).toBe('195.73 − j75.82')
    expect(rectangular(complex(45, 60))).toBe('45.00 + j60.00')
  })

  it('shows an open circuit as ∞ even when rounding leaves a finite Z', () => {
    expect(rectangular(complex(-50, 8.2e17))).toBe('∞')
    expect(rectangular(complex(Number.POSITIVE_INFINITY, 0))).toBe('∞')
  })

  it('writes ρ as modulus and angle in (−180°, 180°]', () => {
    expect(polarText(polarDeg(0.4, -24))).toBe('0.400∠−24.0°')
    expect(polarText(polarDeg(0.35, 222))).toBe('0.350∠−138.0°')
  })

  it('picks an SI prefix', () => {
    expect(si(0.0084, 'W')).toBe('8.400 mW')
    expect(si(0.13257, 'A')).toBe('132.6 mA')
  })
})
