# AGENTS

Bound to Radiate: interactive lessons on transmission lines, standing waves and radiation. Read `PRODUCT.md` and `DESIGN.md` before changing anything a reader sees. Do not name the university course code on the site.

## Layout of the code

- `src/domain/lines/`: the engine. `sinusoidal.ts` (ρ-plane, impedance, generator with round trips, power), `transient.ts` (steps and pulses wave by wave, with losses).
- `src/domain/circuits/`: phasor divider and dB chains. `src/domain/matching/`: matching networks normalized to Z₀, stubs, detuning. `src/domain/waveguides/`: rectangular guides. `src/domain/antennas/`: patterns, link, noise, polarization, arrays.
- New test fixtures use their own numbers, a closed form or a property. Check against solved exams outside the repo.
- `src/content/`: exam presets, worked problems, the drills (`drills.ts` lists all of them, `drill-kit.ts` has the helpers) and `finals.ts` with what the finals ask.
- `src/components/figures/`: `PolarPlane`, `EnvelopePlot`, `StandingWaveWorkbench`, `BounceWorkbench`, `HeroFigure`, `PhasorFigure`, `LevelChainFigure`, `MatchingFigure`, `WaveguideFigure`, `SlottedLineFigure`, `ArrayFigure`, plus `Plot` and `FigureShell`. Drill figures are bilingual through `useDrillSession`; lessons wrap them in `EnglishFigures`.
- `src/pages/`: one file per route. `render-smoke.test.tsx` server-renders each of them.

The solved exams live outside the repo in `~/Documents/UNI/RP/` (`estudio/alcance-parcial.md` indexes them).

## Rules

- This repo is public. No new exam statements, exam data, slides or course PDFs; write original problems.
- Readouts come from the engine. No hand-typed results in figures.
- Strict TypeScript and ESLint: no `as` casts on values, no `!`, local imports with `.ts`/`.tsx`, component files export only components.
- Math in HTML goes through `MathText`/`MathBlock`. In TS strings use `String.raw` (`tex`) for LaTeX.

## Commands

- `pnpm install`
- `pnpm run check`: typecheck, lint, format check, tests.
- `pnpm run build`
- Visual review: run `pnpm dev --port 5231` in the background, screenshot with Playwright at 390, 1080 and 1440 px, stop the server afterwards.
