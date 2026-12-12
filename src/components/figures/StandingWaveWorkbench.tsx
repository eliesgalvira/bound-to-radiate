import { useEffect, useMemo, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import {
  Chip,
  PlayButton,
  Segmented,
  SliderControl,
} from '@/components/controls.tsx'
import { MathText } from '@/components/MathText.tsx'
import { EnvelopePlot } from '@/components/figures/EnvelopePlot.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { loadFromPolarDrag } from '@/components/figures/polar-geometry.ts'
import { PolarPlane } from '@/components/figures/PolarPlane.tsx'
import {
  defaultLineState,
  type LineState,
  linePresets,
  matchesPreset,
} from '@/content/line-presets.ts'
import { abs, complex } from '@/domain/lines/complex.ts'
import {
  extremaPositions,
  impedanceFromReflection,
  NEPER_TO_DB,
  pointAt,
  solveLine,
} from '@/domain/lines/sinusoidal.ts'
import { fixed, polarText, rectangular, si, sig } from '@/lib/format.ts'

function StandingWaveWorkbench({ initial }: { readonly initial: LineState }) {
  const [state, setState] = useState(initial)
  const [playing, setPlaying] = useState(false)
  const frame = useRef(0)
  const stop = () => cancelAnimationFrame(frame.current)
  useEffect(() => stop, [])
  // Interpolate cable distance so the ring follows the arc or spiral.
  const walkTo = (destination: number) => {
    stop()
    const from = state.probeWl
    const start = performance.now()
    const reduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches
    const step = (now: number) => {
      const t = reduced ? 1 : Math.max(0, Math.min(1, (now - start) / 650))
      const probeWl = t === 1 ? destination : from + (destination - from) * t
      setState((current) => ({ ...current, probeWl }))
      if (t < 1) frame.current = requestAnimationFrame(step)
    }
    step(start)
  }
  const set = (patch: Partial<LineState>) => {
    stop()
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

  const { maxima, minima } = extremaPositions(solution.rhoL, state.lengthWl)
  const peak = maxima[0]
  const dip = minima[0]
  const matched = abs(solution.rhoL) < 1e-12
  const aligned = Math.abs(probe.rho.im) < 1e-7
  const ratio = abs(probe.v) / abs(probe.vPlus)
  const observation = matched
    ? 'No echo. The voltage follows the incident wave.'
    : aligned
      ? probe.rho.re > 0
        ? 'In phase. The amplitudes add.'
        : 'Half a turn apart. The amplitudes subtract.'
      : 'The dotted length scales the incident voltage.'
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
            {alphaPerWl > 0 ? (
              <>ROE at input = {sig(solution.vswrIn, 4)}</>
            ) : (
              <>
                Z<sub>max</sub> = {sig(solution.zMax, 4)} Ω, Z<sub>min</sub> ={' '}
                {sig(solution.zMin, 4)} Ω
              </>
            )}
          </>
        }
      />
      <Readout
        label={
          state.probeWl === 0
            ? 'Probe at load'
            : `Probe at z = −${fixed(state.probeWl, 3)}λ`
        }
        value={<>ρ(z) = {polarText(probe.rho)}</>}
        detail={
          <>
            {matched ? null : (
              <>
                {turned}° clockwise from ρ<sub>L</sub>
              </>
            )}
            <span className="block">Z = {rectangular(probe.z)} Ω</span>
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
            first wave {polarText(solution.singlePassVePlus, 3, 1)} V × round
            trips {polarText(solution.bounceFactor, 3, 1)}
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
              stop()
              setPlaying(false)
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
          max={Math.max(300, Math.ceil(state.rl))}
          step={0.5}
          display={`${fixed(state.rl, 1)} Ω`}
          onChange={(rl) => {
            set({ rl })
          }}
        />
        <SliderControl
          label="Load reactance $X_L$"
          value={state.xl}
          min={Math.min(-200, Math.floor(state.xl))}
          max={Math.max(200, Math.ceil(state.xl))}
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
              ...(Number.isFinite(zL.re) && Number.isFinite(zL.im)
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
      title="From a peak to a dip"
      number="03"
      aside={
        <div className="flex flex-wrap items-center gap-2 max-[370px]:gap-1 max-[370px]:[&>button]:px-2">
          {alphaPerWl === 0 ? (
            <>
              {peak !== undefined ? (
                <Chip
                  active={Math.abs(state.probeWl - peak) < 1e-6}
                  onClick={() => walkTo(peak)}
                >
                  Peak
                </Chip>
              ) : null}
              {dip !== undefined ? (
                <Chip
                  active={Math.abs(state.probeWl - dip) < 1e-6}
                  onClick={() => walkTo(dip)}
                >
                  Dip
                </Chip>
              ) : null}
            </>
          ) : (
            <Chip active={false} onClick={() => set({ lossDbPerWl: 0 })}>
              Remove loss
            </Chip>
          )}
          <Chip active={matched} onClick={() => set({ rl: state.z0, xl: 0 })}>
            Match load
          </Chip>
          <button
            type="button"
            className="grid size-9 place-items-center rounded-sm hover:bg-muted focus-visible:outline-ring"
            aria-label="Reset line"
            title="Reset line"
            onClick={() => {
              stop()
              setState(defaultLineState)
              setPlaying(false)
            }}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
          <PlayButton
            label="wave"
            playing={playing}
            onToggle={() => setPlaying(!playing)}
          />
        </div>
      }
      readouts={readouts}
      controls={controls}
    >
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="border-b border-border p-3 sm:p-4 lg:border-b-0 lg:border-r">
          <p className="mb-1 text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">Polar plane</span>{' '}
            &nbsp; Drag the disc to change the load.
          </p>
          <div className="mx-auto max-w-[460px]">
            <PolarPlane
              rhoL={solution.rhoL}
              lengthWl={state.lengthWl}
              alphaPerWl={alphaPerWl}
              probeWl={state.probeWl}
              onLoadChange={(rho) => {
                set(loadFromPolarDrag(rho, state.z0))
              }}
              onProbeChange={(probeWl) => {
                set({ probeWl })
              }}
            />
          </div>
        </div>
        <div className="p-3 sm:p-4">
          <p className="mb-1 text-[13px] text-muted-foreground">
            <span className="font-medium text-foreground">
              {playing
                ? `Wave on ${state.amplitude} scale`
                : 'Voltage envelope'}
            </span>{' '}
            &nbsp; Drag the ring to move the probe.
          </p>
          <EnvelopePlot
            solution={solution}
            probeWl={state.probeWl}
            onProbeChange={(probeWl) => {
              set({ probeWl })
            }}
            playing={playing}
            unit={unit}
            generatorLabel={`generator, Rg = ${fixed(rg, 0)} Ω`}
            loadLabel="load, z = 0"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border bg-muted/75 px-4 py-3 sm:px-5">
        <p className="font-serif text-[19px] font-semibold">{observation}</p>
        <p className="font-mono text-sm sm:text-base" aria-live="polite">
          <span className="text-incident-ink">
            {sig(abs(probe.vPlus), 3)} V
          </span>{' '}
          × {sig(ratio, 3)} ≈{' '}
          <span className="font-medium">{sig(abs(probe.v), 3)} V</span>
        </p>
      </div>
    </FigureShell>
  )
}

export { StandingWaveWorkbench }
