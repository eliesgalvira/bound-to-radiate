import type { ReactNode } from 'react'

/** A subscript inside SVG <text>, in em so it scales with plot-text. */
function Sub({ children }: { readonly children: ReactNode }) {
  return (
    <>
      <tspan dy="0.32em" fontSize="0.74em">
        {children}
      </tspan>
      <tspan dy="-0.32em" />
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
      <tspan dy="0.42em" />
    </>
  )
}

export { Sub, Sup }
