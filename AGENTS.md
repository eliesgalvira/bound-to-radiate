# AGENTS

Bound to Radiate: interactive lessons on transmission lines, standing waves and radiation. Read `PRODUCT.md` and `DESIGN.md` before changing anything a reader sees. Do not name the university course code on the site.

## Layout of the code

- `src/domain/lines/`: the engine. `sinusoidal.ts` (ρ-plane, impedance, generator with round trips, power), `transient.ts` (steps and pulses wave by wave, with losses). Every test fixture is a solved exam problem; add one when you add a formula.
- `src/content/`: exam presets for the workbenches and worked problems (statements verbatim in Catalan).
- `src/components/figures/`: `PolarPlane`, `EnvelopePlot`, `StandingWaveWorkbench`, `BounceWorkbench`, `HeroFigure`, plus `Plot` and `FigureShell`.
- `src/pages/`: one file per route. `render-smoke.test.tsx` server-renders each of them.

The solved exams live outside the repo in `~/Documents/UNI/RP/` (`estudio/alcance-parcial.md` indexes them).

## Rules

- Readouts come from the engine. No hand-typed results in figures.
- Strict TypeScript and ESLint: no `as` casts on values, no `!`, local imports with `.ts`/`.tsx`, component files export only components.
- Math in HTML goes through `MathText`/`MathBlock`. In TS strings use `String.raw` (`tex`) for LaTeX.

## Commands

- `pnpm install`
- `pnpm run check`: typecheck, lint, format check, tests.
- `pnpm run build`
- Visual review: run `pnpm dev --port 5231` in the background, screenshot with Playwright at 390, 1080 and 1440 px, stop the server afterwards.
