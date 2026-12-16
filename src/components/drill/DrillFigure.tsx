import type { DrillVisual } from '@/content/drill-types.ts'
import { BeamAreaFigure } from '@/components/drill/figures/BeamAreaFigure.tsx'
import { LinkLadderFigure } from '@/components/drill/figures/LinkLadderFigure.tsx'
import { NoiseChainFigure } from '@/components/drill/figures/NoiseChainFigure.tsx'
import { PatternCutFigure } from '@/components/drill/figures/PatternCutFigure.tsx'
import { PolarizationFigure } from '@/components/drill/figures/PolarizationFigure.tsx'

type Props = {
  readonly visual: DrillVisual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
}

/** Picks the interactive figure for a drill. Remount with a `key` to apply a new preset. */
function DrillFigure({ visual, preset, focus }: Props) {
  const shared = {
    ...(preset === undefined ? {} : { preset }),
    ...(focus === undefined ? {} : { focus }),
  }
  switch (visual.kind) {
    case 'pattern-cut':
      return <PatternCutFigure visual={visual} {...shared} />
    case 'beam-area':
      return <BeamAreaFigure visual={visual} {...shared} />
    case 'polarization':
      return <PolarizationFigure visual={visual} {...shared} />
    case 'link-ladder':
      return <LinkLadderFigure visual={visual} {...shared} />
    case 'noise-chain':
      return <NoiseChainFigure visual={visual} {...shared} />
  }
}

export { DrillFigure }
