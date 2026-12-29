# Tests

| Suite | What it proves | Last run | Result |
|---|---|---|---|
| `blood test game/sim` | 374 rules and property tests, including 12 scripted raids, 8 random inventories, 4,800 random moves at home that may lose and make nothing, locked rooms, the test room, and up to four dodos in one raid whose copies must agree through slow post | 2026-12-28 | 374 pass |
| `tests/raid.cjs mouse` | Title to shop, bench, errands, hatch, a kill, looting, map, pause, extraction, home and a claimed errand, by real browser events | 2026-12-28 | 22 pass |
| `tests/chores.cjs mouse`, `touch`, `pad` | Small jobs: none before the first escape, three for an older save, listed on a trip, kept or swapped at its end, paid, taken down | 2026-12-28 | all pass |
| `tests/raid.cjs touch` | The same at 874 × 402 with multi-touch | 2026-12-28 | 22 pass |
| `tests/raid.cjs pad` | The same with a simulated standard controller | 2026-12-28 | 22 pass |
| `tests/throw.cjs mouse`, `touch`, `pad` | Aiming, throwing and swapping all three throwables, with damage; the cloud and the fire are drawn where they act; by touch, no two buttons overlap | 2026-12-28 | all pass |
| `tests/parts.cjs mouse`, `touch`, `pad` | Two real saves from each older version load whole; gun parts go on, swap and come off; the bigger magazine fills in a raid | 2026-12-28 | all pass |
| `tests/glass.cjs mouse`, `touch`, `pad` | A save from before clothes comes home bare, clothes can be tried for nothing, bought once, refused when too dear, worn when earned, and the save keeps them |
| `tests/proofs.cjs mouse`, `touch`, `pad` | The list opens from a pause and from the Nest and goes back to each, a trip waits meanwhile, a trip home by the Culvert proves three things, and a save keeps them |
| `tests/food.cjs mouse`, `touch`, `pad` | Tea is drunk from the pockets, the mend button eats when unhurt and mends when hurt, a second helping is refused, and an empty stomach is one word on the screen | 2026-12-28 | all pass |
| `tests/melee.cjs mouse`, `touch`, `pad` | A machete goes from the pockets to its own place; all five land; the oar and the bat send an animal back; a broken bottle is followed by the next; shop, counter, hatch and pockets fit, thumb-sized on a phone | 2026-12-28 | all pass |
| `tests/doors.cjs mouse`, `touch`, `pad` | A raid from before locked rooms gets them filled; no key, no entry; each key opens its door once and what is inside can be searched; open doors survive a save | 2026-12-28 | all pass |
| `tests/keys.cjs mouse`, `pad` | Older settings load whole; a key moves, a clash trades places, the old key stops; still so after a reload | 2026-12-28 | all pass |
| `tests/guns.cjs` | Recorded gunfire is the default, the switch works in Settings and mid-raid and is remembered, older settings load whole, phones fit it, and a copy without recordings makes its own. Uses stand-in recordings | 2026-12-28 | all pass |
| `tests/music.cjs` | Parts of a recording join without a gap, repeat, and resume; the right piece plays on the title, in the Nest, on a quiet island, in a fight, in the cyclone and after a loss; the switch works and older settings load whole; a part that will not load, or a copy without recordings, gives the game's own music; phones fit the settings and credits. Uses stand-in recordings | 2026-12-28 | all pass |
| `tests/flee.cjs` | A clerk hurt by real clicks runs, drops its change and brings two colleagues | 2026-12-28 | all pass |
| `tests/coast.cjs boat`, `cyclone`, `boss` | Leaving by pirogue, the full cyclone, and beating the Factor | 2026-12-28 | all pass |
| `tests/cartographer.cjs` mouse, touch, pad | The Cartographer's flags and rockets, a roof, his end and his key | 2026-12-28 | all pass |
| `tests/chief.cjs` mouse, touch, pad | The Chief Bailiff's stamp, charge, whistle, end and what he leaves | 2026-12-28 | all pass |
| `tests/tracker.cjs` mouse, touch, pad | The Tracker follows a trail over the bridge, crouches, leaps, hurts and can be shot | 2026-12-28 | all pass |
| `tests/wiki.cjs` mouse, touch, pad | Its own button on each device, asking, slips, no answer, reading, scrolling, going back, keys staying out of the text box | 2026-12-28 | all pass |
| `game/app/wiki_tests.blood` | 88 everyday questions each have the right page among the first three answers; every item has a row; old key lists are kept | 2026-12-28 | all pass |
| `game/app/scarf_tests.blood` | Each scarf matches the name over it and no other; tail and scarf settle at 10 to 120 pictures a second; head and body reach the aim the short way and the neck never twists too far; each dodge has its own roll; the cloth trails, hangs down the back, keeps its length and comes to rest; a roll starts and ends without a jump and moves in every picture at 120 a second | 2026-12-28 | 6 pass |
| `game/app/part_tests.blood` | A cane leans to the side it is on, swings past upright and comes to rest at 20 to 120 pictures a second; dead centre it still picks a side; out of reach it stays put; a paused picture moves nothing; root and length are kept; drawing it moves nobody | 2026-12-28 | 5 pass |
| `tests/weather.cjs` mouse, touch | The forecast is the weather outside, and each kind looks and sounds different; drops stop with the shower and frogs wait for its end | 2026-12-28 | all pass |
| `tests/feel.cjs` | The ring stays under the hand, a swipe does not swap guns, presses a little too soon are kept, a flick and click hits the spot | 2026-12-28 | all pass |
| `tests/zoom.cjs` mouse, touch, pad | Zoom by drag, wheel, pinch, keys and controller; gentle limits; two thumbs do not set it off; kept after a reload; older settings still load | 2026-12-28 | all pass, not yet tried on a real trackpad or phone |
| `tests/stick.cjs` | Aiming with a simulated stick that trembles, drifts and springs back; help lingers on an enemy without jumping; holding LT turns to a clerk in a quarter of a second, and not when turned off; the sliders | 2026-12-28 | all pass, not yet tried on a real controller |
| `tests/pointer.cjs` | The pointer shows in menus and gives way to the reticle in a raid | 2026-12-28 | all pass |
| `tests/saves.cjs` | Closing mid-raid, an edited slot, two damaged slots, bad and good copies, death and remains | 2026-12-28 | all pass |
| `tests/design.cjs` | At 874 × 402 by touch: every control on every panel is thumb-sized and on the screen, panels close, the map does not stop the raid, the last page fits | 2026-12-28 | all pass |
| `tests/lab.cjs mouse`, `touch`, `pad` | The test room: in from the title and from a paused raid, every item and enemy spawned, search, favourites, undo, reset, repeat, enemies made to order and placed by hand, the shooting range, a room built, kept, shared as a code and loaded, a challenge, 30 seconds under fire unhurt, any place, weather and speed, unlimited ammo on and off, and the real save unchanged | 2026-12-28 | all pass |
| `tests/line.cjs mouse`, `touch`, `pad` | The command line: opened, typed into or chosen from, suggestions, history, help, a word it does not know, cheats refused on a real trip, and the tools: hitboxes, free camera, savepoint, bound key, screenshot | 2026-12-29 | all pass, not yet tried on a real phone or controller |
| `tests/faults.cjs` | One check for each fault found in the running page, so it stays fixed | 2026-12-28 | all pass |
| `tests/foe.cjs` | A clerk who loses the dodo throws a tin after them, seen in the page | 2026-12-28 | pass |
| `tests/together.cjs` | Two pages in one raid with 150 ms between them: they start side by side, your own dodo does not wait, panels do not stop the clock, both copies agree every second, and one leaving frees the other. The post is the script itself | 2026-12-28 | all pass |
| `tests/highlands.cjs` mouse, touch, pad | The second place is chosen, shown on the map, crossed by its bridge, saved, taken up again and left by the goat track | 2026-12-28 | all pass |
| `tests/smooth.cjs` | Two pages running by their own clocks, one started late, each darting about: how smoothly the friend is drawn, how level the clocks stay, and that the delay shown is sensible. `1`, `2` or `3` pretends a bad connection | 2026-12-28 | Pass. Before the fix of the same day a friend's speed changed by 360 m/s between two pictures; now under 9 |
| `tests/hall.mjs` | The relay by itself: who may come in, one order for all, leaving, coming back, and nonsense turned away | 2026-12-28 | Pass |
| `tests/wire.mjs` | Shared raids of two to four without a browser: the real game, relay rules and post on a clock of their own, with random keys while lines drop, phones sleep and pages reload. Everybody carries a melee weapon, and afterwards goes home, finds the others in the Nest and sets out twice more. Nobody may be stuck at the end and everybody must have had the same raid. `node tests/wire.mjs [seed] [parties]` | 2026-12-28 | Pass |
| `tests/party.cjs` | Four players, two with a mouse and two on phones, over the real relay running on this machine: they meet by a link, agree every second, one reloads and comes back, one loses the line, one falls asleep and comes back, one gives up. Needs `npm install` in `relay/` | 2026-12-28 | Pass. The relay has not run on Cloudflare yet |
| `tests/lobby.cjs` | A mouse player and a phone player find each other, set out, agree every second while notes go missing, one gives up while the other plays on, they set out again, and a cut connection leaves each playing alone. The live room is a stand-in | 2026-12-28 | all pass |
| `tests/nest.cjs` | After a shared trip a mouse player and a phone player stand in one Nest and see each other walk, each chest opens only for its owner, nobody is left behind, "Go again" leads back to the others, and one can leave. `tests/party.cjs` does the same with four |
| `tests/spots.cjs <older commit>` | Before and after pictures: about 100 spots (both places, weather, the Nest, every screen on a desktop and a phone, each enemy) photographed in an older version and in this one. Fails when a spot changed that `--expect` did not name | 2026-12-28 | a version against itself: nothing differs; against the update that mended the floating shelves: finds them |
| `tests/monkey.cjs mouse`, `touch`, `pad` | Random input, watching for traps, broken numbers and saves that will not load. An odd seed starts with full pockets: melee weapons, throwables, food and medicine. Takes a seed and a number of rounds, and `night` to play horde mode instead, where the player's own game must stay unchanged | 2026-12-28 | all pass |
| `tests/graphics.cjs` | The Graphics page on mouse, touch and controller: each level is chosen, drawn without an error and kept, there is more to see at each level up to High, the scenery slider thins the undergrowth, and older settings load |
| `tests/cost.cjs <commit>` | Seven places take no more than 10% longer to draw than in an older version. On GitHub for every change to the looks |
| `tests/pace.cjs` | The quality ladder on made-up screens of 30, 60, 120 and 144 Hz: eases one small step for a few late pictures, goes further when always late, comes back after a heavy stretch, tries again ever more rarely, gives the picture back when 120 is out of reach. The practice drawing while loading covers every model and effect | 2026-12-28 | all pass |
| `tests/gauge.cjs` | Measuring play and loss of control (stuck, deaf, frozen, keys held or going elsewhere): what is saved, its cost, one write at a time, and that no database, a failing one or a broken gauge leaves the game running | 2026-12-28 | all pass |
| `blood test game/bots`, `scripts/robots.mjs` | Robot dodos of three skills play whole careers on both islands: no traps, nobody where nobody can stand, no raid without an end, the same seed plays the same. Balance and stuck spots go in its report | 2026-12-28 | 3,840 raids, no crashes; stuck spots reported |
| `game/app/turn_tests.blood` | Keys, sticks and thumbs follow the turned picture, a point on the screen and its place on the ground agree both ways, and a press on the map finds its place; rain falls on every part of the picture on a wide screen | 2026-12-28 | all pass |
| `tests/tape.cjs` mouse, touch, pad | "That felt wrong" keeps a report that plays back identical to the last bit; a crash is reported with the wasm stack, survives a lost connection and is sent on the next visit; a guest, or a page without a database, keeps nothing; the readout agrees with the page | 2026-12-28 | all pass |
| `tests/shelf.cjs` mouse, touch, pad | A trip with a visit to the test room, a return to a kept moment and a closed page in the middle is one recording that ends exactly where the trip did; jumping, stopping, saving to a file and watching from one; one that goes another way is put right at the next mark; a guest keeps nothing | 2026-12-28 | all pass |
| `tests/speed.cjs` | Logic time and memory growth | 2026-12-28 | see PERFORMANCE_REPORT.md |

The browser tests use a fixed island seed; set `SEED` to try another. Set `RATE=120` to draw as often as a fast screen does: at 60 nearly every picture has a tick before it, which hides faults that show between ticks. They step time by hand and move the dodo between places instead of walking. They run in Chromium with software graphics.

The camera is turned, so east is not right. A test that aims or walks by compass asks the driver: `g.way(dx, dz)` gives the direction on the screen or a stick, and `g.stride(dx, dz, pictures)` walks it with the keys.

## Not tested
- **A real iPhone, or Safari at all.** This is the main target and the biggest gap. To check there: load time, frame rate after ten minutes, both thumbs with buttons, the home indicator and notch, sound after a phone call, the page after switching apps, saving after a day.
- A physical controller. Firefox. Windows and Mac graphics drivers.
- Sound by ear. It runs without errors; nobody has judged it.
- Leaving by the smuggler's cart in a browser.
- Installing to the home screen and opening offline.
- Whether it is fun, fair or clear to someone who did not write it.

## Before and after pictures
Run `tests/spots.cjs` on merged main before the playable page is updated, with the commit now on that page. Name what was meant to change by the start of its spots: `--expect "highlands, screen hatch"`. Everything else that differs is an accident until someone has looked at its picture in `tests/out/spots`: before on the left, after on the right, boxes round what moved. The pictures stay out of the repository.

Trips come from stored saves with the staff sent away, a set hour and a set clock, so loot, patrols and dice change nothing. The dodo has a spot of its own and is left out of the rest. A new building, screen or enemy should get a spot in the list at the top of the script; one the older version lacks counts as new. It compares averages of 8 by 8 pixels, so it will not see a change of a few pixels, and it says nothing about movement or sound.
