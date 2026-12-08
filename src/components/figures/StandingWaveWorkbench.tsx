import { useEffect, useMemo, useState } from 'react'
import { Chip, Segmented, SliderControl } from '@/components/controls.tsx'
import { MathText } from '@/components/MathText.tsx'
import { EnvelopePlot } from '@/components/figures/EnvelopePlot.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { PolarPlane } from '@/components/figures/PolarPlane.tsx'
import {
  defaultLineState,
  type LineState,
  linePresets,
  matchesPreset,
} from '@/content/line-presets.ts'
import { complex } from '@/domain/lines/complex.ts'
import {
  impedanceFromReflection,
  NEPER_TO_DB,
  pointAt,
  solveLine,
} from '@/domain/lines/sinusoidal.ts'
import { fixed, polarText, rectangular, si, sig } from '@/lib/format.ts'

type StandingWaveWorkbenchProps = {
  /** A preset id to load from outside, e.g. a button in the prose. */
  readonly requestedPreset: {
    readonly id: string
    readonly nonce: number
  } | null
}

function useAnimationPhase(playing: boolean) {
  const [omegaT, setOmegaT] = useState(0)
  useEffect(() => {
    if (!playing) {
      return
    }
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      // One period every 1.6 s.
      setOmegaT(
        (phase) =>
          (phase + ((now - last) / 1600) * 2 * Math.PI) % (2 * Math.PI),
      )
      last = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
    }
  }, [playing])
  return omegaT
}

function StandingWaveWorkbench({
  requestedPreset,
}: StandingWaveWorkbenchProps) {
  const [state, setState] = useState<LineState>(defaultLineState)
  const [playing, setPlaying] = useState(false)
  const [handledNonce, setHandledNonce] = useState(0)
  const omegaT = useAnimationPhase(playing)

  // A preset requested from the prose is applied once, during render.
  if (requestedPreset !== null && requestedPreset.nonce !== handledNonce) {
    const preset = linePresets.find((p) => p.id === requestedPreset.id)
    setHandledNonce(requestedPreset.nonce)
    if (preset !== undefined) {
      setState(preset.state)
    }
  }

  const set = (patch: Partial<LineState>) => {
    setState((current) => {
      const next = { ...current, ...patch }
      return { ...next, probeWl: Math.min(next.probeWl, next.lengthWl) }
    })
  }

  const rg = state.generator === 'canonical' ? state.z0 : state.rg
  const alphaPerWl = state.lossDbPerWl / NEPER_TO_DB
  const solution = useMemo(
    () =>
      solveLine({
        z0: state.z0,
        zLoad: complex(state.rl, state.xl),
        lengthWl: state.lengthWl,
        alphaPerWl,
        vg: state.vg,
        zg: complex(rg),
        amplitude: state.amplitude,
      }),
    [state, rg, alphaPerWl],
  )
  const probe = pointAt(solution, state.probeWl)
  const activePreset = linePresets.find((p) => matchesPreset(state, p))
  const unit = state.amplitude === 'rms' ? 'V rms' : 'V peak'
  const turned = fixed(720 * state.probeWl, 0)

  const readouts = (
    <>
      <Readout
        label="Load"
        value={
          <>
            ρ<sub>L</sub> = {polarText(solution.rhoL)}
          </>
        }
        detail={
          <>
            Z<sub>L</sub> = {rectangular(complex(state.rl, state.xl))} Ω
          </>
        }
      />
      <Readout
        label={alphaPerWl > 0 ? 'Standing wave at the load' : 'Standing wave'}
        value={<>ROE = {sig(solution.vswrLoad, 4)}</>}
        detail={
          <>
            Z<sub>max</sub> = {sig(solution.zMax, 4)} Ω, Z<sub>min</sub> ={' '}
            {sig(solution.zMin, 4)} Ω
          </>
        }
      />
      <Readout
        label={`Probe at z = −${fixed(state.probeWl, 3)}λ`}
        value={<>ρ(z) = {polarText(probe.rho)}</>}
        detail={
          <>
            {turned}° clockwise from ρ<sub>L</sub>, Z = {rectangular(probe.z)} Ω
          </>
        }
      />
      <Readout
        label="Input"
        value={
          <>
            Z<sub>e</sub> = {rectangular(solution.zIn)} Ω
          </>
        }
        detail={
          <>
            ρ<sub>e</sub> = {polarText(solution.rhoE)}
            {alphaPerWl > 0 ? (
              <>
                , e<sup>−2αℓ</sup> ={' '}
                {fixed(Math.exp(-2 * alphaPerWl * state.lengthWl), 4)}
              </>
            ) : null}
          </>
        }
      />
      <Readout
        label="Incident wave at the input"
        value={
          <>
            V<sub>e</sub>
            <sup>+</sup> = {polarText(solution.vePlus, 3, 1)} V
          </>
        }
        detail={
          <>
            first pass {polarText(solution.singlePassVePlus, 3, 1)} V × bounces{' '}
            {polarText(solution.bounceFactor, 3, 1)}
          </>
        }
      />
      <Readout
        label={`Power, ${state.amplitude} phasors`}
        value={
          <>
            P<sub>L</sub> = {si(solution.power.load, 'W')}
          </>
        }
        detail={
          <>
            P<sup>+</sup> = {si(solution.power.incidentIn, 'W')}, P<sup>−</sup>{' '}
            = {si(solution.power.reflectedIn, 'W')}
            {solution.power.line > 1e-9 ? (
              <>, line {si(solution.power.line, 'W')}</>
            ) : null}
          </>
        }
      />
    </>
  )

  const controls = (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
          Exam presets
        </span>
        {linePresets.map((preset) => (
          <Chip
            key={preset.id}
            active={activePreset?.id === preset.id}
            onClick={() => {
              setState(preset.state)
            }}
          >
            {preset.label}
          </Chip>
        ))}
      </div>
      {activePreset !== undefined ? (
        <p className="-mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          <MathText text={activePreset.note} />
        </p>
      ) : null}
      <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        <SliderControl
          label="Load resistance $R_L$"
          value={state.rl}
          min={0}
          max={300}
          step={0.5}
          display={`${fixed(state.rl, 1)} Ω`}
          onChange={(rl) => {
            set({ rl })
          }}
        />
        <SliderControl
          label="Load reactance $X_L$"
          value={state.xl}
          min={-200}
          max={200}
          step={0.5}
          display={`${fixed(state.xl, 1)} Ω`}
          onChange={(xl) => {
            set({ xl })
          }}
        />
        <SliderControl
          label="Line length $\ell$"
          value={state.lengthWl}
          min={0.05}
          max={2}
          step={0.005}
          display={`${fixed(state.lengthWl, 3)}λ`}
          onChange={(lengthWl) => {
            set({ lengthWl })
          }}
        />
        <SliderControl
          label="Probe position $z$"
          value={state.probeWl}
          min={0}
          max={state.lengthWl}
          step={0.0025}
          display={state.probeWl === 0 ? '0' : `−${fixed(state.probeWl, 3)}λ`}
          onChange={(probeWl) => {
            set({ probeWl })
          }}
        />
        <SliderControl
          label="Attenuation $\alpha$"
          value={state.lossDbPerWl}
          min={0}
          max={1.5}
          step={0.01}
          display={`${fixed(state.lossDbPerWl, 2)} dB/λ`}
          onChange={(lossDbPerWl) => {
            set({ lossDbPerWl })
          }}
        />
        <SliderControl
          label="Generator resistance $R_g$"
          value={rg}
          min={5}
          max={300}
          step={1}
          display={`${fixed(rg, 0)} Ω`}
          disabled={state.generator === 'canonical'}
          onChange={(value) => {
            set({ rg: value })
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Segmented
          label="Generator"
          value={state.generator}
          options={[
            { value: 'canonical', label: 'Canonical, Rg = Z0' },
            { value: 'custom', label: 'Any Rg' },
          ]}
          onChange={(generator) => {
            set({ generator })
          }}
        />
        <Segmented
          label="Characteristic impedance"
          value={String(state.z0)}
          options={[
            { value: '50', label: '50 Ω' },
            { value: '75', label: '75 Ω' },
            { value: '100', label: '100 Ω' },
          ]}
          onChange={(value) => {
            // Keep the load where it is on the plane: same ρ_L, new Z₀.
            const z0 = Number(value)
            const zL = impedanceFromReflection(solution.rhoL, z0)
            set({
              z0,
              ...(Number.isFinite(zL.re)
                ? { rl: Math.max(0, zL.re), xl: zL.im }
                : {}),
            })
          }}
        />
        <Segmented
          label="Phasor amplitude"
          value={state.amplitude}
          options={[
            { value: 'rms', label: 'rms' },
            { value: 'peak', label: 'peak' },
          ]}
          onChange={(amplitude) => {
            set({ amplitude })
          }}
        />
        <span className="font-mono text-[13px] text-muted-foreground">
          V<sub>g</sub> = {polarText(state.vg, 2, 0)} V
        </span>
      </div>
    </div>
  )

  return (
    <FigureShell
      id="workbench"
      aside={
        <div className="flex w-full flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Drag the crimson disc to move the load, and the crimson ring to walk
            along the line.
          </p>
          <button
            type="button"
            aria-pressed={playing}
            onClick={() => {
              setPlaying((value) => !value)
            }}
            className="rounded-md border border-border-strong px-3 py-1.5 text-[13px] text-foreground hover:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {playing ? 'Stop the wave' : 'Play v(z, t)'}
          </button>
        </div>
      }
      readouts={readouts}
      controls={controls}
    >
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="border-b border-border p-3 sm:p-4 lg:border-b-0 lg:border-r">
          <p className="mb-1 font-mono text-[12px] text-muted-foreground">
            Polar ρ-plane
          </p>
          <div className="mx-auto max-w-[460px]">
            <PolarPlane
              rhoL={solution.rhoL}
              lengthWl={state.lengthWl}
              alphaPerWl={alphaPerWl}
              probeWl={state.probeWl}
              onLoadChange={(rho) => {
                const zL = impedanceFromReflection(rho, state.z0)
                if (Number.isFinite(zL.re) && Number.isFinite(zL.im)) {
                  set({
                    rl: Math.min(300, Math.max(0, zL.re)),
                    xl: Math.min(200, Math.max(-200, zL.im)),
                  })
                }
              }}
              onProbeChange={(probeWl) => {
                set({ probeWl })
              }}
            />
          </div>
        </div>
        <div className="p-3 sm:p-4">
          <p className="mb-1 font-mono text-[12px] text-muted-foreground">
            Voltage along the line, |V(z)|
          </p>
          <EnvelopePlot
            solution={solution}
            probeWl={state.probeWl}
            onProbeChange={(probeWl) => {
              set({ probeWl })
            }}
            omegaT={playing ? omegaT : null}
            unit={unit}
            generatorLabel={`generator, Rg = ${fixed(rg, 0)} Ω`}
            loadLabel="load, z = 0"
          />
        </div>
      </div>
    </FigureShell>
  )
}

export { StandingWaveWorkbench }
