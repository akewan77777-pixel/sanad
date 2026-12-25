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

## Revision — the reference round of 26 Dec, 01:11

Every number below was measured on the reference screen (369 px wide in the
photo) and converted at 390/369 = 1.0598.

| item              | reference            | token now |
|-------------------|----------------------|-----------|
| ground            | #141414              | `--ground` |
| card, blue        | light at the bottom-right | `--card-blue`: radial white 16% at 100% 100% over linear 135deg #0952E6 → #2E6AEE → #5E8FF9 |
| card, dark        | light at the top-left | `--card-dark`: radial 130% at 0% 0%, #2A2A2A → #1C1C1C → #141414 |
| nav bar           | light at the bottom   | `--nav-fill`: linear 180deg #141414 → #282828, 1 px hairline on the top edge |
| arrow disc        | 54 ref px = 57 css    | `--disc` 56 |
| disc, blue card   | #F1F1F3 fill, #2B2B2B arrow | `--disc-blue`, `--disc-blue-ink` |
| disc, dark card   | #090909 fill, white arrow    | `--disc-dark`, `--disc-dark-ink` |
| arrow glyph       | 2 css stroke, right-angle head | `--arrow` 22 |
| 3D object         | 51x59 ref = 54x62 css | `--object` 58, cast shadow |
| search            | 46 ref px = 49 css    | `--search-h` 48, pure #000 |
| search margins    | 20 ref px = 21 css    | page margin 20 |
| filter control    | own disc, #1C1C1C     | `--filter-disc` 41 |
| avatar            | 50 ref px = 53 css    | `--avatar` 53 |
| help action       | 42 ref px = 44 css, #D8D8D8 with a dark glyph | `--q` 44 |
| bell              | 31 ref px = 33 css, white outline, no circle, blue dot | `--bell` 33 |
| gap between actions | 17 css              | `--gap-actions` 17 |
| nav bar height    | 92 ref px = 97 css    | `--nav-h` 92 |
| nav bar margin    | 4 ref px = 4 css      | `--sp-1` inset |
| nav bar radius    | 25 css                | `--r-bar` 25 |
| raised button     | 66 css, centre on the bar's top edge, notch cut from the bar | `--fab` 64, `--notch-r` 36 |
| nav icons         | 30 css, 2 css stroke, outline | `--icon-nav` 30 |
| nav labels        | 11 css                | `--fs-nav` 11 |

### The status bar
The reference frame includes the phone's status bar (44 css). Our page has none,
so every frame we render sits 44 css higher than his. `?inset=44` pads the top
for a like-for-like comparison; the app itself never renders a fake status bar.

### States
- loading: skeletons in the figures, the status counts and the list; labels and
  geometry stay real.
- error: one panel in place of the four cards, the status counts read `—` rather
  than a zero the app cannot know, and the list says there is nothing to show.
