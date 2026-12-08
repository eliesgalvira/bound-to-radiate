import { abs, type Complex, scale, ZERO } from '@/domain/lines/complex.ts'
import { impedanceFromReflection } from '@/domain/lines/sinusoidal.ts'

/** Layout of the polar ρ-plane, in viewBox units. */
export const PLANE = { W: 460, H: 420, CX: 230, CY: 214, R: 150 } as const

/** Maximum |ρ_L| reachable by dragging, keeping Z_L finite across the unit disc. */
export const MAX_DRAG_RHO = 0.99

/** Screen position of a point of the ρ-plane. */
export const planePoint = (rho: Complex) => ({
  x: PLANE.CX + PLANE.R * rho.re,
  y: PLANE.CY - PLANE.R * rho.im,
})

/** Snap near-matched drags to 0 and keep dragged points strictly inside |ρ| = 1. */
export function clampDragRho(rho: Complex): Complex {
  const magnitude = abs(rho)
  if (!Number.isFinite(magnitude) || magnitude < 0.02) {
    return ZERO
  }
  if (magnitude > MAX_DRAG_RHO) {
    return scale(rho, MAX_DRAG_RHO / magnitude)
  }
  return rho
}

/** Convert a dragged ρ on the polar plane into a finite passive load impedance. */
export function loadFromPolarDrag(
  rho: Complex,
  z0: number,
): { readonly rl: number; readonly xl: number } {
  const zL = impedanceFromReflection(clampDragRho(rho), z0)
  return {
    rl: Math.max(0, zL.re),
    xl: zL.im,
  }
}
