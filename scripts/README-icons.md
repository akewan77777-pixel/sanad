# public/icons

The six curriculum objects are from **Microsoft Fluent Emoji** (3D style), MIT —
licence text in `public/icons/fluentui-emoji-LICENSE.txt`. Trimmed to content,
padded to a square, exported as 160px webp.

`calculator.webp` is not a third-party asset. Fluent Emoji has no calculator
(Unicode has no calculator emoji), and the only free 3D calculator found —
3dicons (CC0, licence read in the repository) — is a tilted slab with a hard
shadow that does not sit with the Fluent set. So the object is rendered
in-house by `scripts/render-calculator.py`, an SDF ray marcher that uses the
set's lighting: soft key light from upper left, cool fill, hemisphere ambient,
soft shadows, occlusion. Re-render with `python3 scripts/render-calculator.py 2`.
