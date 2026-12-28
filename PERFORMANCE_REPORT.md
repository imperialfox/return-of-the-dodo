# Performance

Measured 2026-12-28 in headless Chromium in a cloud container **without a graphics card**. Logic times are meaningful; there is no frame rate to report yet.

| Measure | Value |
|---|---|
| Blood per frame (rules, animation, camera, interface), median | about 0.2 ms |
| The same, slowest 1 in 100 | 0.3 to 1.5 ms |
| WebAssembly memory | 16.7 MB, unchanged over 3,000 further frames |
| Download | about 1.1 MB in total, 1.0 MB of it the module |
| Draw calls a frame | 50 to 110 |
| Triangles a frame | 130,000 to 725,000, shadows included |
| Geometry on the graphics card | 16 MB |
| Load to title in the test browser | under 2 s from a local server |

## Risks
- **The iPhone's graphics time is unknown.** Shadows, multisampling and dense grass are the likely costs. The quality ladder should absorb a miss, but its thresholds have only been reasoned about.
- Heat over a long session is unknown.

## If it is slow
Set Picture quality to Low. For work on it: thin the grass first, then halve the shadow map, then drop multisampling.
