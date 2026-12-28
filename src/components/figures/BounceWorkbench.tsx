import { useRef, useState } from 'react'
import { Chip, Segmented, SliderControl } from '@/components/controls.tsx'
import { MathText } from '@/components/MathText.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'
import { Sub } from '@/components/figures/svg-text.tsx'
import {
  matchesTransientPreset,
  transientPresetsFor,
  type TransientState,
} from '@/content/transient-presets.ts'
import {
  firstWave,
  plateausAt,
  rhoGenerator,
  rhoLoad,
  stepSnapshot,
  steadyState,
  type TransientCircuit,
  waves,
} from '@/domain/lines/transient.ts'
import { fixed, si, sig } from '@/lib/format.ts'
import { useLocale } from '@/lib/locale-context.ts'
import { useNarrow } from '@/lib/use-narrow.ts'

const T_MAX = 6

/**
 * Lattice (z/ℓ across, t/T upward), the load trace to its right sharing the
 * time axis, and the snapshot below sharing the z axis. Phones get a
 * narrower viewBox so the labels keep their size without colliding.
 */
function geometry(narrow: boolean) {
  return narrow
    ? {
        W: 440,
        H: 600,
        LX0: 38,
        LX1: 274,
        LY0: 394,
        LY1: 70,
        RX0: 298,
        RX1: 420,
        SY0: 548,
        SY1: 464,
      }
    : {
        W: 840,
        H: 456,
        LX0: 62,
        LX1: 506,
        LY0: 312,
        LY1: 63,
        RX0: 578,
        RX1: 790,
        SY0: 420,
        SY1: 358,
      }
}

function niceMax(value: number) {
  const size = Math.max(Math.abs(value), 1e-9)
  const power = 10 ** Math.floor(Math.log10(size))
  for (const step of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
    if (size <= step * power * 1.0001) {
      return step * power
    }
  }
  return 10 * power
}

function BounceWorkbench({ initial }: { readonly initial: TransientState }) {
  const { locale, t } = useLocale()
  const presets = transientPresetsFor(locale)
  const [state, setState] = useState(initial)
  const narrow = useNarrow()
  const { W, H, LX0, LX1, LY0, LY1, RX0, RX1, SY0, SY1 } = geometry(narrow)
  const xOfZ = (z: number) => LX0 + (LX1 - LX0) * z
  const yOfT = (t: number) => LY0 - ((LY0 - LY1) * t) / T_MAX
  const drag = useRef(false)
  const set = (patch: Partial<TransientState>) => {
    setState((current) => ({ ...current, ...patch }))
  }

  const circuit: TransientCircuit = {
    vg: state.vg,
    rg: state.rg,
    rl: state.rl,
    z0: state.z0,
    alphaLength: 0,
  }
  const isCurrent = state.quantity === 'current'
  const pick = (s: { voltage: number; current: number }) =>
    isCurrent ? s.current : s.voltage
  const unit = isCurrent ? 'A' : 'V'
  const show = (value: number) => si(value, unit, 4, locale)
  const rg = rhoGenerator(circuit)
  const rl = rhoLoad(circuit)
  const launched = waves(circuit, T_MAX - 1)
  const steady = Math.abs(rg * rl) < 1 ? pick(steadyState(circuit)) : null
  const loadTrace = plateausAt(circuit, 1, T_MAX)
  const front = stepSnapshot(circuit, state.tT)
  const atInput = pick(front.input)
  const atLoadNow = pick(front.load)
  const hasFront = Math.abs(atInput - atLoadNow) > 1e-12
  const frontX = xOfZ(front.position)
  const cursorY = yOfT(state.tT)
  const activePreset = presets.find((p) => matchesTransientPreset(state, p))

  // One value scale for the two traces, so they can be compared by eye.
  const extremes = [
    ...loadTrace.map((p) => pick(p.sample)),
    atInput,
    atLoadNow,
    steady ?? 0,
    0,
  ]
  const vMax = niceMax(Math.max(...extremes.map(Math.abs)))
  const hasNegative = Math.min(...extremes) < -1e-12
  const vMin = hasNegative ? -vMax : 0
  const xOfValue = (v: number) =>
    RX0 + ((RX1 - RX0) * (v - vMin)) / (vMax - vMin)
  const yOfValue = (v: number) =>
    SY0 - ((SY0 - SY1) * (v - vMin)) / (vMax - vMin)

  const waveLabel = (launchVoltage: number, direction: 1 | -1) =>
    isCurrent
      ? show((direction * launchVoltage) / state.z0)
      : show(launchVoltage)

  const handlePointer = (_x: number, y: number, phase: 'start' | 'move') => {
    if (phase === 'start') {
      drag.current = y <= LY0 + 8
    }
    if (drag.current) {
      const t = ((LY0 - y) / (LY0 - LY1)) * T_MAX
      set({ tT: Math.min(T_MAX, Math.max(0, Math.round(t * 100) / 100)) })
    }
  }

  const loadPath = loadTrace
    .map(
      (p, index) =>
        `${index === 0 ? 'M' : 'L'}${xOfValue(pick(p.sample)).toFixed(2)},${yOfT(p.fromT).toFixed(2)}L${xOfValue(pick(p.sample)).toFixed(2)},${yOfT(p.toT).toFixed(2)}`,
    )
    .join('')
  const snapshotPath = `M${LX0},${yOfValue(atInput)} H${frontX} V${yOfValue(atLoadNow)} H${LX1}`
  const symbol = isCurrent ? 'I' : 'V'
  const readouts = (
    <>
      <Readout
        label={t('Reflections', 'Reflexions')}
        value={
          <>
            ρ<sub>g</sub> = {sig(rg, 4, locale)}, ρ<sub>L</sub> ={' '}
            {sig(rl, 4, locale)}
          </>
        }
        detail={
          isCurrent ? (
            <>{t('current uses −ρ', 'el corrent fa servir −ρ')}</>
          ) : undefined
        }
      />
      <Readout
        label={t('First wave', 'Primera ona')}
        value={<>{waveLabel(firstWave(circuit), 1)}</>}
        detail={<>Z₀ = {fixed(state.z0, 0, locale)} Ω</>}
      />
      <Readout
        label={t('Steady state', 'Règim permanent')}
        value={
          steady === null
            ? t('No steady state', 'Sense règim permanent')
            : show(steady)
        }
        detail={
          steady === null ? (
            '|ρg ρL| = 1'
          ) : (
            <>
              R<sub>g</sub> = {fixed(state.rg, 1, locale)} Ω, R<sub>L</sub> ={' '}
              {fixed(state.rl, 1, locale)} Ω
            </>
          )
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
          label={t('Source $R_g$', 'Generador $R_g$')}
          value={state.rg}
          min={0}
          max={300}
          step={0.5}
          display={`${fixed(state.rg, 1, locale)} Ω`}
          onChange={(value) => {
            set({ rg: value })
          }}
        />
        <SliderControl
          label={t('Load $R_L$', 'Càrrega $R_L$')}
          value={state.rl}
          min={0}
          max={300}
          step={0.5}
          display={`${fixed(state.rl, 1, locale)} Ω`}
          onChange={(value) => {
            set({ rl: value })
          }}
        />
        <SliderControl
          label={t('Step $V_g$', 'Graó $V_g$')}
          value={state.vg}
          min={1}
          max={20}
          step={0.5}
          display={`${fixed(state.vg, 1, locale)} V`}
          onChange={(vg) => {
            set({ vg })
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Segmented
          label={t('Characteristic impedance', 'Impedància característica')}
          value={String(state.z0)}
          options={[
            { value: '50', label: 'Z0 = 50 Ω' },
            { value: '75', label: 'Z0 = 75 Ω' },
          ]}
          onChange={(value) => {
            set({ z0: Number(value) })
          }}
        />
      </div>
    </div>
  )

  return (
    <FigureShell
      id="workbench"
      number="02"
      title={t('Bounce diagram', 'Diagrama de rebots')}
      aside={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex gap-2">
            <Chip active={state.rl === 0} onClick={() => set({ rl: 0 })}>
              {t('Short', 'Curtcircuit')}
            </Chip>
            <Chip
              active={state.rl === state.z0}
              onClick={() => set({ rl: state.z0 })}
            >
              {t('Match load', 'Adapta càrrega')}
            </Chip>
          </div>
          <Segmented
            label={t('Quantity', 'Magnitud')}
            value={state.quantity}
            options={[
              { value: 'current', label: t('Current', 'Corrent') },
              { value: 'voltage', label: t('Voltage', 'Tensió') },
            ]}
            onChange={(quantity) => set({ quantity })}
          />
        </div>
      }
      readouts={readouts}
      controls={controls}
    >
      <div className="mx-auto max-w-[920px] px-2 pt-2 sm:px-5 sm:pt-3">
        <Plot
          viewW={W}
          viewH={H}
          ariaLabel={t(
            'Bounce diagram: position across, time upward. Load history on the right, snapshot along the line below.',
            'Diagrama de rebots: posició en horitzontal, temps cap amunt. Evolució a la càrrega a la dreta i perfil al llarg de la línia a sota.',
          )}
          onPointer={handlePointer}
        >
          <defs>
            {['incident', 'reflected'].map((role) => (
              <marker
                key={role}
                id={role}
                viewBox="0 0 10 10"
                refX={8}
                refY={5}
                markerWidth={5}
                markerHeight={5}
                orient="auto"
              >
                <path d="M0,0 L10,5 L0,10 L2,5Z" fill={`var(--${role})`} />
              </marker>
            ))}
          </defs>
          <rect
            x={LX0}
            y={cursorY}
            width={LX1 - LX0}
            height={LY0 - cursorY}
            className="fill-reflected/[0.065]"
          />
          {Array.from({ length: T_MAX + 1 }, (_, t) => (
            <g key={t}>
              <line
                x1={LX0}
                x2={RX1}
                y1={yOfT(t)}
                y2={yOfT(t)}
                className="stroke-border"
              />
              <text
                x={LX0 - 10}
                y={yOfT(t) + 4}
                textAnchor="end"
                className="plot-text-sm fill-muted-foreground"
              >
                {t === 0 ? '0' : t === 1 ? 'T' : `${t}T`}
              </text>
            </g>
          ))}
          {[
            { x: LX0, label: t('Generator', 'Generador'), sub: 'g', rho: rg },
            { x: LX1, label: t('Load', 'Càrrega'), sub: 'L', rho: rl },
          ].map(({ x, label, sub, rho }) => (
            <g key={sub} textAnchor={x === LX0 ? 'start' : 'end'}>
              <line
                x1={x}
                x2={x}
                y1={LY0}
                y2={LY1}
                className="stroke-hardware"
                strokeWidth={2}
              />
              <text
                x={x}
                y={LY1 - 40}
                className="plot-text fill-foreground font-medium"
              >
                {label}
              </text>
              <text
                x={x}
                y={LY1 - 15}
                className="plot-text-sm fill-muted-foreground"
              >
                {isCurrent ? '−' : ''}ρ<Sub>{sub}</Sub> ={' '}
                {sig(isCurrent ? -rho : rho, narrow ? 2 : 3, locale)}
              </text>
            </g>
          ))}
          <line
            x1={LX0}
            x2={RX1}
            y1={cursorY}
            y2={cursorY}
            className="stroke-cursor"
            strokeWidth={1.8}
          />
          {hasFront && (
            <path
              d={`M${frontX},${cursorY}V${yOfValue(front.forward ? atInput : atLoadNow)}`}
              className="stroke-cursor"
              strokeDasharray="3 4"
              strokeWidth={1.4}
            />
          )}
          {launched
            .filter((wave) => wave.launchVoltage !== 0)
            .map((wave) => {
              const forward = wave.direction === 1
              const role = forward ? 'incident' : 'reflected'
              const x = forward ? LX0 : LX1
              const dx = wave.direction * (LX1 - LX0)
              const y = yOfT(wave.startT)
              const dy = yOfT(wave.startT + 1) - y
              // Keep the label in the triangle opposite the moving ring.
              const progress = state.tT - wave.startT
              const above = progress >= 0 && progress < 0.5
              const along = above ? 0.43 : 0.57
              return (
                <g key={wave.index}>
                  <path
                    d={`M${x},${y} l${dx * 0.23},${dy * 0.23} l${dx * 0.77},${dy * 0.77}`}
                    stroke={`var(--${role})`}
                    fill="none"
                    strokeWidth={2.2}
                    strokeDasharray={forward ? undefined : '7 5'}
                    markerMid={`url(#${role})`}
                  />
                  <text
                    x={x + dx * along}
                    y={
                      y + dy * along + (above ? -1 : 1) * (narrow ? 18 : 13) + 4
                    }
                    textAnchor="middle"
                    className={`plot-text-sm plot-halo font-medium ${forward ? 'fill-incident-ink' : 'fill-reflected'}`}
                  >
                    {waveLabel(wave.launchVoltage, wave.direction)}
                  </text>
                </g>
              )
            })}

          <g textAnchor="middle">
            <text
              x={(RX0 + RX1) / 2}
              y={LY1 - 40}
              className="plot-text fill-foreground font-medium"
            >
              {narrow
                ? t('History', 'Càrrega')
                : t('Load history', 'Evolució a la càrrega')}
            </text>
            <text
              x={(RX0 + RX1) / 2}
              y={LY1 - 15}
              className="plot-text-sm fill-muted-foreground"
            >
              {symbol}
              <Sub>L</Sub>(t)
            </text>
          </g>
          <line
            x1={xOfValue(0)}
            x2={xOfValue(0)}
            y1={LY0}
            y2={LY1}
            className="stroke-hardware"
          />
          <path
            d={`${loadPath} H${xOfValue(0)} V${LY0} Z`}
            className="fill-total/[0.055]"
          />
          <path
            d={loadPath}
            fill="none"
            className="stroke-total"
            strokeWidth={2.6}
          />
          <text
            x={RX0}
            y={LY0 + 20}
            className="plot-text-xs fill-muted-foreground"
          >
            {si(vMin, unit, 2, locale)}
          </text>
          <text
            x={RX1}
            y={LY0 + 20}
            textAnchor="end"
            className="plot-text-xs fill-muted-foreground"
          >
            {si(vMax, unit, 2, locale)}
          </text>

          {/* Project the moving edge onto the simultaneous spatial trace. */}
          <path
            d={`${snapshotPath} V${yOfValue(0)} H${LX0}Z`}
            className="fill-reflected/10"
          />
          <path
            d={`M${LX0},${yOfValue(0)}H${LX1}`}
            className="stroke-hardware"
          />
          {steady !== null && (
            <path
              d={`M${xOfValue(steady)},${LY1}V${LY0} M${LX0},${yOfValue(steady)}H${LX1}`}
              className="stroke-total"
              strokeDasharray="2 4"
              strokeWidth={1.4}
            />
          )}
          <path
            d={snapshotPath}
            fill="none"
            className="stroke-total"
            strokeWidth={2.4}
          />
          <circle
            cx={xOfValue(atLoadNow)}
            cy={cursorY}
            r={6}
            className="fill-card stroke-cursor"
            strokeWidth={2.5}
          />
          {hasFront && (
            <circle
              cx={frontX}
              cy={cursorY}
              r={7}
              className="fill-card stroke-cursor"
              strokeWidth={2.8}
            />
          )}
          {[
            { x: LX0, name: 'z = 0', value: atInput },
            { x: LX1, name: 'z = ℓ', value: atLoadNow },
          ].map(({ x, name, value }) => (
            <g key={name} textAnchor={x === LX0 ? 'start' : 'end'}>
              <text
                x={x}
                y={yOfValue(value) - 10}
                className="plot-text-sm plot-halo fill-total font-medium"
              >
                {show(value)}
              </text>
              <text
                x={x}
                y={H - 12}
                className="plot-text-xs fill-muted-foreground"
              >
                {name}
              </text>
            </g>
          ))}
          <text
            x={(LX0 + LX1) / 2}
            y={H - 12}
            textAnchor="middle"
            className="plot-text-sm fill-cursor"
          >
            {symbol}(z)
          </text>
          <g textAnchor="middle">
            <text
              x={(RX0 + RX1) / 2}
              y={SY1 + 16}
              className="plot-text fill-cursor font-medium"
            >
              t = {fixed(state.tT, 2, locale)}T
            </text>
            <text
              x={(RX0 + RX1) / 2}
              y={SY1 + 42}
              className="plot-text-xs fill-muted-foreground"
            >
              {hasFront && activePreset !== undefined
                ? `z = ${sig(activePreset.lengthM * front.position, 4, locale)} m`
                : hasFront
                  ? front.forward
                    ? t('To load →', 'Cap a la càrrega →')
                    : t('← To source', '← Cap al generador')
                  : t('No echo', 'Sense eco')}
            </text>
          </g>
        </Plot>
      </div>
      <div className="grid items-center gap-x-8 gap-y-2 border-t border-border bg-muted/75 px-4 py-2 sm:grid-cols-[1fr_auto] sm:px-5">
        <SliderControl
          label={t('Time $t$', 'Temps $t$')}
          value={state.tT}
          min={0}
          max={T_MAX}
          step={0.01}
          display={
            activePreset === undefined
              ? `${fixed(state.tT, 2, locale)}T`
              : `${fixed(state.tT, 2, locale)}T ≈ ${si(activePreset.tripSeconds * state.tT, 's', 4, locale)}`
          }
          onChange={(tT) => set({ tT })}
        />
        <div className="flex gap-2">
          {[0, 1, 2, 3].map((tT) => (
            <Chip key={tT} active={state.tT === tT} onClick={() => set({ tT })}>
              {tT === 0 ? t('Start', 'Inici') : tT === 1 ? 'T' : `${tT}T`}
            </Chip>
          ))}
        </div>
      </div>
    </FigureShell>
  )
}

export { BounceWorkbench }
