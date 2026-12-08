import { useRef, useState } from 'react'
import { Chip, Segmented, SliderControl } from '@/components/controls.tsx'
import { MathText } from '@/components/MathText.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import { Plot } from '@/components/figures/Plot.tsx'
import { Sub } from '@/components/figures/svg-text.tsx'
import {
  defaultTransientState,
  matchesTransientPreset,
  transientPresets,
  type TransientState,
} from '@/content/transient-presets.ts'
import {
  firstWave,
  plateausAt,
  rhoGenerator,
  rhoLoad,
  sampleAt,
  steadyState,
  type TransientCircuit,
  waves,
} from '@/domain/lines/transient.ts'
import { fixed, si, sig } from '@/lib/format.ts'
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
        LX0: 40,
        LX1: 250,
        LY0: 392,
        LY1: 92,
        RX0: 292,
        RX1: 420,
        SY0: 560,
        SY1: 460,
      }
    : {
        W: 640,
        H: 560,
        LX0: 64,
        LX1: 380,
        LY0: 352,
        LY1: 52,
        RX0: 440,
        RX1: 600,
        SY0: 520,
        SY1: 420,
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

function BounceWorkbench() {
  const [state, setState] = useState<TransientState>(defaultTransientState)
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
  const show = (value: number) => si(value, unit, 4)
  const rg = rhoGenerator(circuit)
  const rl = rhoLoad(circuit)
  const launched = waves(circuit, T_MAX - 1)
  const steady = steadyState(circuit)
  const loadTrace = plateausAt(circuit, 1, T_MAX)
  const snapshotSteps = 200
  const snapshot = Array.from({ length: snapshotSteps + 1 }, (_, index) => {
    const z = index / snapshotSteps
    return { z, value: pick(sampleAt(circuit, z, state.tT)) }
  })
  const atLoadNow = pick(sampleAt(circuit, 1, state.tT))
  const activePreset = transientPresets.find((p) =>
    matchesTransientPreset(state, p),
  )

  // One value scale for the two traces, so they can be compared by eye.
  const extremes = [
    ...loadTrace.map((p) => pick(p.sample)),
    ...snapshot.map((p) => p.value),
    pick(steady),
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
  // Runs of equal value along the line, each labelled with its value.
  const runs: Array<{ from: number; to: number; value: number }> = []
  for (const point of snapshot) {
    const last = runs[runs.length - 1]
    if (last !== undefined && Math.abs(last.value - point.value) < 1e-9) {
      last.to = point.z
    } else {
      runs.push({ from: point.z, to: point.z, value: point.value })
    }
  }
  const labelledRuns = runs.filter((run) => run.to - run.from > 0.12)
  const snapshotPath = snapshot
    .map(
      (p, index) =>
        `${index === 0 ? 'M' : 'L'}${xOfZ(p.z).toFixed(2)},${yOfValue(p.value).toFixed(2)}`,
    )
    .join('')

  const readouts = (
    <>
      <Readout
        label="Reflection at each end"
        value={
          <>
            ρ<sub>g</sub> = {sig(rg, 4)}, ρ<sub>L</sub> = {sig(rl, 4)}
          </>
        }
        detail={isCurrent ? <>current waves reflect with −ρ</> : undefined}
      />
      <Readout
        label="First wave, until 2T"
        value={
          <>
            {isCurrent ? 'I' : 'V'}
            <sub>1</sub>
            <sup>+</sup> ={' '}
            {show(
              isCurrent ? firstWave(circuit) / state.z0 : firstWave(circuit),
            )}
          </>
        }
        detail={
          <>
            the generator sees Z<sub>0</sub> = {fixed(state.z0, 0)} Ω
          </>
        }
      />
      <Readout
        label={`At the load, t = ${fixed(state.tT, 2)}T`}
        value={
          <>
            {isCurrent ? 'I' : 'V'}
            <sub>L</sub> = {show(atLoadNow)}
          </>
        }
        detail={
          <>
            steady state {show(pick(steady))}, from{' '}
            {isCurrent ? (
              <>
                V<sub>g</sub>/(R<sub>g</sub> + R<sub>L</sub>)
              </>
            ) : (
              <>
                V<sub>g</sub>R<sub>L</sub>/(R<sub>g</sub> + R<sub>L</sub>)
              </>
            )}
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
        {transientPresets.map((preset) => (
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
      <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        <SliderControl
          label="Time $t$"
          value={state.tT}
          min={0}
          max={T_MAX}
          step={0.01}
          display={`${fixed(state.tT, 2)}T`}
          onChange={(tT) => {
            set({ tT })
          }}
        />
        <SliderControl
          label="Generator resistance $R_g$"
          value={state.rg}
          min={0}
          max={300}
          step={0.5}
          display={`${fixed(state.rg, 1)} Ω`}
          onChange={(value) => {
            set({ rg: value })
          }}
        />
        <SliderControl
          label="Load resistance $R_L$"
          value={state.rl}
          min={0}
          max={300}
          step={0.5}
          display={`${fixed(state.rl, 1)} Ω`}
          onChange={(value) => {
            set({ rl: value })
          }}
        />
        <SliderControl
          label="Step amplitude $V_g$"
          value={state.vg}
          min={1}
          max={20}
          step={0.5}
          display={`${fixed(state.vg, 1)} V`}
          onChange={(vg) => {
            set({ vg })
          }}
        />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Segmented
          label="Quantity"
          value={state.quantity}
          options={[
            { value: 'current', label: 'Current' },
            { value: 'voltage', label: 'Voltage' },
          ]}
          onChange={(quantity) => {
            set({ quantity })
          }}
        />
        <Segmented
          label="Characteristic impedance"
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

  const symbol = isCurrent ? 'I' : 'V'

  return (
    <FigureShell
      id="workbench"
      aside={
        <p className="text-sm text-muted-foreground">
          Drag up or down on the diagram to move the crimson time line.
        </p>
      }
      readouts={readouts}
      controls={controls}
    >
      <div className="mx-auto max-w-[760px] p-3 sm:p-4">
        <Plot
          viewW={W}
          viewH={H}
          ariaLabel="Bounce diagram: position along the line across, time upward, with the load trace on the right and a snapshot along the line below"
          onPointer={handlePointer}
        >
          {/* Time grid. */}
          {Array.from({ length: T_MAX + 1 }, (_, t) => (
            <g key={t}>
              <line
                x1={LX0}
                x2={RX1}
                y1={yOfT(t)}
                y2={yOfT(t)}
                className="stroke-border"
                strokeWidth={t === 0 ? 1.2 : 0.8}
              />
              <text
                x={LX0 - 8}
                y={yOfT(t) + 4}
                textAnchor="end"
                className="plot-text-xs fill-muted-foreground"
              >
                {t === 0 ? '0' : t === 1 ? 'T' : `${String(t)}T`}
              </text>
            </g>
          ))}

          {/* The two ends of the line. */}
          <line
            x1={xOfZ(0)}
            x2={xOfZ(0)}
            y1={LY0}
            y2={LY1}
            className="stroke-hardware"
            strokeWidth={2}
          />
          <line
            x1={xOfZ(1)}
            x2={xOfZ(1)}
            y1={LY0}
            y2={LY1}
            className="stroke-hardware"
            strokeWidth={2}
          />
          <text
            x={narrow ? xOfZ(0) - 6 : xOfZ(0)}
            y={LY1 - 30}
            textAnchor={narrow ? 'start' : 'middle'}
            className="plot-text-xs fill-foreground"
          >
            generator
          </text>
          <text
            x={narrow ? xOfZ(0) - 6 : xOfZ(0)}
            y={LY1 - 14}
            textAnchor={narrow ? 'start' : 'middle'}
            className="plot-text-xs fill-muted-foreground"
          >
            {isCurrent ? '−' : ''}ρ<Sub>g</Sub> = {sig(isCurrent ? -rg : rg, 3)}
          </text>
          <text
            x={narrow ? xOfZ(1) + 6 : xOfZ(1)}
            y={LY1 - 30}
            textAnchor={narrow ? 'end' : 'middle'}
            className="plot-text-xs fill-foreground"
          >
            load
          </text>
          <text
            x={narrow ? xOfZ(1) + 6 : xOfZ(1)}
            y={LY1 - 14}
            textAnchor={narrow ? 'end' : 'middle'}
            className="plot-text-xs fill-muted-foreground"
          >
            {isCurrent ? '−' : ''}ρ<Sub>L</Sub> = {sig(isCurrent ? -rl : rl, 3)}
          </text>

          {/* One segment per wave: forward solid copper, backward dashed. */}
          {launched.map((wave) => {
            const z0 = wave.direction === 1 ? 0 : 1
            const z1 = 1 - z0
            const t0 = wave.startT
            const t1 = Math.min(T_MAX, t0 + 1)
            const zEnd = z0 + (z1 - z0) * (t1 - t0)
            const mid = { z: (z0 + zEnd) / 2, t: (t0 + t1) / 2 }
            const forward = wave.direction === 1
            return (
              <g key={wave.index}>
                <line
                  x1={xOfZ(z0)}
                  y1={yOfT(t0)}
                  x2={xOfZ(zEnd)}
                  y2={yOfT(t1)}
                  className={forward ? 'stroke-incident' : 'stroke-reflected'}
                  strokeWidth={1.8}
                  {...(forward ? {} : { strokeDasharray: '6 4' })}
                />
                {t1 - t0 > 0.6 ? (
                  <text
                    x={xOfZ(mid.z) + (forward ? 8 : -8)}
                    y={yOfT(mid.t) + (forward ? 12 : 12)}
                    textAnchor={forward ? 'start' : 'end'}
                    className={`plot-text-xs plot-halo ${forward ? 'fill-incident-ink' : 'fill-reflected'}`}
                  >
                    {waveLabel(wave.launchVoltage, wave.direction)}
                  </text>
                ) : null}
              </g>
            )
          })}

          {/* Load trace: the value at z = ℓ, time running upward. */}
          <line
            x1={xOfValue(0)}
            x2={xOfValue(0)}
            y1={LY0}
            y2={LY1}
            className="stroke-hardware"
          />
          <line
            x1={xOfValue(pick(steady))}
            x2={xOfValue(pick(steady))}
            y1={LY0}
            y2={LY1}
            className="stroke-total"
            strokeDasharray="2 3"
          />
          <path
            d={loadPath}
            fill="none"
            className="stroke-total"
            strokeWidth={2}
          />
          <text
            x={(RX0 + RX1) / 2}
            y={LY1 - 30}
            textAnchor="middle"
            className="plot-text-xs fill-foreground"
          >
            {symbol}
            <Sub>L</Sub>(t) at the load
          </text>
          <text
            x={(RX0 + RX1) / 2}
            y={LY1 - 14}
            textAnchor="middle"
            className="plot-text-xs fill-muted-foreground"
          >
            dotted = steady state
          </text>
          <text
            x={RX0}
            y={LY0 + 16}
            textAnchor="start"
            className="plot-text-xs fill-muted-foreground"
          >
            {show(vMin)}
          </text>
          <text
            x={RX1}
            y={LY0 + 16}
            textAnchor="end"
            className="plot-text-xs fill-muted-foreground"
          >
            {show(vMax)}
          </text>

          {/* Snapshot along the line at the cursor time. */}
          <line
            x1={xOfZ(0)}
            x2={xOfZ(1)}
            y1={yOfValue(0)}
            y2={yOfValue(0)}
            className="stroke-hardware"
          />
          <line
            x1={xOfZ(0)}
            x2={xOfZ(1)}
            y1={yOfValue(pick(steady))}
            y2={yOfValue(pick(steady))}
            className="stroke-total"
            strokeDasharray="2 3"
          />
          <path
            d={snapshotPath}
            fill="none"
            className="stroke-total"
            strokeWidth={2}
          />
          {labelledRuns.map((run) => (
            <text
              key={`${run.from.toFixed(3)}-${run.value.toFixed(9)}`}
              x={xOfZ((run.from + run.to) / 2)}
              y={yOfValue(run.value) - 8}
              textAnchor="middle"
              className="plot-text-xs plot-halo fill-total"
            >
              {show(run.value)}
            </text>
          ))}
          <text
            x={xOfZ(1) + 8}
            y={yOfValue(vMax) + 4}
            className="plot-text-xs fill-muted-foreground"
          >
            {show(vMax)}
          </text>
          <text
            x={xOfZ(1) + 8}
            y={yOfValue(0) + 4}
            className="plot-text-xs fill-muted-foreground"
          >
            0
          </text>
          <text
            x={xOfZ(0)}
            y={H - 8}
            className="plot-text-xs fill-muted-foreground"
          >
            z = 0
          </text>
          <text
            x={xOfZ(1)}
            y={H - 8}
            textAnchor="end"
            className="plot-text-xs fill-muted-foreground"
          >
            z = ℓ
          </text>
          <text
            x={(xOfZ(0) + xOfZ(1)) / 2}
            y={H - 8}
            textAnchor="middle"
            className="plot-text-xs fill-cursor"
          >
            {symbol}(z) at t = {fixed(state.tT, 2)}T
          </text>

          {/* The time cursor, which the student drags. */}
          <line
            x1={LX0}
            x2={RX1}
            y1={yOfT(state.tT)}
            y2={yOfT(state.tT)}
            className="stroke-cursor"
            strokeWidth={1.6}
          />
          <circle
            cx={xOfValue(atLoadNow)}
            cy={yOfT(state.tT)}
            r={5.5}
            className="fill-card stroke-cursor"
            strokeWidth={2.4}
          />
        </Plot>
      </div>
    </FigureShell>
  )
}

export { BounceWorkbench }
