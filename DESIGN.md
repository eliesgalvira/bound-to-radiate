# Design

Technical paper, copper and Prussian blue. A lab notebook for wave physics, built on the same stack and layout rules as `worlds-through-noise`.

## Tokens

Defined once in `src/index.css` and exposed as Tailwind utilities.

| Token                      | Value                 | Use                                                                |
| -------------------------- | --------------------- | ------------------------------------------------------------------ |
| `background`               | `#F6F4EF`             | Paper, with a faint 24 px blue grid                                |
| `card`                     | `#FFFDF9`             | Figures, panels                                                    |
| `foreground`               | `#161B22`             | Text, buttons, controls                                            |
| `muted-foreground`         | `#5A6270`             | Secondary text (5.6:1 on paper)                                    |
| `border` / `border-strong` | `#D6D2C8` / `#B9B4A8` | Hairlines                                                          |
| `incident`                 | `#B44C1E`             | Incident wave $V^+$, $P^+$; wordmark rails. Strokes and large text |
| `incident-ink`             | `#9A3B12`             | Incident wave as small text (6.4:1)                                |
| `reflected`                | `#1E4078`             | Reflected wave $V^-$ and ρ itself. Always dashed in plots          |
| `total`                    | `#161B22`             | Total quantities: $\lvert V(z)\rvert$, $V(z,t)$, $Z(z)$            |
| `cursor`                   | `#B91C3C`             | What the reader drags: load disc, probe ring, time cursor          |
| `hardware`                 | `#8A8478`             | Conductors and axes. Strokes only                                  |
| `ring`                     | `#1D4ED8`             | Focus outline                                                      |

One color, one role in every figure, and never color alone: the reflected wave is also dashed, the cursor is also a ring or a handle, and every curve carries a direct label.

Controls are ink. Inside a figure, color means data.

## Type

- Spectral 600 for headings and the wordmark. It has no Greek, so a ρ in a heading goes through KaTeX.
- Inter for body text, 17 px with 1.75 line height in lessons.
- IBM Plex Mono for readouts, values and eyebrows, with tabular numbers.
- KaTeX for every formula in HTML. SVG labels use Unicode with `Sub`/`Sup` tspans.

Uppercase eyebrows only for Latin text: CSS uppercase turns ρ into Ρ and λ into Λ.

## Layout

- Home: wordmark, slogan, one figure, then a numbered unit index separated by hairlines.
- Lessons: one narrative column (prose at most 70ch), sticky table of contents from `xl`, a collapsible bar below it.
- Figures (`FigureShell`): drawing at full width, computed readouts right under it, controls under the readouts. The polar plane and the envelope sit side by side from `lg`, because they show the same probe.
- Exam pages: the data and the sentence being answered stay pinned under the header; the full statement opens on demand.
- No colored left-edge stripes on any card or callout.

## Wordmark

`src/components/Logo.tsx`. Two copper rails hold BOUND with a standing wave under it, open into a horn across TO, and the wave leaves RADIATE as wavefronts. The letters are Spectral 600 outlines in `wordmark-paths.ts`, generated with fontTools from the self-hosted font, so the mark never depends on font loading.

## Figures

- `Plot` publishes `--plot-px`, so `plot-text-*` keeps one apparent size at any width.
- Positions on the line use the course convention: load at $z = 0$, generator at $z = -\ell$. Transient diagrams measure $z$ from the generator, as the exams do.
- In a drill, a figure that could give the answer away keeps its computed values behind a button (`CoveredReadouts`). In exam mode the figure stays closed until every part is checked, and a question that gives away an earlier answer names that part in `after`.
- Check labels at slider extremes and at 390, 1080 and 1440 px before calling a figure done.

## Copy

Plain sentences that start from what is on screen. No em dashes, no "X, not Y" contrasts, no teaser headings, no middle dots near math, no captions that answer a question nobody asked.
