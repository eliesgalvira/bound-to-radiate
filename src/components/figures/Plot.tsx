import { useLayoutEffect, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { cn } from '@/lib/utils.ts'

type PlotProps = {
  readonly viewW: number
  readonly viewH: number
  readonly ariaLabel: string
  readonly children: ReactNode
  readonly className?: string
  /**
   * Pointer position in viewBox units. `start` fires on press, `move` while
   * the pointer stays captured. The figure decides what is being dragged.
   */
  readonly onPointer?: (x: number, y: number, phase: 'start' | 'move') => void
}

/**
 * An SVG drawing surface. It publishes --plot-px (viewBox units per CSS
 * pixel) so the plot-text utilities keep one apparent size at every width.
 */
function Plot({
  viewW,
  viewH,
  ariaLabel,
  children,
  className,
  onPointer,
}: PlotProps) {
  const svgRef = useRef<SVGSVGElement>(null)

  useLayoutEffect(() => {
    const svg = svgRef.current
    if (svg === null) {
      return
    }
    const publish = () => {
      const width = svg.getBoundingClientRect().width
      if (width > 0) {
        svg.style.setProperty('--plot-px', String(viewW / width))
      }
    }
    publish()
    const observer = new ResizeObserver(publish)
    observer.observe(svg)
    return () => {
      observer.disconnect()
    }
  }, [viewW, viewH])

  const emit = (
    event: ReactPointerEvent<SVGSVGElement>,
    phase: 'start' | 'move',
  ) => {
    if (onPointer === undefined) {
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    onPointer(
      ((event.clientX - rect.left) / rect.width) * viewW,
      ((event.clientY - rect.top) / rect.height) * viewH,
      phase,
    )
  }

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${viewW} ${viewH}`}
      role="img"
      aria-label={ariaLabel}
      className={cn(
        'block h-auto w-full select-none',
        onPointer !== undefined && 'touch-none cursor-crosshair',
        className,
      )}
      onPointerDown={(event) => {
        if (onPointer !== undefined) {
          event.currentTarget.setPointerCapture(event.pointerId)
          emit(event, 'start')
        }
      }}
      onPointerMove={(event) => {
        if (
          onPointer !== undefined &&
          event.currentTarget.hasPointerCapture(event.pointerId)
        ) {
          emit(event, 'move')
        }
      }}
    >
      {children}
    </svg>
  )
}

export { Plot }
