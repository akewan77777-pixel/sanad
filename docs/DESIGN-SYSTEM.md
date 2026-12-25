# سند — design system

Derived from the reference phone (368 x 793 px screen in the photo), measured as
described in docs/MEASUREMENT.md. Every number here is a token; no component
carries a pixel of its own.

## Type

Measured as cap heights off the reference, converted at 390/368, snapped to a
scale. Arabic roles use Alexandria, figures use Archivo.

| role    | size | line-height | weight | face        | used for                          |
|---------|------|-------------|--------|-------------|-----------------------------------|
| display | 34   | 1.00        | 700    | Archivo 700 | card figures, the hero number     |
| figure  | 26   | 1.05        | 700    | Archivo 700 | secondary figures                 |
| heading | 17   | 1.30        | 700    | Alexandria  | section headings                  |
| title   | 18   | 1.20        | 700    | Alexandria  | header name, row titles           |
| body    | 16   | 1.45        | 400    | Alexandria  | card labels, row meta             |
| caption | 14   | 1.40        | 400    | Alexandria  | status labels, secondary lines    |
| micro   | 12   | 1.30        | 400    | Alexandria  | nav labels, the smallest line     |

Why Archivo 700 and not 800/900 for figures: ink density, which is scale-free.
Reference "345" = 1.212 ink per cap squared. Archivo Black = 1.499 (24% heavy),
Archivo 700 = 1.119 (8% light, and its ink-to-box ratio 0.471 sits within 1% of
the reference's 0.466).

## Spacing — 4 px grid, nothing off it

| token | px | role            | measured |
|-------|----|-----------------|----------|
| sp-1  |  4 | hairline gaps   | -        |
| sp-2  |  8 | card gap        | 8        |
| sp-3  | 12 | card padding    | 11       |
| sp-4  | 16 | card top pad    | 14       |
| sp-5  | 20 | page margin     | 21       |
| sp-6  | 24 | section gap     | 24       |
| sp-7  | 32 | divider height  | -        |
| sp-8  | 40 | header band     | -        |

## Radius

card 24 (measured 26) · tile 12 · bar 24 · pill full.

## Colour

| token   | hex     | role                                     |
|---------|---------|------------------------------------------|
| ground  | #121212 | the page                                 |
| card    | #212121 | every filled block, one step off ground  |
| raised  | #2C2C2D | the status row, a step above the cards   |
| search  | #000000 | the search field, the only pure black    |
| accent  | #316CF1 | the one bright thing: primary action, active nav, markers |
| white   | #FFFFFF | primary text                             |
| muted   | #8A8A8E | secondary text                           |
| brand   | #5F4BC4 | his mark only, never an action           |
| ok/warn/danger | #3FD16B / #F5B32A / #F0484F | status dots |

## Elevation

None. There is no shadow anywhere in the system. Separation is a fill step
(ground -> card -> raised) plus one 1px hairline under the nav. Anything that
needs to lift is a step in fill, not a shadow.

## Fixed geometry (the fractions the reference pinned)

card height 177 (.454 of screen width) · search 64 (.166) · nav 92 (.239) ·
arrow disc 55 (.333 of card width) · 3D object 40 (.235) · avatar 41 (.106).

## Icons

- Cards: Microsoft Fluent Emoji 3D renders, 40px, straight on the card, no chip.
  MIT, licence at public/icons/fluentui-emoji-LICENSE.txt.
- Nav and controls: solid filled glyphs at 22px, stroke 1 + fill. Never a thin
  line icon next to a 3D object.

## States

Every screen is built in three states, driven by `?state=`:
- `empty` (default) — the real state today: one subject, nothing else. This is
  the design, not a fallback.
- `loading` — same geometry, figures and text replaced by skeleton bars that
  sweep. No spinners.
- `error` — the figures are replaced by one panel with a plain message and a
  retry action; the list says there is nothing to show rather than lying.
