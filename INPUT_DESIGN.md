# Input

Three devices, equal rank. `web/input.js` reports raw state, `game/app/input.blood` gives it meaning, and the simulation sees only an `Intent`. The device used last decides the prompts and layout.

| Action | Mouse and keyboard | Controller | Touch |
|---|---|---|---|
| Move, run | WASD, Shift | Left stick, click it | Left thumb, push further |
| Aim | Mouse, right button steadies | Right stick, LT | Right thumb |
| Fire | Left button | RT | Right thumb past the red ring |
| Dodge | Space | B | Double chevron |
| Peck | V or middle button | LB | Beak |
| Reload | R | X | Circling arrow |
| Swap gun | 1, 2, wheel | Y | Two arrows |
| Change rounds | T | D-pad up | Tap the gun card |
| Mend | Q | D-pad left | Cross |
| Throw | Hold G, aim, let go | Hold RB, aim with the right stick, let go | Hold its button, drag, let go; or tap to throw at the nearest enemy in view |
| Swap what is thrown | X or 3 | D-pad right | Small arrows beside it |
| Creep | C or Ctrl | Click right stick | Eye |
| Search, use | F or E | A | Gold hand |
| Pockets, map, pause | Tab, M, Esc | View, D-pad down, Menu | Top right |

Gun parts: drag one on to a gun, or choose it and press Fit. Choose a gun to see its three places; press a full one to take the part off, an empty one to fill it from the pockets. On a controller, X on a part fits it and X on a gun takes one off. The line under a gun names what is fitted, or on a controller what X will take off.

Panels: pointer clicks, drags and right-clicks; controller walks between controls (A act, X use or split, Y take all, B back); touch taps, taps again, or drags.

In the test room the map control opens the spawn menu instead (M, D-pad down, the + button). There, a second click or tap puts the chosen item in the pockets; on a controller A does that and X uses it at once.

## Behaviour worth knowing
- On touch, small controls (close, tabs, scroll arrows, buttons) answer to about 44 points of glass even where they are drawn smaller. `tests/design.cjs` fails if anything drops under 38.
- No spot on the glass presses two raid buttons, even with something in reach and several things to throw. `tests/throw.cjs touch` checks the gaps.
- A press shorter than a frame still counts, and one press never does two things.
- Losing focus releases every key. Hiding the page pauses the raid and saves.
- Aim assist is for controller and touch only, and can be set to zero.
- Portrait phones are asked to turn sideways. A left-handed touch layout is in Settings.
- Vibration is used where the browser has it. iPhone Safari does not.

## Arrays passed each frame
Floats: 0–1 size, 2–5 safe insets (top, right, bottom, left), 6–7 pointer, 8 wheel, 9–12 sticks, 13–14 triggers, then from 16 four per finger: id, x, y, state (1 new, 2 held, 3 ended). Words: 0–1 keys held, 2–3 keys pressed, 4–5 mouse held and pressed, 6 controller buttons, 7 finger count, 8 flags (1 mouse moved, 2 hidden).

## Missing
Rebinding.
