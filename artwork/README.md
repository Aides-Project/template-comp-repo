# Component artwork

Use this checklist for every new official Aides component, including a single Skill. Independent authors can adopt the same style. This template contains guidance only. Give each real component its own artwork.

Choose a recognizable silhouette, one identifying accent and a scene that reflects what the component actually does. For example, a blue seal marks the envelope icon, a paper plane lifts out of a blue envelope in the illustration, and the plane reaches a blue mailbox in the banner.

Place these four original files beside this README, in the repository's top-level `artwork/` directory.

| File | Design and format |
|---|---|
| `icon-color.svg` | Square vector. Use a warm ivory continuous-corner tile, rounded near-black strokes and one flat accent. A 96-unit artboard with a 64–72 unit motif and a 4–4.5 unit stroke is a good starting point. Keep outer corners transparent. |
| `icon-mono.svg` | Reuse the same silhouette. Use pure black lines on transparency. Remove the tile and shadow. Convert colored details into outlines or strokes. Preserve holes and simplify at small sizes. The host can tint the glyph. |
| `illustration.png` | 1024 × 1024 sRGB RGBA. A freestanding layered cut-paper object with genuine transparent edges and room for soft shadows. Keep the principal object recognizable at 96 pt. |
| `banner.png` | 1792 × 512 sRGB RGB. Extend the object into a lived-in landscape or workspace. Reserve the left 40% as quiet ivory paper for localized UI. Keep the subject near the right three quarters of the width. Deliver square corners and a full rectangular image. |

Use matte card stock, subtle fiber texture, crisp cut edges, light from the upper left and short shadows between layers. Echo the icon accent in both scenes. Keep text, badges, buttons, shadows around cards and UI overlays out of the images. Use original functional motifs for services unless you have verified the use and distribution rights for third-party marks.

## Before artwork review

- [ ] Check both icons together and compare related components without color. Test the monochrome glyph at 16 and 20 pt on light and dark backgrounds and the color version at 40 and 64 pt.
- [ ] Check transparent paper edges on two backgrounds. Preview long and short localized headings over the banner and inspect a narrow crop.
- [ ] Decode every file. Keep SVGs self-contained and static, with no scripts, external content, fonts or embedded raster data. Remove private metadata. Keep working files and proof sheets out of the deliverables.
- [ ] Keep artwork separate from `component/`. Do not put artwork paths in the current manifest's `icon` field. Keep existing native symbol fallbacks. Artwork review does not grant installation or publishing rights.
