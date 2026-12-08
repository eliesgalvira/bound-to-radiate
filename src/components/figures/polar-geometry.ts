import type { Complex } from '@/domain/lines/complex.ts'

/** Layout of the polar ρ-plane, in viewBox units. */
export const PLANE = { W: 460, H: 420, CX: 230, CY: 214, R: 150 } as const

/** Screen position of a point of the ρ-plane. */
export const planePoint = (rho: Complex) => ({
  x: PLANE.CX + PLANE.R * rho.re,
  y: PLANE.CY - PLANE.R * rho.im,
})
