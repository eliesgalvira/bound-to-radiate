import { useState } from 'react'
import { PlayButton, SliderControl } from '@/components/controls.tsx'
import { presetOr } from '@/components/drill/figures/scale.ts'
import { CoveredReadouts } from '@/components/figures/CoveredReadouts.tsx'
import { DispersionPlot } from '@/components/figures/DispersionPlot.tsx'
import { FigureShell, Readout } from '@/components/figures/FigureShell.tsx'
import {
  GuideSection,
  GuideTopView,
} from '@/components/figures/GuideTopView.tsx'
import type { DrillVisual } from '@/content/drill-types.ts'
import { LIGHT_SPEED } from '@/domain/antennas/link.ts'
import { NEPER_TO_DB } from '@/domain/lines/sinusoidal.ts'
import {
  cutoff,
  fieldFromPower,
  propagatingModes,
  propagation,
  singleModeBand,
  wallAttenuation,
} from '@/domain/waveguides/rectangular.ts'
import { num, siIn, useDrillSession } from '@/lib/drill-session.ts'
import { useAnimationPhase } from '@/lib/use-animation-phase.ts'

type Visual = Extract<DrillVisual, { kind: 'waveguide' }>

type Props = {
  readonly visual: Visual
  readonly preset?: Readonly<Record<string, number>>
  readonly focus?: string
  readonly covered?: boolean
  readonly id?: string
  readonly number?: string
}

/** Curves on the plot. A large filled guide would carry dozens. */
const DRAWN_MODES = 10

function WaveguideFigure({
  visual,
  preset,
  focus,
  covered = false,
  id,
  number,
}: Props) {
  const { t, locale } = useDrillSession()
  const [aMm, setAMm] = useState(presetOr(preset, 'aMm', visual.aMm))
  const [bMm, setBMm] = useState(visual.bMm)
  const [epsilonR, setEpsilonR] = useState(visual.epsilonR)
  const [ghz, setGhz] = useState(
    presetOr(preset, 'frequencyGhz', visual.frequencyGhz),
  )
  const [playing, setPlaying] = useState(false)
  const phase = useAnimationPhase(playing, 2600)

  const guide = { aM: aMm / 1000, bM: bMm / 1000, epsilonR }
  const fc = cutoff(guide, 1, 0)
  const wave = propagation(ghz * 1e9, fc, epsilonR)
  const band = singleModeBand(guide)
  const alive = propagatingModes(guide, ghz * 1e9)
  const n = (value: number, decimals: number) => num(value, decimals, locale)
  const loss = wallAttenuation(ghz * 1e9, guide, 5.8e7) * NEPER_TO_DB
  const names = alive
    .map(
      (mode) => `${mode.families.join('/')}${String(mode.m)}${String(mode.n)}`,
    )
    .slice(0, 5)

  return (
    <FigureShell
      {...(id === undefined ? {} : { id })}
      {...(number === undefined ? {} : { number })}
      title={visual.title}
      aside={
        <PlayButton
          label={t('wave', 'ona')}
          playing={playing}
          onToggle={() => {
            setPlaying(!playing)
          }}
        />
      }
      readouts={
        <CoveredReadouts covered={covered}>
          <Readout
            label={t('First cutoff', 'Primer tall')}
            value={
              <>
                f<sub>c10</sub> = {siIn(fc, 'Hz', locale)}
              </>
            }
            detail={
              band === null
                ? t(
                    'two modes share it, so no single-mode band',
                    'el comparteixen dos modes, no hi ha banda monomode',
                  )
                : t(
                    `one mode from ${n(band[0] / 1e9, 2)} to ${n(band[1] / 1e9, 2)} GHz`,
                    `un sol mode de ${n(band[0] / 1e9, 2)} a ${n(band[1] / 1e9, 2)} GHz`,
                  )
            }
          />
          <Readout
            label={t('Modes that travel', 'Modes que es propaguen')}
            value={String(
              alive.reduce((sum, mode) => sum + mode.families.length, 0),
            )}
            detail={
              names.length === 0
                ? t('none at this frequency', 'cap a aquesta freqüència')
                : `${names.join(', ')}${alive.length > names.length ? '…' : ''}`
            }
          />
          {wave.propagates ? (
            <>
              <Readout
                label={t('Wavelength in the guide', "Longitud d'ona a la guia")}
                value={
                  <>
                    λ<sub>g</sub> = {n(wave.lambdaG * 1000, 2)} mm
                  </>
                }
                detail={`λ = ${n(wave.lambda * 1000, 2)} mm, √(1 − (fc/f)²) = ${n(wave.fd, 4)}`}
              />
              <Readout
                label={t('Velocities', 'Velocitats')}
                value={
                  <>
                    v<sub>g</sub> = {n(wave.vGroup / LIGHT_SPEED, 3)} c
                  </>
                }
                detail={
                  <>
                    v<sub>p</sub> = {n(wave.vPhase / LIGHT_SPEED, 3)} c
                  </>
                }
              />
              <Readout
                label={t('Impedance of the mode', 'Impedància del mode')}
                value={
                  <>
                    Z<sub>TE</sub> = {n(wave.zTe, 1)} Ω
                  </>
                }
                detail={
                  visual.powerW === null ? undefined : (
                    <>
                      E<sub>0</sub> ={' '}
                      {siIn(
                        fieldFromPower(visual.powerW, guide, wave.zTe),
                        'V/m',
                        locale,
                      )}{' '}
                      rms, {siIn(visual.powerW, 'W', locale)}
                    </>
                  )
                }
              />
              {visual.showWallLoss ? (
                <Readout
                  label={t('Copper walls', 'Parets de coure')}
                  value={`α = ${n(loss, 3)} dB/m`}
                  detail={
                    epsilonR === 1
                      ? 'σ = 5.8·10⁷ S/m'
                      : t(
                          'walls only, dielectric loss left out',
                          'només parets, sense pèrdues del dielèctric',
                        )
                  }
                />
              ) : null}
            </>
          ) : (
            <Readout
              label={
                wave.alpha === 0
                  ? t('At cutoff', 'Al tall')
                  : t('Below cutoff', 'Per sota del tall')
              }
              value={`α = ${n(wave.alpha * NEPER_TO_DB, 0)} dB/m`}
              detail={
                wave.alpha === 0
                  ? t(
                      'β = 0 as well, nothing travels or fades',
                      "β = 0 també, res no avança ni s'apaga",
                    )
                  : t(
                      `${n((wave.alpha * NEPER_TO_DB) / 100, 1)} dB lost per centimetre`,
                      `${n((wave.alpha * NEPER_TO_DB) / 100, 1)} dB per centímetre`,
                    )
              }
            />
          )}
        </CoveredReadouts>
      }
      controls={
        <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          <SliderControl
            label={t('Frequency $f$', 'Freqüència $f$')}
            value={ghz}
            min={visual.fMaxGhz * 0.03}
            max={visual.fMaxGhz}
            step={0.01}
            display={`${n(ghz, 2)} GHz`}
            onChange={setGhz}
          />
          <SliderControl
            label={t('Wide side $a$', 'Costat ample $a$')}
            value={aMm}
            min={visual.aMm * 0.6}
            max={visual.aMm * 1.6}
            step={0.01}
            display={`${n(aMm, 2)} mm`}
            onChange={(value) => {
              setAMm(value)
              setBMm((current) => Math.min(current, value))
            }}
          />
          <SliderControl
            label={t('Narrow side $b$', 'Costat estret $b$')}
            value={bMm}
            min={visual.bMm * 0.5}
            max={aMm}
            step={0.01}
            display={`${n(bMm, 2)} mm`}
            onChange={setBMm}
          />
          <SliderControl
            label={t('Filling $\\varepsilon_r$', 'Farciment $\\varepsilon_r$')}
            value={epsilonR}
            min={1}
            max={4}
            step={0.01}
            display={n(epsilonR, 2)}
            onChange={setEpsilonR}
          />
        </div>
      }
    >
      <div className="@container">
        <div className="grid @[760px]:grid-cols-2">
          <div className="border-b border-border p-3 sm:p-4 @[760px]:border-b-0 @[760px]:border-r">
            <p className="mb-1 text-[13px] text-muted-foreground">
              {t(
                'Drag the red line to change the frequency.',
                'Arrossega la línia vermella per canviar la freqüència.',
              )}
              {propagatingModes(guide, visual.fMaxGhz * 1e9).length >
              DRAWN_MODES
                ? t(
                    ` Only the first ${String(DRAWN_MODES)} curves are drawn.`,
                    ` Només es dibuixen les ${String(DRAWN_MODES)} primeres corbes.`,
                  )
                : ''}
            </p>
            <div className="mx-auto max-w-[520px]">
              <DispersionPlot
                guide={guide}
                drawnModes={DRAWN_MODES}
                frequencyHz={ghz * 1e9}
                fMaxHz={visual.fMaxGhz * 1e9}
                onFrequency={(hz) => {
                  setGhz(hz / 1e9)
                }}
                focus={focus}
              />
            </div>
          </div>
          <div className="mx-auto grid w-full max-w-[560px] content-center gap-2 p-3 sm:p-4">
            <GuideTopView guide={guide} wave={wave} phase={phase} />
            <GuideSection guide={guide} />
          </div>
        </div>
      </div>
    </FigureShell>
  )
}

export { WaveguideFigure }
