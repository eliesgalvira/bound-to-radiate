/** A complex number, immutable. Angles are in radians unless a name says deg. */
export type Complex = { readonly re: number; readonly im: number }

export const complex = (re: number, im = 0): Complex => ({ re, im })

export const ZERO = complex(0)
export const ONE = complex(1)
export const J = complex(0, 1)

export const polar = (magnitude: number, angle: number): Complex =>
  complex(magnitude * Math.cos(angle), magnitude * Math.sin(angle))

export const polarDeg = (magnitude: number, angleDeg: number): Complex =>
  polar(magnitude, (angleDeg * Math.PI) / 180)

export const add = (a: Complex, b: Complex): Complex =>
  complex(a.re + b.re, a.im + b.im)

export const sub = (a: Complex, b: Complex): Complex =>
  complex(a.re - b.re, a.im - b.im)

export const mul = (a: Complex, b: Complex): Complex =>
  complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)

export const scale = (a: Complex, k: number): Complex =>
  complex(a.re * k, a.im * k)

export const conj = (a: Complex): Complex => complex(a.re, -a.im)

export const abs = (a: Complex): number => Math.hypot(a.re, a.im)

export const abs2 = (a: Complex): number => a.re * a.re + a.im * a.im

/** Angle in (−π, π]. */
export const arg = (a: Complex): number => Math.atan2(a.im, a.re)

export const argDeg = (a: Complex): number => (arg(a) * 180) / Math.PI

/**
 * a / b. Division by zero gives an infinite real part, which the callers
 * read as "open circuit" (Z = ∞) rather than as an error.
 */
export const div = (a: Complex, b: Complex): Complex => {
  const d = abs2(b)
  if (d === 0) {
    return complex(Number.POSITIVE_INFINITY, 0)
  }
  return complex(
    (a.re * b.re + a.im * b.im) / d,
    (a.im * b.re - a.re * b.im) / d,
  )
}

/** e^{a} for complex a. */
export const exp = (a: Complex): Complex => polar(Math.exp(a.re), a.im)

export const isFiniteComplex = (a: Complex): boolean =>
  Number.isFinite(a.re) && Number.isFinite(a.im)

/** Wraps an angle in degrees to (−180, 180]. */
export const wrapDeg = (deg: number): number => {
  const wrapped = ((((deg + 180) % 360) + 360) % 360) - 180
  return wrapped === -180 ? 180 : wrapped
}

/** Wraps an angle in radians to (−π, π]. */
export const wrapRad = (rad: number): number =>
  (wrapDeg((rad * 180) / Math.PI) * Math.PI) / 180
