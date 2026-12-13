# Bezelwright design notes

A fictional jeweller in Colombo, built by Compass Digital as a portfolio concept. The page follows one ring being made, seen up close, then lets the visitor describe a piece of their own.

## Lane (kept clear of every other Compass Digital page)

| | |
|---|---|
| Ground | Black velvet `#0A0A0C`, raised `#121216` / `#19191F`, hairline `#2A2C32` |
| Text | `#ECEFF3`, secondary `#B3BAC4`, muted `#858C97` |
| Accent | Cold platinum `#D8DEE6`, deep `#9AA3AE`. Monochrome; the only colour comes from the stone's dispersion and the two last photos |
| Fonts | Italiana (display), Urbanist 400/500/600 (body) |
| Radii | Controls 8px, cards 14px, panels 18px, chips and pills round |

Compared with compass-gems (Ratna House, Fraunces/Manrope, white ground, gold): dark instead of white, platinum instead of gold, a single ring instead of loose sapphires.

## Story

One ring, macro close, through five changes of state:

0. The finished ring seen through a loupe (hairline lens with ticks, vignette outside it).
1. Melt: a spoonful of silver grain slumps into a molten bead.
2. Cast: the band is drawn round the circle, glowing hot, then cools to grey.
3. Set: four claws rise and close on a brilliant-cut stone.
4. Polish: a light sweeps the band from matte grey to mirror.
5. Light: a beam enters the stone and spectral caustics spill across the velvet.

## Scroll

The story stage is sticky for 760vh and scrubbed by scroll. Inside each chapter the 3D plays first, then an eight-bladed aperture iris opens on a real photo of the same step and the camera pushes into it. While the photo covers the screen the scene moves to the next state, and the iris closes onto it. The last iris opens and stays open, handing over to the tray.

## Navigation

A jeweller's ruler fixed along the bottom, with a loupe that slides along it. Drag the loupe or tap a stop to move through the page; arrow keys, Home and End work when it has focus. On phones the stop names become dots and the loupe shows where you are.

## Gallery

A velvet tray of pieces that tips toward you (CSS 3D, rotateX 38deg to 6deg) as it scrolls in. Photos are greyscale until hovered.

## Form

A jewellery box. Each drawer pulls out on its own (the piece, the metal with swatches, the budget in words only, the date and a time to talk, about you). The lid closes when you finish and a paper slip slides out with the note and two ways to send it: WhatsApp or email to Compass Digital. Nothing is ordered or paid for.

## 3D

three.js 0.187, bundled from `src/scene.js`: custom band geometry revealed with setDrawRange, a lathe-cut brilliant with physical transmission and dispersion, room environment reflections, velvet sheen, an additive shader for the caustics, instanced grain, a sweeping point light. Started from the last lines of `script.js`, after every constant it uses.

## Fallbacks

No JavaScript, reduced motion or no WebGL: the chapters stack as text with their photos, the hero shows a still photograph, and everything else works.
