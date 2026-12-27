import type { ReactNode } from 'react'

/** Zero width: browsers ignore `dy` on an empty tspan. */
const BACK = '\u200b'

/** A subscript inside SVG <text>, in em so it scales with plot-text. */
function Sub({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <tspan dy="0.32em" fontSize="0.74em">
        {children}
      </tspan>
      <tspan dy="-0.32em">{BACK}</tspan>
    </>
  )
}

/** A superscript inside SVG <text>. */
function Sup({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <tspan dy="-0.42em" fontSize="0.74em">
        {children}
      </tspan>
      <tspan dy="0.42em">{BACK}</tspan>
    </>
  )
}

export { Sub, Sup }
