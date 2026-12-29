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

Average share of points over the eight finals from June 2023 to June 2026, with every problem worth the same (the papers do not say):

- Tema 1, phasors, power and decibels: 14 %.
- Tema 2A and 2B, transients and line parameters: 18 %.
- Tema 2C, sinusoidal steady state: 21 %.
- Tema 3, impedance matching: 12 %.
- Tema 4, rectangular waveguides: 14 %.
- Tema 5, antennas and noise: 20 %.

`src/content/finals.ts` counts how many finals ask each type of question. No final uses the Smith chart, circular guides, wall losses, radar or arrays. The Smith chart is an optional grid over the ρ-plane, wall losses, radar and arrays are short sections that say no final has asked for them, and circular guides are left out.

Recurring mistakes the lessons target:

- Using $V_g Z_0/(Z_0+R_g)$ for the incident wave in steady state when $R_g \neq Z_0$. The round trips add a factor $1/(1-\rho_g\rho_e)$.
- Turning the wrong way on the ρ-plane. Toward the generator is clockwise, 720° per wavelength.
- Mixing peak and rms phasors in power formulas.
- Confusing λ/2 (maximum to maximum) with λ/4 (maximum to minimum).
- Giving a stub the sign of $\bar B_1$. The line shows $\bar B_1$ and the stub needs the opposite.
- Plugging degrees into $\ell = \frac{\lambda}{4\pi}(\ldots)$ instead of radians (the official Autumn 2026-27 formula sheet uses the correct $\lambda/(4\pi)$ factor).
- Counting an ohmic loss twice in $S/N$, once in the noise temperature and once in the signal.

## Not doing

- No number on screen that the engine did not compute.
- No exercise that needs the Smith chart.
- No new statement copied from an exam or a problem collection. New problems use their own data.
- No charting libraries. Figures are hand-built SVG.
- No card grids on the home page.

## Routes

- `/` home: wordmark, the line-to-antenna figure, the unit index.
- `/phasors` Unit 01, voltage divider as arrows and scope traces, levels in dB (Tema 1).
- `/transients` Unit 02, bounce diagram (Tema 2A).
- `/standing-waves` Unit 03, polar ρ-plane and |V(z)| (Tema 2C).
- `/matching` Unit 04, eight networks as a circuit and as a path on the ρ-plane (Tema 3).
- `/waveguides` Unit 05, dispersion of the modes, the TE₁₀ zigzag and the slotted line (Tema 4).
- `/antennas` Unit 06, pattern, directivity, link, polarization and noise (Tema 5).
- `/exams` practice: 19 problems by topic, in Catalan and English, and what the finals ask.
- `/exams/:id` one problem. `june-2026-p3` and `nov-2025-p4` are worked on the line.
