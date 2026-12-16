/**
 * Radiation patterns the way the course writes them: t = ℘/℘max is the
 * normalized power density, so the −3 dB points sit at t = 0.5 and a field
 * pattern has to be squared before it is read.
 */

const RAD = Math.PI / 180

/**
 * One cut of a pattern through its maximum. The angle ψ is measured in the
 * plane of the cut from the cut's reference axis.
 * - `cos-n`: cosⁿψ for |ψ| ≤ 90° and zero behind (collection T5 P1 and P2).
 * - `cos2`: cos²ψ on both sides (June 2026 P8, plane XZ).
 * - `sin2`: sin²ψ (elemental dipole, June 2026 P8 plane XY).
 * - `sin2-front`: sin²ψ on the side of the 90° axis and zero behind it
 *   (T5 P7 and P14, plane ZX: the φ factor cancels the back half plane).
 * - `half-wave-dipole`: [cos(π/2 cosψ)/sinψ]² (T5 P5).
 * - `shifted-cosine`: cos²[π/4 (cosψ − 1)] (T5 P7 and P14, plane XY).
 * - `uniform`: t = 1 at every angle (June 2026 P8, plane YZ).
 */
export type CutShape =
  | 'cos-n'
  | 'cos2'
  | 'sin2'
  | 'sin2-front'
  | 'half-wave-dipole'
  | 'shifted-cosine'
  | 'uniform'

/** t on a cut at ψ degrees. `n` only matters for `cos-n`. */
export function cutValue(shape: CutShape, angleDeg: number, n = 1): number {
  const psi = angleDeg * RAD
  switch (shape) {
    case 'cos-n': {
      const c = Math.cos(psi)
      return c > 0 ? c ** n : 0
    }
    case 'cos2':
      return Math.cos(psi) ** 2
    case 'sin2':
      return Math.sin(psi) ** 2
    case 'sin2-front': {
      const s = Math.sin(psi)
      return s > 0 ? s ** 2 : 0
    }
    case 'half-wave-dipole': {
      const s = Math.sin(psi)
      if (Math.abs(s) < 1e-9) {
        return 0
      }
      return (Math.cos((Math.PI / 2) * Math.cos(psi)) / s) ** 2
    }
    case 'shifted-cosine':
      return Math.cos((Math.PI / 4) * (Math.cos(psi) - 1)) ** 2
    case 'uniform':
      return 1
  }
}

/** Where each shape has its maximum, in degrees from the reference axis. */
export function cutPeakDeg(shape: CutShape): number {
  return shape === 'sin2' ||
    shape === 'sin2-front' ||
    shape === 'half-wave-dipole'
    ? 90
    : 0
}

export interface Beam {
  readonly peakDeg: number
  /** The two angles where t = 0.5, on each side of the maximum. */
  readonly lowerDeg: number
  readonly upperDeg: number
  /** The −3 dB beamwidth, `upperDeg − lowerDeg`. */
  readonly widthDeg: number
}

/** Walks away from the peak until t falls to one half, then bisects. */
function halfPowerCrossing(
  t: (angleDeg: number) => number,
  peakDeg: number,
  direction: 1 | -1,
): number | null {
  const step = 0.25
  let inside = peakDeg
  for (let walked = step; walked <= 180; walked += step) {
    const outside = peakDeg + direction * walked
    if (t(outside) < 0.5) {
      let lo = inside
      let hi = outside
      for (let i = 0; i < 50; i += 1) {
        const mid = (lo + hi) / 2
        if (t(mid) >= 0.5) {
          lo = mid
        } else {
          hi = mid
        }
      }
      return (lo + hi) / 2
    }
    inside = outside
  }
  return null
}

/** The −3 dB beam of any cut around `peakDeg`, or null if t never halves. */
export function halfPowerBeam(
  t: (angleDeg: number) => number,
  peakDeg: number,
): Beam | null {
  const lowerDeg = halfPowerCrossing(t, peakDeg, -1)
  const upperDeg = halfPowerCrossing(t, peakDeg, 1)
  if (lowerDeg === null || upperDeg === null) {
    return null
  }
  return { peakDeg, lowerDeg, upperDeg, widthDeg: upperDeg - lowerDeg }
}

export interface CutReadout {
  /** t at the probe, linear and in dB (−∞ at a null). */
  readonly value: number
  readonly valueDb: number
  readonly beam: Beam | null
}

/** Everything the polar figure prints for one cut. */
export function cutReadout(
  shape: CutShape,
  n: number,
  probeDeg: number,
): CutReadout {
  const value = cutValue(shape, probeDeg, n)
  return {
    value,
    valueDb: 10 * Math.log10(value),
    beam: halfPowerBeam((deg) => cutValue(shape, deg, n), cutPeakDeg(shape)),
  }
}

/**
 * D = 4π / ∫∫ t(θ, φ) sinθ dθ dφ, by the midpoint rule. It says how many
 * times denser the power is at the maximum than if the same radiated power
 * were spread evenly over the 4π steradians of the sphere.
 */
export function directivityFromPattern(
  t: (thetaRad: number, phiRad: number) => number,
  steps = 360,
): number {
  const dTheta = Math.PI / steps
  const dPhi = (2 * Math.PI) / (2 * steps)
  let solidAngle = 0
  for (let i = 0; i < steps; i += 1) {
    const theta = (i + 0.5) * dTheta
    let ring = 0
    for (let j = 0; j < 2 * steps; j += 1) {
      ring += t(theta, (j + 0.5) * dPhi)
    }
    solidAngle += ring * Math.sin(theta) * dTheta * dPhi
  }
  return (4 * Math.PI) / solidAngle
}

/** D = 4π/Ω for a beam that fills a solid angle Ω (sr) evenly. */
export const directivityFromSolidAngle = (steradians: number): number =>
  (4 * Math.PI) / steradians

/** Solid angle of a cone seen under a full angle (T5 P4, the Sun at 0.5°). */
export const capSolidAngle = (fullAngleDeg: number): number =>
  2 * Math.PI * (1 - Math.cos((fullAngleDeg / 2) * RAD))

/** Solid angle between two polar angles over a span of azimuth (T5 P12). */
export const sectorSolidAngle = (
  thetaFromDeg: number,
  thetaToDeg: number,
  phiSpanDeg: number,
): number =>
  phiSpanDeg * RAD * (Math.cos(thetaFromDeg * RAD) - Math.cos(thetaToDeg * RAD))

/**
 * D ≈ 4π/(Δθ₁ Δθ₂) with the two −3 dB beamwidths in radians: the beam is
 * treated as a patch of Δθ₁ by Δθ₂ that holds all the power (T5 P2, P11).
 */
export const directivityFromBeamwidths = (
  widthADeg: number,
  widthBDeg: number,
): number => (4 * Math.PI) / (widthADeg * RAD * widthBDeg * RAD)

/** Exact directivity of t = cosⁿθ over the upper hemisphere (T5 P2). */
export const cosPowerDirectivity = (n: number): number => 2 * (n + 1)

/** −3 dB beamwidth of t = cosⁿθ, 2 arccos(0.5^{1/n}) (T5 P2). */
export const cosPowerBeamwidthDeg = (n: number): number =>
  (2 * Math.acos(0.5 ** (1 / n))) / RAD

/**
 * Directivity from the field and the radiation resistance. If the largest
 * rms field is |E| = K I/r, then ℘max = K²I²/(120π r²) and P_r = I²R_r, so
 * D = 4πr² ℘max/P_r = K²/(30 R_r) (June 2026 P8 with K = 6π, T5 P5 with
 * K = 60).
 */
export const directivityFromField = (
  fieldCoefficient: number,
  radiationResistance: number,
): number => fieldCoefficient ** 2 / (30 * radiationResistance)

/** G = η D, with η the ohmic efficiency (T5 P1). */
export const gain = (directivity: number, efficiency: number): number =>
  efficiency * directivity

export interface BeamArea {
  /** The patch Δθ₁ Δθ₂ in steradians and as a fraction of the sphere. */
  readonly solidAngle: number
  readonly sphereFraction: number
  readonly directivity: number
  readonly directivityDb: number
}

/** The picture behind D ≈ 4π/(Δθ₁ Δθ₂): how many beam patches tile 4π. */
export function beamArea(widthADeg: number, widthBDeg: number): BeamArea {
  const solidAngle = widthADeg * RAD * widthBDeg * RAD
  const directivity = (4 * Math.PI) / solidAngle
  return {
    solidAngle,
    sphereFraction: solidAngle / (4 * Math.PI),
    directivity,
    directivityDb: 10 * Math.log10(directivity),
  }
}
