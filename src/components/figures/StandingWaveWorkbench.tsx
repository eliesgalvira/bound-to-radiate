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
  linePresetsFor,
  type LineState,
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
import { useLocale } from '@/lib/locale-context.ts'

function StandingWaveWorkbench({ initial }: { readonly initial: LineState }) {
  const { locale, t } = useLocale()
  const presets = linePresetsFor(locale)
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
      const u = reduced ? 1 : Math.max(0, Math.min(1, (now - start) / 650))
      const probeWl = u === 1 ? destination : from + (destination - from) * u
      setState((current) => ({ ...current, probeWl }))
      if (u < 1) frame.current = requestAnimationFrame(step)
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
  const activePreset = presets.find((p) => matchesPreset(state, p))
  const unit =
    state.amplitude === 'rms' ? t('V rms', 'V ef.') : t('V peak', 'V pic')
  const amplitudeLabel =
    state.amplitude === 'rms' ? t('rms', 'eficaç') : t('peak', 'pic')
  const turned = fixed(720 * state.probeWl, 0, locale)

  const { maxima, minima } = extremaPositions(solution.rhoL, state.lengthWl)
  const peak = maxima[0]
  const dip = minima[0]
  const matched = abs(solution.rhoL) < 1e-12
  const aligned = Math.abs(probe.rho.im) < 1e-7
  const ratio = abs(probe.v) / abs(probe.vPlus)
  const observation = matched
    ? alphaPerWl > 0
      ? t(
          'Matched: no reflection (attenuates along line)',
          "Adaptada: sense reflexió (s'atenua al llarg de la línia)",
        )
      : t('Matched: flat envelope', 'Adaptada: envolupant plana')
    : aligned
      ? probe.rho.re > 0
        ? t('In phase: amplitudes add', 'En fase: les amplituds se sumen')
        : t(
            'Opposite phase: amplitudes subtract',
            'En contrafase: les amplituds es resten',
          )
      : t(
          String.raw`Envelope $= |V^+|\,|1 + \rho|$`,
          String.raw`Envolupant $= |V^+|\,|1 + \rho|$`,
        )

  const readouts = (
    <>
      <Readout
        label={t('Load', 'Càrrega')}
        value={
          <>
            ρ<sub>L</sub> = {polarText(solution.rhoL, 3, 1, locale)}
          </>
        }
        detail={
          <>
            Z<sub>L</sub> ={' '}
            {rectangular(complex(state.rl, state.xl), 2, locale)} Ω
          </>
        }
      />
      <Readout
        label={
          alphaPerWl > 0
            ? t('ROE at load', 'ROE a la càrrega')
            : t('Standing-wave ratio', "Relació d'ona estacionària")
        }
        value={<>ROE = {sig(solution.vswrLoad, 4, locale)}</>}
        detail={
          <>
            {alphaPerWl > 0 ? (
              <>
                {t('input ROE', "ROE d'entrada")} ={' '}
                {sig(solution.vswrIn, 4, locale)}
              </>
            ) : (
              <>
                Z<sub>max</sub> = {sig(solution.zMax, 4, locale)} Ω, Z
                <sub>min</sub> = {sig(solution.zMin, 4, locale)} Ω
              </>
            )}
          </>
        }
      />
      <Readout
        label={
          state.probeWl === 0
            ? t('Probe at load', 'Sonda a la càrrega')
            : t(
                `Probe at z = −${fixed(state.probeWl, 3, locale)}λ`,
                `Sonda a z = −${fixed(state.probeWl, 3, locale)}λ`,
              )
        }
        value={<>ρ(z) = {polarText(probe.rho, 3, 1, locale)}</>}
        detail={
          <>
            {matched ? null : (
              <>
                {turned}° {t('clockwise from', 'horari des de')} ρ<sub>L</sub>
              </>
            )}
            <span className="block">
              Z = {rectangular(probe.z, 2, locale)} Ω
            </span>
          </>
        }
      />
      <Readout
        label={t('Input', 'Entrada')}
        value={
          <>
            Z<sub>e</sub> = {rectangular(solution.zIn, 2, locale)} Ω
          </>
        }
        detail={
          <>
            ρ<sub>e</sub> = {polarText(solution.rhoE, 3, 1, locale)}
            {alphaPerWl > 0 ? (
              <>
                , e<sup>−2αℓ</sup> ={' '}
                {fixed(Math.exp(-2 * alphaPerWl * state.lengthWl), 4, locale)}
              </>
            ) : null}
          </>
        }
      />
      <Readout
        label={t('Input incident wave', "Ona incident a l'entrada")}
        value={
          <>
            V<sub>e</sub>
            <sup>+</sup> = {polarText(solution.vePlus, 3, 1, locale)} V
          </>
        }
        detail={
          <>
            {t('first pass', 'primer pas')}{' '}
            {polarText(solution.singlePassVePlus, 3, 1, locale)} V ×{' '}
            {polarText(solution.bounceFactor, 3, 1, locale)}
          </>
        }
      />
      <Readout
        label={t(`Power (${amplitudeLabel})`, `Potència (${amplitudeLabel})`)}
        value={
          <>
            P<sub>L</sub> = {si(solution.power.load, 'W', 4, locale)}
          </>
        }
        detail={
          <>
            P<sup>+</sup> = {si(solution.power.incidentIn, 'W', 4, locale)}, P
            <sup>−</sup> = {si(solution.power.reflectedIn, 'W', 4, locale)}
            {solution.power.line > 1e-9 ? (
              <>
                , {t('line', 'línia')} {si(solution.power.line, 'W', 4, locale)}
              </>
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
          {t('Exam presets', "Casos d'examen")}
        </span>
        {presets.map((preset) => (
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
          label={t('Load $R_L$', 'Resistència $R_L$')}
          value={state.rl}
          min={0}
          max={Math.max(300, Math.ceil(state.rl))}
          step={0.5}
          display={`${fixed(state.rl, 1, locale)} Ω`}
          onChange={(rl) => {
            set({ rl })
          }}
        />
        <SliderControl
          label={t('Load $X_L$', 'Reactància $X_L$')}
          value={state.xl}
          min={Math.min(-200, Math.floor(state.xl))}
          max={Math.max(200, Math.ceil(state.xl))}
          step={0.5}
          display={`${fixed(state.xl, 1, locale)} Ω`}
          onChange={(xl) => {
            set({ xl })
          }}
        />
        <SliderControl
          label={t('Length $\\ell$', 'Longitud $\\ell$')}
          value={state.lengthWl}
          min={0.05}
          max={2}
          step={0.005}
          display={`${fixed(state.lengthWl, 3, locale)}λ`}
          onChange={(lengthWl) => {
            set({ lengthWl })
          }}
        />
        <SliderControl
          label={t('Probe $z$', 'Sonda $z$')}
          value={state.probeWl}
          min={0}
          max={state.lengthWl}
          step={0.0025}
          display={
            state.probeWl === 0 ? '0' : `−${fixed(state.probeWl, 3, locale)}λ`
          }
          onChange={(probeWl) => {
            set({ probeWl })
          }}
        />
        <SliderControl
          label={t('Attenuation $\\alpha$', 'Atenuació $\\alpha$')}
          value={state.lossDbPerWl}
          min={0}
          max={1.5}
          step={0.01}
          display={`${fixed(state.lossDbPerWl, 2, locale)} dB/λ`}
          onChange={(lossDbPerWl) => {
            set({ lossDbPerWl })
          }}
        />
        <SliderControl
          label={t('Source $R_g$', 'Generador $R_g$')}
          value={rg}
          min={5}
          max={300}
          step={1}
          display={`${fixed(rg, 0, locale)} Ω`}
          disabled={state.generator === 'canonical'}
          onChange={(value) => {
            set({ rg: value })
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Segmented
          label={t('Generator', 'Generador')}
          value={state.generator}
          options={[
            {
              value: 'canonical',
              label: t('Canonical (Rg = Z0)', 'Canònic (Rg = Z0)'),
            },
            { value: 'custom', label: t('Custom Rg', 'Rg lliure') },
          ]}
          onChange={(generator) => {
            set({ generator })
          }}
        />
        <Segmented
          label={t('Characteristic impedance', 'Impedància característica')}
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
          label={t('Phasor amplitude', 'Amplitud del fasor')}
          value={state.amplitude}
          options={[
            { value: 'rms', label: t('rms', 'eficaç') },
            { value: 'peak', label: t('peak', 'pic') },
          ]}
          onChange={(amplitude) => {
            set({ amplitude })
          }}
        />
        <span className="font-mono text-[13px] text-muted-foreground">
          V<sub>g</sub> = {polarText(state.vg, 2, 0, locale)} V
        </span>
      </div>
    </div>
  )

  return (
    <FigureShell
      id="workbench"
      title={t(
        String.raw`Polar $\rho$-plane and voltage envelope`,
        String.raw`Pla polar $\rho$ i envolupant de tensió`,
      )}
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
                  {t('Peak', 'Màxim')}
                </Chip>
              ) : null}
              {dip !== undefined ? (
                <Chip
                  active={Math.abs(state.probeWl - dip) < 1e-6}
                  onClick={() => walkTo(dip)}
                >
                  {t('Dip', 'Mínim')}
                </Chip>
              ) : null}
            </>
          ) : (
            <Chip active={false} onClick={() => set({ lossDbPerWl: 0 })}>
              {t('Remove loss', 'Sense pèrdues')}
            </Chip>
          )}
          <Chip active={matched} onClick={() => set({ rl: state.z0, xl: 0 })}>
            {t('Match load', 'Adapta càrrega')}
          </Chip>
          <button
            type="button"
            className="grid size-9 place-items-center rounded-sm hover:bg-muted focus-visible:outline-ring"
            aria-label={t('Reset line', 'Reinicia la línia')}
            title={t('Reset line', 'Reinicia la línia')}
            onClick={() => {
              stop()
              setState(defaultLineState)
              setPlaying(false)
            }}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
          <PlayButton
            label={t('wave', 'ona')}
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
            <span className="font-medium text-foreground">
              {t('Polar ρ-plane', 'Pla polar ρ')}
            </span>{' '}
            {t('(drag load)', '(arrossega la càrrega)')}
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
                ? t(`Wave (${amplitudeLabel})`, `Ona (${amplitudeLabel})`)
                : t('Voltage envelope', 'Envolupant de tensió')}
            </span>{' '}
            {t('(drag probe)', '(arrossega la sonda)')}
          </p>
          <EnvelopePlot
            solution={solution}
            probeWl={state.probeWl}
            onProbeChange={(probeWl) => {
              set({ probeWl })
            }}
            playing={playing}
            unit={unit}
            generatorLabel={t(
              `generator, Rg = ${fixed(rg, 0, locale)} Ω`,
              `generador, Rg = ${fixed(rg, 0, locale)} Ω`,
            )}
            loadLabel={t('load, z = 0', 'càrrega, z = 0')}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border bg-muted/75 px-4 py-3 sm:px-5">
        <p className="font-serif text-[19px] font-semibold">
          <MathText text={observation} />
        </p>
        <p className="font-mono text-sm sm:text-base" aria-live="polite">
          <span className="text-incident-ink">
            {sig(abs(probe.vPlus), 3, locale)} V
          </span>{' '}
          × {sig(ratio, 3, locale)} ≈{' '}
          <span className="font-medium">{sig(abs(probe.v), 3, locale)} V</span>
        </p>
      </div>
    </FigureShell>
  )
}

export { StandingWaveWorkbench }
