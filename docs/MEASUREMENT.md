# How to turn a reference screenshot into numbers

Used on 2026-12-26 for reference two. Takes about an hour including the rebuild.
Works on any phone mockup, flat or photographed. Everything runs in the workspace box:
python3 + PIL + numpy + scipy.

## 1. Find the screen
The phone's screen is a rounded rect. On a photographed mockup the backdrop and the
screen ground can have the SAME brightness, so thresholding the whole image fails.
Anchor on a feature instead:

- Look for a large flat region of one known colour. On reference two the search field
  was pure black (#000000), the only pure-black area on the screen, so
  `v<4` inside the header band gave its bbox exactly: x 159..485, y 180..240.
- Everything else follows from that: the search field shares the content margin, so
  screen_left = field_left - margin, screen_right = field_right + margin.
- Cross-check with a wide fill near the bottom (the nav bar). Its horizontal run at
  one row gives the screen width within a few px.
- Sanity check the aspect: a phone screen is ~0.46 wide/tall. Reference two measured
  368 x 793 = 0.464, which matches an iPhone's 390 x 844 and confirms the scale.

## 2. Get a ruler you can read
Build a labelled crop and LOOK at it before measuring anything:

    crop (x0,y0,x1,y1) around the phone, scale x2.5 LANCZOS
    magenta line every 50 source px with the source coordinate drawn on it
    cyan tick every 10 source px

Saved as /downloads/mockup/ref2-ruler.png for reference two. Reading the ruler gives
you the rough bands; the exact edges come from step 3.

## 3. Pin edges with scanlines, not thresholds
Print raw values along one row and one column through each feature:

    ' '.join('%d:%d' % (x, v[y,x]) for x in range(x0,x1))

Card fill vs ground is only ~15 levels apart, and a photographed mockup has a light
gradient across it, so absolute thresholds lie. What is reliable is the step: read the
transition where the value jumps and take the midpoint. Reference two:

    row y=350   blue card 157..319, gap to 327, card2 starts 327
    col x=200   blue card top 259, bottom 426; next card top 434   -> gap 8
    col x=200   search field ends 240; blue card starts 259

Circular things (arrow discs, avatars) need connected components:

    from scipy import ndimage
    lab,n = ndimage.label(mask); take the largest component's bbox

White disc on the blue card: `v>190` inside the card box -> 54 x 54.
Dark disc on the grey cards: `v<12` inside the card box -> 52 wide.
3D objects: `saturation > 40` inside the card box -> the object's bbox (38 x 38).

## 4. Sample colours from flat pixels, never from a gradient
Average a 7x7 patch in the middle of a flat area, and print hex:

    '#%02X%02X%02X' % tuple(round(c) for c in patch.reshape(-1,3).mean(axis=0))

Reference two gave: ground #141414, card #232323, status row #2C2C2D,
search field #000000, blue #316CF1, white #FFFFFF, grey #8A8A8E.
Note the photo's exposure lifts everything; what matters is the RELATIVE step
(card sits ~15 levels above ground) and the hue of the accent.

## 5. Convert to fractions, then to css
Every dimension becomes a fraction of SCREEN WIDTH, so it survives any device:

    fraction = ref_px / screen_width
    css_px   = fraction * 390          (our basis)

Reference two screen 368 px wide -> scale 390/368 = 1.06.
Worked example: card 162 px -> .440 -> 172 css.

## 6. Prove it, side by side
Build the comparison yourself before sending anything:

    ref crop -> resize to 520 wide
    our render -> resize to 520 wide
    paste side by side on a neutral canvas

Then read the composite. If the two still read as different apps at a glance, the
numbers are not the problem: the type, the weight or the icons are.

## 7. What the numbers caught that the eye did not
- All four cards are the same size (162 x 167). The blue one only looks bigger
  because it is bright. An unequal pair was wrong.
- The arrow disc is a third of the card width, not a fifth.
- The 3D objects are SMALLER than assumed: 38 px on a 162 card, .235 of the width.
- The search field is pure black, not a grey card.
