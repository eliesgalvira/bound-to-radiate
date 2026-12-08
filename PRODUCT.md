# Product

## Name

Bound to Radiate. Repo `bound-to-radiate`.

Slogan: "Guide the wave until it breaks free."

A wave on a transmission line is bound to its conductors, reflects at every mismatch, and leaves as radiation once the end of the line is shaped for it. The course follows the same path, from lines to antennas.

## What it is

Interactive lessons for a university course on radiation and propagation: transmission lines in time and in sinusoidal steady state, impedance matching, waveguides and antennas. The reader can do the algebra and wants to see what it describes before the exam asks for it.

## Teaching rule

Each lesson has:

1. A question the figure answers.
2. A figure the reader moves, whose numbers come from the engine in `src/domain/`.
3. A prediction to commit to before checking.
4. The minimum equations, each one first as a sentence.
5. A real exam problem, with its statement in view while it is solved step by step.

Prose starts from what the reader can see in the figure. Labels sit on the drawing, so nobody hunts through a legend.

## What the exams ask

Measured over the four midterms from November 2024 to April 2026 (share of points):

- Tema 1, phasors, power and decibels: 19 %.
- Tema 2A and 2B, transients and line parameters: 27 %.
- Tema 2C, sinusoidal steady state: 54 %.

The polar ρ-plane is examined (November 2024 P7, April 2025 P8, June 2026 P3). The Smith chart is not, and the site does not use it.

Recurring mistakes the lessons target:

- Using $V_g Z_0/(Z_0+R_g)$ for the incident wave in steady state when $R_g \neq Z_0$. The round trips add a factor $1/(1-\rho_g\rho_e)$.
- Turning the wrong way on the ρ-plane. Toward the generator is clockwise, 720° per wavelength.
- Mixing peak and rms phasors in power formulas.
- Confusing λ/2 (maximum to maximum) with λ/4 (maximum to minimum).

## Not doing

- No number on screen that the engine did not compute.
- No Smith chart.
- No charting libraries. Figures are hand-built SVG.
- No card grids on the home page.

## Routes

- `/` home: wordmark, the line-to-antenna figure, the unit index.
- `/transients` Unit 02, bounce diagram (Tema 2A).
- `/standing-waves` Unit 03, polar ρ-plane and |V(z)| (Tema 2C).
- `/exams/:id` worked exam problems: `june-2026-p3`, `nov-2025-p4`.

Units 01, 04, 05 and 06 are listed on the home page and not written yet.
