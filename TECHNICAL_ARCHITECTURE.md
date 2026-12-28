# Technical architecture

## What Blood offers for the web (checked, not assumed)
Blood 0.0.25 compiles to `wasm32-unknown-unknown` with **no imports at all**. Its own `pkg/ui/web` is a host for 2D interfaces, not a 3D engine, and there is no WebGL binding. So the module owns everything that can be computed, and a thin host draws it.

```
devices ── input.js ──► f32/u32 arrays ──► dodo_frame ──► arrays ──► gl.js, audio.js
                                            │
                    game/app   screens, input meaning, sound cues
                    game/art   meshes, textures, animation, camera, particles
                    game/sim   rules, world, AI, items, economy, saves
```

| Part | Lines (approx.) | Job |
|---|---|---|
| `game/` Blood | 9,800 | Everything that decides, places, animates or lays out |
| `web/` JavaScript | 1,500 incl. shaders | Browser APIs |

## The boundary
State lives in one `App` value behind a `std.hot` handle. Slices cross as pointer and length in buffers the host allocates with `blood_alloc`. Exports: `dodo_new`, `dodo_frame`, `dodo_mesh`, `dodo_paint`, `dodo_font`, `dodo_read`, `dodo_write`, `dodo_say`, `dodo_floats`, `dodo_words`, `dodo_bytes`. `dodo_debug_warp` and readouts 9 and 10 exist for tests.

## Time
The simulation runs at a fixed 60 steps a second (`sim.TICK`), is seeded, and gives the same raid for the same seed and inputs. Drawing interpolates between steps. Presses are held until a step has seen them, so none are lost at low frame rates. A frame never tries to catch up more than 0.1 s.

## Drawing
- Every model, the terrain and the noise are generated in Blood at load. There are no image or model files.
- Blood emits instances (20 floats each) grouped into runs; the host issues one instanced draw per run.
- Passes: sun shadow (2048), world to a packed float buffer (R11F_G11F_B10F, no alpha; RGBA16F where that is missing) with 4x multisampling where offered, ambient occlusion, bloom, then a grade that also paints out what the dodo cannot see from a 256-direction sight map.
- The world is drawn at up to 2.4 million pixels and scaled up; the interface is always at full resolution. `Host.pace` steps down a six-rung quality ladder when frames come late. On a screen faster than 60 Hz it tries for 120, going no lower than half the pixels, and gives the picture back if that does not get there.
- If the browser takes the graphics context away, everything is rebuilt from Blood. This path has been written but not exercised.

## Interface
Immediate mode, in Blood. One "chosen control" is shared by pointer, thumb and controller, so every screen works with all three without separate layouts.

## Readiness for more players later
The simulation takes one `Intent` per step and owns all randomness, so a second player is a second intent. Nothing else has been done towards networking, and sight, saves and the camera assume one dodo.

## Known compromises
- The save is a full JSON text of about 30 KB in a raid, written every 8 s. Fine now, worth revisiting if the world grows.
- Mesh building at load is on the main thread, in slices.
- Characters are posed from rigid parts, with no skinning.
