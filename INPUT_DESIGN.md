# Input

Three devices, equal rank. `web/input.js` reports raw state, `game/app/input.blood` gives it meaning, and the simulation sees only an `Intent`. The device used last decides the prompts and layout.

| Action | Mouse and keyboard | Controller | Touch |
|---|---|---|---|
| Move, run | WASD, Shift | Left stick, click it | Left thumb, push further |
| Aim | Mouse, right button or Z steadies | Right stick, LT | Right thumb |
| Fire | Left button | RT | Right thumb past the red ring |
| Dodge, or vault when something low is right ahead | Space | B | Double chevron, gold when it vaults |
| Peck, or swing what hangs from the loop | V or middle button | LB | Beak |
| Reload | R | X | Circling arrow |
| Swap gun | 1, 2 | Y | Two arrows |
| Change rounds | T | D-pad up | Tap the gun in hand on the hotbar |
| Mend | Q | D-pad left | Cross |
| Hotbar, 3 to 9 | 3 to 9; for a throw hold it, aim, let go | D-pad right for the next thing carried, RB uses it | Tap its square; for a throw drag and let go |
| Throw | Hold G, aim, let go | RB with a tin chosen: hold, aim with the right stick, let go | Hold its button, drag, let go; or tap to throw at the nearest enemy in view |
| Zoom | Wheel, two-finger drag, pinch, - and = | Hold LT, D-pad up or down | Pinch or drag two fingers of one hand |
| Swap what is thrown | X | The hotbar | Small arrows beside it |
| Twirl, standing still | Y | Click left stick | Tap with the walking thumb |
| Wave; hold for the wheel of emotes | B | Hold left stick click, choose with the right stick | Hi, when friends are about; hold and drag |
| Creep | C or Ctrl | Click right stick | Eye |
| Search, use | F or E | A | Gold hand |
| Pockets, map, pause | Tab, M, Esc | View, D-pad down, Menu | Top right |
| Wiki | K | Hold Menu | Question mark, top right |
| That felt wrong (owner's copy only) | P | Pause menu | Pause menu |

Gun parts: drag one on to a gun, or choose it and press Fit. Choose a gun to see its three places; press a full one to take the part off, an empty one to fill it from the pockets. On a controller, X on a part fits it and X on a gun takes one off. The line under a gun names what is fitted, or on a controller what X will take off.

Panels: pointer clicks, drags, right-clicks and Shift-clicks; controller walks between controls (A act, X use or split, Y take all, B back; the triggers only aim and shoot); touch taps, taps again, or drags.

Taking a lot at once (`App.gather`, game/app/loot.blood): Search held from the press that opened something takes the valuables as they turn up, waits 0.6 seconds, takes the rest and shuts what it has emptied. Let go in the wait and the rest stays. With it already open, V held, or A held on the button, takes only the valuables. RT did that at first; Ivan pressed it on a crate still shut and fired the gun, so the triggers are left alone. By touch both are buttons that go on for as long as they are held, because a finger that is already down on the gold hand cannot be told from one that is aiming. Each thing taken is an order of its own, so friends' copies and recordings need to know nothing new.

While the pockets, a search or the map is open the dodo still walks (`App.live`, `Pad.stroll`):

| | Walk | Choose |
|---|---|---|
| Mouse and keyboard | WASD, Shift runs, Space dodges | Pointer, or the arrows |
| Controller | Left stick, click it to run | Right stick or D-pad |
| Touch | Left thumb, in the strip kept clear for it | The other thumb |

It faces the way it goes and never shoots, throws or zooms from a panel. Walking off shuts a search. A thumb or key that was walking goes on walking as a panel opens or shuts; a right stick already pushed, or a mouse button still held, does nothing until it is let go. On a phone at home the stash takes the whole screen and the dodo stands still. `tests/roam.cjs` checks all of it.

In the test room the map control opens the spawn menu instead (M, D-pad down, the + button). There, a second click or tap puts the chosen item in the pockets; on a controller A does that and X uses it at once, RS keeps a favourite and LB and RB turn the pages. In the room itself U undoes, J repeats the last spawn and Backspace resets, unless the player has given that key to an action. While enemies are being placed, a click, a tap or RT sets one down, walking still works, and B, Esc, M or Done ends it. While building, R, X or Turn turns a wall, and LB, RB or the D-pad change what is put down.

The command line opens with / (or the numpad's), "Commands" in the pause menu, and by touch the / button under the bag in the test room. If you give / to an action, the action keeps it and the pause menu still opens the line. While typing, Enter runs, Tab fills in, up and down walk the list or, with nothing typed, what was typed before, and Escape shuts it. On a phone the keyboard comes only when the box is tapped, so the list can be used without it. On a controller LB and RB change the group, A runs or goes on to what may follow, X fills in and B goes back a step. `/bind` puts a command on a key that no action uses; an action always wins, and in menus a bound key does nothing. With `/freecam` whatever moves the dodo moves the camera, on every device, and everything else waits. With `/hideui` a tap brings the buttons back. While `/possess` has the dodo in somebody else, moving, aiming and fire go to them on every device, and a card in the corner says what fire does; hotbar, reload and roll have nothing to act on. `/upsidedown` turns the picture and what is pointed at, but not the stick or the keys: up is still north, which is now at the bottom. / also opens the line over the "Play together" panel. `/follow` walks for the player until a move key or the stick is touched. With `/spectate`, or "Watch the others" when a shared trip is over, the camera is with a friend; the two buttons at the foot work by mouse, touch and controller.

The wiki: type a question and the answers follow each letter; the arrows and Enter pick one, Escape goes back a step. K shuts it again whenever the text box is not in use. On a controller the search box opens a board of letters, where X rubs out and Y is a space. Holding Menu is not changeable, because all fifteen buttons that are have a job; the press pauses at once and half a second of holding opens the wiki. With something chosen in the pockets the wiki opens at that item.

The search box is the one real HTML field in the game, laid over the drawn one by `Host.lend` in `web/main.js`, because only the browser can bring up a phone's keyboard. While it has the focus the game hears Escape, Enter, up and down, and nothing else.

## Behaviour worth knowing
- On touch, small controls (close, tabs, scroll arrows, buttons) answer to about 44 points of glass even where they are drawn smaller. `tests/design.cjs` fails if anything drops under 38.
- No spot on the glass presses two raid buttons, even with something in reach and several things to throw. `tests/throw.cjs touch` checks the gaps.
- A press shorter than a frame still counts, and one press never does two things.
- Losing focus releases every key. Hiding the page pauses the raid and saves.
- Aim assist is for controller and touch only, and can be set to zero.
- Holding LT turns to the nearest animal the dodo can see (`Stick.hold`), in about a quarter of a second. "Can see" is the rules' own `Sim.can_see` plus being on the screen, asked on every picture, so walls and smoke count at once and a fading picture of somebody does not. Lost for more than 0.12 s is lost until LT is pressed again. It never picks a second one by itself. It is off on a shared trip with PvP on, for staff as well (`App.seeks`), and never turns to another dodo. The pull near the aim ("Aim assist") is separate: one finds somebody, the other steadies the last few degrees.
- With a mouse the ring is drawn where the hand is on every picture, moved only by recoil. The body turns smoothly between ticks (`Scene.face`).
- The wheel and a two-finger drag look alike to a browser, so both zoom and neither swaps guns. A pinch on a trackpad arrives as a wheel with Ctrl, or in Safari as a gesture. The page itself never zooms.
- On touch a pinch is two fingers landing within a quarter of a second and a third of the screen of each other, on no button. Two thumbs are further apart.
- Zoom (`Settings.zoom`) changes only the picture: what the dodo can see is decided by the rules.
- A dodge, peck, reload or shot pressed up to 0.15 s too soon is kept until the dodo can do it. A shot clicked in mid-turn waits, at most about a tenth of a second, until the dodo faces the spot.
- Of two opposite movement keys the later one wins.
- Directions belong to the screen: up is up the picture, which is not north, as the camera is turned. `Pad.turn` holds the angle, and `art.world_way` and `art.screen_way` go from one to the other. A new input that gives a direction goes through `world_way` before it reaches the Intent, and anything on the glass that points at a place goes through `screen_way` or `App.place`. The Intent, `game/sim`, recordings and shared trips know only the world.
- The right stick (`Pad.steer`): small movements are followed gently and big ones quickly; the less it is pushed the finer it is; letting go moves nothing. Near an animal the aim slows and leans to where a round would meet it, with no step at the edge. This happens before the `Intent`, so shared raids need to know nothing of it. Touch still uses the pull in `Sim.player_tick`.
- All of this is measured by `tests/feel.cjs` and `tests/stick.cjs`.
- Portrait phones are asked to turn sideways. A left-handed touch layout is in Settings.
- Vibration is used where the browser has it. iPhone Safari has none, for the phone or for a controller. Safari on a Mac (16.4 and later) and Chrome shake a controller; Chrome (126 and later) also has the motors in an Xbox controller's triggers, where the controller and its connection offer them.
- What a controller feels like is mixed in game/app/rumble.blood. A browser plays one effect at a time, so a second would cut off the first; everything felt is a `Throb` (a strike, then a tail), and all of them are laid together into one level for each motor. The page only passes the levels on.
- The heavy motor is weight and slow to start, the light one and the triggers are quick. Each gun has its own kick (`KICKS`), and an automatic's is over before its next round. A kill is the only thing with two beats. A new feeling is a line in `App.felt`.
- "Rumble" in Settings, under Controls, is Off, Low, Medium or High (`NOTCHES`; saved as the number the old slider used). Low also leaves out what only goes on around the dodo: heavy feet, thunder and the heartbeat.
- The push a shot gives the picture is part of `jolt`, which is taken back out of the mouse's aim, so it never moves where shots go. It follows "Camera shake".

- A twirl (`App.fidgets`) shares the run click and the walking thumb, because with the stick at rest neither did anything. On a keyboard it has a key of its own: tapping Shift would do, but five taps of it bring up a Windows dialogue. It is an order (`Deed.Twirl`) that only makes an event, so friends and recordings see it and no rule does.
- An emote goes on while the dodo walks, runs or shoots, and only the dodge button stops one early (Ivan, 2026-12-29). With a controller the wheel still opens only from standing, because the same stick clicks into a sprint.
- The wheel of emotes (`game/app/emotes.blood`) opens after a fifth of a second, and letting go without choosing waves, so a quick press is always a wave. It reads how far the pointer has gone since the press and not where it is, because the mouse is wherever the dodo was aiming. On a controller every button was taken, so it shares the click of the resting left stick with the twirl, which now comes when the stick is let go. B used to be a second key for the pockets; Tab and I still are.
- Beside a friend who is down, a press of the interact button helps them up and holding it for 0.3 seconds drags them. The help begins on the press, so nobody waits to find out which it was. Dragging then goes on without the button, because on a phone the same thumb has to shoot.
- In the Nest every press of the interact button at the piano is one note. The dodo looks at the keys while it plays, whatever the pointer does, until it walks off.
- An end of the piano is taken and put down with a press of the interact button. Shooting, throwing, pecking, eating or rolling drops it and is done at once, so nobody is shot at while looking for the way to let go. The same button takes a wing held out for a high five or a hug, when nothing else is in reach.

## Arrays passed each frame
Floats: 0–1 size, 2–5 safe insets (top, right, bottom, left), 6–7 pointer, 8 wheel, 9–12 sticks, 13–14 triggers, 15 wheel or trackpad travel in CSS pixels, then from 16 four per finger: id, x, y, state (1 new, 2 held, 3 ended). Slot 62 is a trackpad pinch. Words: 0–1 keys held, 2–3 keys pressed, 4–5 mouse held and pressed, 6 controller buttons, 7 finger count, 8 flags (1 mouse moved, 2 hidden).

## The hotbar
`game/app/bar.blood`. Places 1 and 2 are the gun belt itself and refuse everything else. Places 3 to 9 each hold an item id, kept in `Settings.bar`: not a pocket, so nothing has to be put back after every use, and the save has no new field.

- Using a place sends an order, `.Mend` or `.Ready`, and a throw then goes through `Intent.toss`. Both already travel in shared raids and recordings.
- D-pad left is still Mend and RB still throws while a tin is chosen, so nothing learned before the hotbar stopped working. D-pad right goes one way round, past what is not carried, because every button of a controller was taken.
- In horde mode a place that the mill can never fill is left out and the rest close up (`App.on_bar`). Bandages and powder tins keep theirs when they run out, so the bar holds still in a fight. Numbers stay with their places: tins are on 7 there too.
- When a tin runs out, RB goes on to the next tin before anything else. Held on after the last bandage, it does nothing until pressed again.
- With the pockets open: drag, or point and press the number; LB and RB on a controller. Right-click empties a place.
- Places 1 and 2 are twice as wide and show the gun, what is loaded (red when low) and what is left for it. They replaced the gun panel in the corner. There too: the reload as a gold line, the key for other rounds, "worn", and hard rounds in blue. With no gun in hand the close-combat square is gold.
- On touch only what is carried is shown: the guns at the bottom, the rest in a row over them. A tap on the gun in hand changes its rounds, on the other one takes it up. The two buttons for guns stay.

## On a Steam Deck
- A browser there says only Linux, so `Host.onDeck` in `web/main.js` goes by the screen: Linux and 1280 by 800, also turned or scaled. Nothing is read from the controller's name, because Steam gives every controller plugged in there the same one.
- Through Steam the built-in controls arrive as an ordinary Xbox controller with 17 buttons, if the layout is "Gamepad with Mouse Trackpad". The right trackpad is a mouse. The four grips are not reported; Steam can give them any button or key.
- Shoulder buttons are written L1, R1, L2, R2 and R3 (`Ui.grips`). Pass any words that name one through it.
- `App.fit_deck` chooses the Steam Deck level, a limit of pictures and bigger small print, once.
- A Deck put to sleep never says that the page was hidden, so a wait of 5 seconds between pictures pauses a trip.
- None of this has been tried on a real Deck.

## Choosing keys and buttons
Settings has "Change the keys" under Controls ("Change the buttons" with a controller in hand), sorted by what they are for (`key_groups`, where a new action needs its place). Pick an action, then press what it should be on. The table above is the starting point.

- `Pad.read` turns the pressed key into the usual key of its action, so everything after it, and any new feature, asks for the usual key. `game/app/bind.blood` holds the lists. Add a new action there or it cannot be moved.
- Two that clash trade places, so no action is ever without a key.
- Esc, Enter, the arrows and the controller's Menu button cannot be given away, and menus always use A, B, X, Y, LB and RB as usual. Ctrl cannot be chosen, because the browser takes Ctrl with a letter for itself.
- Second keys (E, I, Ctrl) work until they are given another job.
- Prompts and the help page show the chosen names through `App.hint`. Never write a key's name in text.

## Missing
Key names follow the place on a US keyboard, so on a French one the key marked Z shows as W. Mouse buttons and touch controls cannot be moved.
