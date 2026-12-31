# Performance

Measured 2026-12-28 in headless Chromium in a cloud container **without a graphics card**. Logic times are meaningful; there is no frame rate to report yet. Drawing times from a real Mac are further down.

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

## On a real Mac
Measured 2026-12-28 on an Apple M1 Pro in the Claude desktop app's browser (Chromium, ANGLE on Metal), for a 1512 × 862 window at two dots a point. Each figure is milliseconds of drawing a picture, from batches of ten closed by a read-back, lower quartile of nine, old and new drawing code taking turns on the same pictures. The browser pane was hidden, so these are drawing times and not a frame rate.

| Setting | Nest | Meadow | Mist | Cane |
|---|---|---|---|---|
| Automatic, before | 7.3 | 7.5 | 7.5 | 8.4 |
| Automatic, now | 6.0 | 5.9 | 6.2 | 6.6 |
| Automatic, stepped down to 3/4 of the pixels | 4.7 | 4.6 | 4.8 | 5.4 |
| Automatic, stepped down to half the pixels | 3.5 | 3.5 | 3.7 | 3.9 |
| High, before | 9.9 | 10.4 | 10.4 | 11.0 |
| High, now | 8.3 | 8.6 | 8.5 | 9.5 |
| Low, before | 2.3 | 2.9 | 2.4 | 3.3 |
| Low, now | 2.0 | 2.1 | 2.1 | 2.1 |

- The picture is the same to within 1 to 2 steps in 255 on average; at most 1 dot in 1,000 moves by more than 24.
- The saving comes mostly from the packed colour format (about 1 ms). Smoothing edges before scaling up, and not fetching back old contents, give 0.1 to 0.3 ms between them.
- Pixels are what cost. With next to no world pixels a picture still takes about 1.4 ms, so that is the floor at this window size with the scene as it is. Of that, about 0.4 ms is the models.
- Tried and left out: a separate shader for things without holes. It saved about 0.15 ms and needed changes to `scene.blood`.

## The new dodo
Measured 2026-12-28 in the test room, old and new builds taking turns in the same software-drawn browser: 384.7 to 390.4 ms a picture (1.5 %), 0.14 to 0.15 ms of logic, 64 to 78 draw calls, 199,000 to 216,000 triangles. It covers about as many pixels as before and uses the same shader. Not yet measured on the Mac.

## Risks
- **The iPhone needs a soft picture to hold 60.** Records of 2026-12-28 in the Claude app: 45 to 50 pictures a second in a raid at half the pixels (1665 x 719), 57 to 60 on the plainest step (1305 x 564), with 0.5 to 1.5 ms of our own work. Leaving out ambient occlusion or multisampling alone bought next to nothing. Which part of the drawing holds it back is not known.
- Heat over a long session is unknown.

## Measured while playing
`web/gauge.js` counts every picture while the game is played on the private page and saves a summary each minute, and when the page is put away, to the page's own database (collection `runs`, one record a session, the newest 80 kept). A record has, for the raid, the Nest and the panels apart: pictures a second, middle and slowest waits, the page's own working time, the graphics card's time where the browser tells it (Chrome does, Safari does not), what was drawn, the quality step and the picture size. It also keeps up to 40 waits over 45 ms with what came just before. It holds the browser, graphics card and screen, and nothing about the save.

Since version 2 a record also says whether the player kept control, in `odd` (up to 60 entries, each with when it began and how long it lasted): `away` (the page shows but the keyboard goes elsewhere, with the clicks that failed to bring it back), `deaf` (a direction is held and the dodo does not try to move), `stuck` (it tries and stays put for 2.5 seconds, with the place), `held` (one set of keys or buttons down for 30 seconds), `unplugged` (the controller in use is no longer there), `frozen` (in play but the clock stands still) and `gone` (no picture was asked for in 5 seconds although the page was not reported hidden, as when another panel covers it; it is left out of the frame rate). Each line also has the device in use (0 mouse and keys, 1 controller, 2 touch), whether a controller is connected, metres walked and how often the pointer moved, so a player who has let go can be told from one who is not heard. In a shared raid it has `friend`: how old the news from the furthest behind player was (middle, 95 in 100, worst, in milliseconds), the share of time this machine slowed down for another, and `rough` when a bad connection was put on for a test, which leaves that minute out of any finding. Presses and clicks are counted, and what is typed is never kept. The held keys of a `held` entry are kept as the game's own key numbers. `broke` has the error if the game stopped.

- Only the page's owner can write there or read it, so friends are never recorded. Without a database, as on localhost or in another copy, it does nothing.
- Counting costs about a tenth of a microsecond a picture in the test browser.

First records from Safari on the Mac (2026-12-28, window 1512 x 852): 39 pictures a second in a raid at full sharpness, 57 at half the pixels. The ladder had wrongly decided in the first seconds that softening did not help, and never looked again; it now does. Why it was wrong: Safari, and apps on the iPhone that show pages with Safari's engine, hold a page inside another page to 30 pictures a second until it is first tapped or typed in ([WebKit bug 165694](https://bugs.webkit.org/show_bug.cgi?id=165694)). An untouched iPhone record at 34.5 ms shows it plainly. The ladder now ignores that time. The Claude app on the same Mac holds 60 at full sharpness. Quality steps run from 0 to 7 since then, and from 0 to 5 in older records; the old steps 0 to 5 are 0, 2, 4, 5, 6 and 7 now.

The practice drawing while loading adds about 1.3 s in a browser that draws in software. It has not been timed on a graphics card.

## The dodo's cloth, turning and rolls, 2026-12-28

One dodo at the same spot, 1280 × 720, old build against new, middle of 12 alternating runs, software drawing in Chromium: working out a picture went from 0.19 to 0.21 ms; drawing it 498 and 475 ms, which is no difference beyond noise. Draws went from 78 to 74, triangles from 216,156 to 216,380. Feather movement adds no draw and no data. Not measured on an iPhone, nor with four dodos on a graphics card.

Records of 2026-12-28 from 20:28 to 23:33 UTC, about an hour and a half of play on the Mac with Picture quality on High: 60 pictures a second throughout. The one uneven moment (12 late pictures in nine seconds) came with 508 draw calls a picture. Animals were drawn part by part, one animal at a time. `Scene.gather` now puts everything of one kind together: a full mill in horde mode went from 163 runs to 37 before shadows, with 119 comparison pictures the same.

## Graphics levels, 2026-12-29
Settings has a Graphics page with seven levels and Automatic. `LEVELS` in `web/gl.js` says what each draws, `share` in `game/art/part.blood` how much of the low growth, `Scene.shine` how many lamps. A richer thing goes on High and is left out further down, never the other way round.

| | Saver | Low | Balanced | High | Ultra | Max |
|---|---|---|---|---|---|---|
| Pixels, millions at most | 0.6 | 1.1 | 1.9 | 3.6 | 5.8 | 9.6 |
| Edges smoothed | once | once | 4 samples | 4 samples | 4 samples | 4 samples |
| Shadows | 1 look, 1024 | 4 looks, 2048 | soft, 2048 | soft, 2048 | soft, 4096 | soft, 4096 |
| Corners darkened, sunbeams | no, no | no, no | yes, no | yes, yes | yes, yes | yes, yes |
| Undergrowth | a third of the turf | half | without tall grass, litter, stones, daisies | all | all | all |
| Lamps | 3 | 5 | 8 | 8 | 8 | 8 |
| Enemies | light | light | full | full | full | full |
| Pictures a second | 60 at most | free | free | free | free | free |
| Village at 1920 x 1080, ms in software | 262 | 562 | 1179 | 2009 | 2742 | 4470 |

**Steam Deck** (saved as 7) is High with one dot drawn for each of its screen, 1.1 million at most. It was Balanced until the first real Deck was timed, on 2026-12-30 (see "On a real Steam Deck"): dot for dot the two cost the same there.

**Pictures a second** (`Settings.cap`) uses the same clock as Saver's 60 (`Host.every`). While it is on, lateness is judged against the limit and by the average wait, because 60 on a screen of 90 comes as one refresh and two by turns. Without that, Saver and a limit of 60 would have looked like a slow card there and lost dots.

Automatic starts at High, softens the picture in small steps, and only then goes to Balanced, Low and Saver. Since the evening of 2026-12-29 it goes on from where it ended last time on that machine (`Host.known`, kept as `rung` in the store once a step has lasted 10 seconds), and a phone nobody has played on begins at half the dots. It still climbs whenever there is room.

Why: the first iPhone raid on the new looks (record my942m8i5px8, 2026-12-29 19:40) ran at 28 pictures a second in its first minute and 45 in the second. It stood at the best picture, which takes that phone 51 to 54 ms, until second 26, and then went down to the plainest step, where it stayed. Each visit repeated that. The plainest step itself is not quick enough for 60 in a raid, though it is at the Nest (59). A raid there has 800 to 1,050 thousand triangles, shadows included, against 340 at the Nest; whether triangles or something else holds it back is not known. From here on a line in `runs` also says how long pictures took at each step (`rungs`: step, pictures, middle in ms) and whether the page had been touched yet (`greeted`), since Safari's engine allows 30 a second before that. `loaded` no longer grows when the page is put aside right after loading.

### Fewer dots, kept crisp (2026-12-29)

Drawn with the card of an M1 Pro, High, full screen (3024 by 1724), milliseconds a picture, the lower quarter of nine rounds:

| | village | cane | mill | forest | crowd |
|---|---|---|---|---|---|
| High as it was (0.83 of the width) | 8.6 | 7.9 | 9.9 | 9.6 | 13.5 |
| High, sharpened | 8.2 | 8.7 | 10.2 | 9.9 | 13.5 |
| 0.67 of the width, sharpened | 6.5 | 6.1 | 7.3 | 7.0 | 10.6 |
| 0.67, the whole of FSR 1 | 8.5 | 7.8 | 8.7 | 8.5 | 12.4 |
| Every dot of the screen | 11.2 | 10.9 | 13.4 | 13.0 | 17.3 |
| High, shadows not drawn again | 8.3 | 8.0 | 9.7 | 9.5 | 13.1 |
| High, no models at all | 6.2 | 6.1 | 8.5 | 7.7 | 7.8 |

Differences under about 0.7 ms are within the noise of this run.

- **Sharpening** is the second half of AMD's FSR 1. It costs next to nothing, and at rest the picture is a little closer to one drawn with every dot (likeness 0.957 to 0.962 in the village, 0.922 to 0.927 in the garden, 0.954 to 0.952 at the mill).
- **The first half of FSR 1**, which enlarges along edges, costs 1.4 to 2.1 ms at this size. In less time than that the game can draw 0.76 of the width instead of 0.67 (reckoned from the rows above), which looks closer to the full picture in all three places. So it is left out.
- **A level chosen by hand** now gives up dots, never effects, while pictures come late, down to half of them, and climbs back after four calm seconds (`EASE` in `web/main.js`). It gives nothing up to go faster than 60.
- **Keeping the shadows of still things** would save 0 to 0.4 ms, and needs a second shadow picture to put the moving ones into. Not done.
- **Drawing only what is visible**: things outside the view were already left out (`Scene.visible`). Even with no models at all only 1.4 to 2.4 ms go outside a crowd, so finding the few that stand behind others cannot pay with this camera, which looks down on everything. Not done.

## Before anything that changes the looks is merged
`node tests/cost.cjs origin/main` draws seven places in the older version and in this one, by turns in one browser, and fails if one takes more than 10% longer or has more than 20% more triangles. GitHub runs it on every pull request that touches `game/art`, `web/gl.js` or `web/shaders.js`. Where a change is worth more than that, say so in the pull request and give it the label `heavier`. It draws in software: good for comparing two versions, no guide to what a graphics card finds dear.

## If it is slow
Set Graphics to Low, or Saver on a phone. For work on it, on the evidence of the Mac: draw fewer pixels first, then use 2 samples instead of 4 (0.3 to 0.5 ms). Grass, the shadow map and ambient occlusion each cost little there.

## The player's zoom, 2026-12-28

Measured at six places (beach, village, mill, cane, highland bridge, highland cane), 1280 × 720, software drawing in Chromium. All the way out against the usual distance: 3 to 10% more time a picture, up to 25% more triangles in five places and 80% more at the highland cane, which cost 6% more time there. Time spent in Blood did not change. Pixels are still the cost, and zooming adds none. Not measured on Ivan's Mac.

Since 2026-12-29 the player can go twice as far back as usual, and close in to about a third. In the same kind of browser the furthest zoom took 67% longer than the usual one in the village and 17% longer by the cane, and 54% longer in the village at the iPhone's shape, with 1.6 to 4.2 times the triangles. The closest took 9 to 28% less. Before the new scenery, one run each. Not measured on the Mac or the iPhone. If the furthest is slow, turn down `WIDEST` in game/app/state.blood.

While the dodo creeps, hides or wears a coat the camera goes back by itself, since 2026-12-29 to 2.5 times the usual distance (`FURTIVE`, was 1.65). In the same kind of browser at 960 by 540 that took 23 to 50% longer a picture than at 1.65, over five places on the first island, with 66 to 92% more triangles. Not measured on the Mac or the iPhone.

## Soft shadows, sunbeams and rooms, 2026-12-29
Old and new build taking turns in a software-drawn browser at 960 by 540, middle of five pictures. Such a browser makes triangles and pixels look dearer than a graphics card does. Not measured on the Mac or the iPhone yet.

| Place | Full quality | Plainest step |
|---|---|---|
| Village | 11% longer | 6% |
| Highland forest | 13% | 2% |
| Inside a small house | 20% | 11% |
| Inside the mill | 36% | 25% |

Indoors most of it is the roof and upper walls, which are now drawn into the shadow map there as they always were from outside. If it is slow, take the eight taps in `shadow` down to six first, then the beams (`uMisc.x`).

## The turned camera and the softer light, 2026-12-28

Old build against new, three alternating runs, 1280 × 720, software drawing in Chromium, middle of 13 pictures. The village took 983 ms before and 984 after. Under the big tree at the mill it went from 1,218 to 1,371 ms, 13% more, because leaves now test whether they stand before an animal in view. Working out a picture stays at 0.3 to 0.4 ms, and triangles are within 1%. Not measured on the Mac or an iPhone: compare the next records there, in woods above all. If woods are slow, the first thing to drop is `uGaps` (the openings round enemies), then the soft edge of sight.

## Denser ground, undergrowth and trees, 2026-12-29

Old build (94e96c6) against new, turn about on the same pictures, 1280 × 720, software drawing in Chromium, middle of five. Not measured on the Mac or an iPhone: compare the next records there.

| Place | Picture before | after | Blood before | after | Triangles before | after |
|---|---|---|---|---|---|---|
| Meadow | 835 ms | 991 ms | 0.39 ms | 0.26 ms | 157,000 | 206,000 |
| Village | 881 | 1,030 | 0.32 | 0.25 | 441,000 | 496,000 |
| Beach | 901 | 985 | 0.36 | 0.21 | 127,000 | 156,000 |
| Wood | 1,111 | 1,432 | 0.39 | 0.40 | 747,000 | 956,000 |
| Highland forest | 1,013 | 1,250 | 0.43 | 0.35 | 312,000 | 537,000 |

A software renderer pays far more for triangles than a graphics card does. Blood got quicker because plants now stand in plots nine metres wide (`Scene.plant`), and a plot out of the picture is passed over in one look. Loading takes about 0.2 s longer. If it is slow: fewer leaves in `Pen.crown` first, then a wider step in `undergrowth`, then one tile instead of two in the `ground` shader.

## Sea, houses and wildlife, 2026-12-29

94e96c6 against everything together: the ground and plants above, the new lighting (PR 157), then sea, houses and wildlife. Same way of measuring. Not measured on the Mac or an iPhone.

| Place | Picture before | after | Blood before | after |
|---|---|---|---|---|
| Meadow | 847 ms | 1,089 ms | 0.33 ms | 0.27 ms |
| Village | 893 | 1,234 | 0.36 | 0.27 |
| Beach | 879 | 1,143 | 0.33 | 0.17 |
| Wood | 1,115 | 1,661 | 0.40 | 0.34 |
| Highland forest | 990 | 1,347 | 0.42 | 0.34 |

By sums from the two earlier measurements, the sea, houses and wildlife are about 3 to 7% of that; the rest is plants and light. Wildlife is at most about 50 small things: the flyers join the one draw for dust, and crabs and geckos are one draw each.

### Trees with rounded leaves (2026-12-29)

Leaves went from two triangles to four, and a leaf inside a neighbouring clump is no longer made. Before and after, both with the new lighting, sea and houses, taking turns in a software-drawn browser at 1280 by 720, middle of five pictures: meadow 1,103 to 1,118 ms, village 1,212 to 1,235, beach 1,155 to 1,150, wood 1,662 to 1,776, highland forest 1,333 to 1,423. Triangles in the wood went from 956,000 to 1,118,000. Not measured on the Mac or an iPhone. If it is slow: fewer and larger leaves, the two numbers each tree gives `Pen.canopy`.

### Things along the walls, and boulders (2026-12-29)

Measured together with the trees above, against the build before both, same method on a busier machine: meadow 1,093 to 1,152 ms, village 1,229 to 1,277, beach 1,167 to 1,178, wood 1,787 to 1,856, highland forest 1,479 to 1,553, so 1 to 5% for the two together. Up to 6 more draws in the village. Not measured on the Mac or an iPhone.

### Water that reacts, and soft reflections (2026-12-29)

Software-drawn browser, 1280 by 720, milliseconds a picture without and with (two rounds by turns, each the fourth fastest of eleven): sea 1137, 1119 and 1174, 1184; beach 1100, 1081 and 1097, 1111; rain 1462, 1442 and 1446, 1450; a lamp in the rain at dusk 1352, 1352 and 1359, 1353. So about 5% more at sea and nothing to tell from noise elsewhere. `tests/cost.cjs`, which only looks at dry places on land: 1% on average. Not measured on the Mac or an iPhone.

The rings and the lamps' reflections are flat patches drawn with the dust, from Balanced up. The damp sand, the flakes of sun and the sheen are a few sums in shaders that were running anyway, and are drawn at every level.

### Footprints that wear away (2026-12-29)

211 footprints in and around one picture took 1108 ms against 1074 ms with none, about 3%, in a software-drawn browser at 1280 by 720 (middle of nine, by turns). There may be 200 at High, 60 at Low and none on Saver. Not measured on the Mac or an iPhone.

### The same scenery, made cheaper (2026-12-29)

`tests/cost.cjs` found the second round of scenery up to 26% slower (the tea house). Each material looked up the noise inside its own branch, and a machine that runs all branches pays for all of them. Now every material shares two looks. Trees have fewer, larger leaves, climbers a third fewer, boulders a third of the triangles. With the shadow taps of the graphics levels written out, the seven places came out 1 to 9% slower than those levels without this scenery, 7% on average, with 6 to 18% more triangles. The test swings by about 5% from run to run. On Saver nothing stands along the walls and no small animals come, on Low half as many come.

GitHub's machine disagreed: 29 to 41% slower than main (6649086), cause unknown. So it was measured on the M1 Pro, High at 3024 by 1724, nine rounds by turns, lower quartile, milliseconds a picture. "Before" is the graphics levels (01efa51), "after" adds this scenery (f1180ed).

| Place | Before | After |
|---|---|---|
| Village | 10.0 | 10.55 |
| Cane | 8.13 | 8.17 |
| Village house | 7.47 | 7.75 |
| Mill | 7.19 | 7.56 |
| Garden | 7.80 | 7.93 |
| Forest | 7.75 | 7.65 |
| Tea house | 7.89 | 8.24 |
| Crowd of 32 | 10.28 | 10.54 |

About 0 to 5% more there. The surface materials cost up to 7% inside the mill; the waves on the sand could not be told from noise. The look-up behind the waves was moved to the corners of the mesh afterwards (e466cf3), which was not measured on the Mac. No iPhone has been measured.

### What else could be lighter (2026-12-29)

Each idea was timed on the M1 Pro before anything was built, on High, full screen.

- **Loading with helpers: built.** Most of loading is making 621 models and 9 textures from code. `furnish` in `web/bridge.js` now shares that list with up to three copies of the game in workers (`web/crew.js`, two on a phone), and works through it itself as well. In the test page on the Mac it took 3.3 to 4.5 s against 7.0 to 8.8 s alone (the Claude app gives a page in the background little power; in play the whole of loading took 4.0 s before). In the software browser: 1.1 s against 2.3. That page was in the background while the game was being played, and real play did not show the gain: 3.0 to 4.1 s to the first picture in four loads with helpers, 3.3 and 4.0 s in the two before, with 0.23 to 0.30 of the list done by helpers. They came too late: a helper needs about a quarter of a second to get ready, and was only called once the game had arrived. Now the game and the helpers are sent for first (`hire`), before the store and the shaders, which saves about 0.5 s of 8.5 in the software browser on a slowed network. The results are the same to the byte, and a helper that never answers costs nothing (`tests/pace.cjs`). The gauge records `loaded` and `helped`, the share of the list the helpers did, and `steps`: the milliseconds since the page was opened at which our code began, the store was open, the shaders were made, the game had arrived, the save was read, and the models were made. What is left up to `loaded` is drawing everything once.
- **Route finding in a worker: not done.** A whole step, rules and picture list together, takes 0.1 ms in the village and 0.3 ms with 60 enemies, 0.6 ms at worst. Answers from a worker would also come at different moments for each player.
- **Lighter textures: not done.** With ground textures of 2 by 2 dots the picture was no faster in any of four places.
- **Reusing objects: not done.** Ten seconds of play left 1.6 MB to clear away, and the game's own memory did not grow in 30 seconds with 60 enemies.
- **Simpler distant objects: not done.** The camera looks down, so everything is about equally far away. Half the triangles in every model would save about 1.5 ms of 16 in a crowd of 32 and nothing measurable elsewhere, for a second set of models to build and hold. On an iPhone leaving out the models altogether changed nothing. Worth another look if crowds grow well past 40.

## On a real Steam Deck, 2026-12-30

The first speed test on a Deck (Chrome in Desktop Mode, card `vangogh`, build 59f8119), in milliseconds a picture:

| | Village | Cane | Mill | Forest | 32 enemies |
|---|---|---|---|---|---|
| Saver | 3.8 | 3.5 | 5.2 | 3.9 | 4.8 |
| Balanced, 1.9 million dots | 15.2 | 15.7 | 21.2 | 16.2 | 19.9 |
| High, 3.6 million dots | 24.0 | 24.0 | 32.6 | 27.1 | 30.7 |
| High, half those dots | 14.7 | 15.0 | 21.3 | 16.0 | 19.6 |
| High, models in one flat colour | 18.4 | 19.0 | 16.5 | 17.3 | 20.2 |
| High, no plants | 20.8 | 16.1 | 31.6 | 16.1 | 28.2 |

The first seconds of real play there, at the Deck level in a window of 1198 by 542: a steady 45 a second, which is its limit, and 9.4 ms of card time in a raid out of the 22 there are. Later that day, eight minutes of horde on the full screen (1280 by 800): 45 a second throughout, card time 12 to 13 ms and 15 at the slowest, 10 late pictures. Both were before the two changes below.

**Hidden dots.** Half of the mill's time went on painting models. Counting in the test browser how often each dot of a picture is painted showed why: the mill's floor is boards over a slab, in one model, and the slab came first. An Apple card sorts that out by itself, the Deck's does not. Buildings and plants are now put in order once, while loading, the nearest triangle first (`nearest` in `web/bridge.js`). Times each dot is painted, before and after, the ground included:

| Village | Cane | House | Mill | Garden | Forest | Tea | 32 enemies |
|---|---|---|---|---|---|---|---|
| 1.32 to 1.14 | 1.43 to 1.29 | 1.76 to 1.31 | 2.38 to 1.37 | 1.58 to 1.25 | 1.76 to 1.35 | 2.06 to 1.41 | 1.52 to 1.34 |

The picture stays the same: at most 27 dots in a million differ enough to see. The gain in milliseconds has not been timed on a Deck. Corners are shared a little less, so cards that sort by themselves have slightly more corners to work out. Drawing the solid models twice, first for depth alone, would bring the mill to 1.08, but it would double those corners for every card, so it was left out.

**The level.** Balanced and High cost the same there dot for dot, so the Deck level now has High's undergrowth and sunbeams for its 1.1 million dots. If pictures come late it gives up dots, as every chosen level does.

## Crowds, 2026-12-30

A night's test on the M1 Pro Mac, nearly five hours and 150 rounds (build 59f8119, 3.6 million dots): High took the same 9.6 to 16 ms in the last hour as in the first, so heat does not slow it. In flown-through play every place held 60 but the pile of 32 enemies, where 19 of 40 rounds fell below 58 and most of those stayed between 50 and 58. The very last round was slow everywhere, most likely because the Mac was being used again. In real play the Mac's horde minutes have held 59 to 60 since our own tests stopped running beside them.

The enemies themselves are 2.8 ms of the 15.4 there. Each is about 17,500 triangles, drawn once for the eye and once more for its shadow. Shadows are now cast by the simpler models that Saver and Low already had (`shade_model` in `game/art/scene.blood`): 260,000 triangles of enemy shadow instead of 561,000 in that pile, out of 1.9 million in all. Side by side the shadows cannot be told apart. The gain in milliseconds has not been timed.

With 120 enemies up at once (more than the game sends: 40 is its most) the game stopped for 50 to 90 ms now and then. It was their feet: 475 steps a second, each made of about twenty pieces of sound. Of the enemies' steps only the twelve loudest in a quarter of a second are now made (`lostInCrowd` in `web/audio.js`); the rest cannot be told apart. Our own work a picture, in a test browser on a server, played at normal speed:

| Enemies | Steps a second | Usual | Slowest 1 in 20 | Longest |
|---|---|---|---|---|
| 40, before | 143 | 3.0 ms | 5.1 | 7 |
| 40, after | 143 | 1.9 ms | 3.6 | 5 |
| 120, before | 475 | 6.7 ms | 13.0 | 92 |
| 120, after | 475 | 2.8 ms | 4.5 | 7 |

Ivan then chose a lighter crowd from a side-by-side picture (2026-12-30): with many enemies in view only the nearest are drawn in full, and the rest with the simpler models of Low (`game/art/crowd.blood`). In full: 14 on Balanced, 20 on High, 36 on Ultra, 60 on Max, and half as many once Automatic or a chosen level has given up some sharpness because pictures come late. Bosses and boars are always in full. On the M1 Pro Mac at 3.7 million dots, by turns, the middle of 48:

| Enemies drawn | All in full | Lighter crowd |
|---|---|---|
| 0 | 9.6 ms | 9.6 ms |
| 26 | 14.1 | 14.1 |
| 62 | 19.5 | 18.2 |
| 118 | 22.6 | 20.7 |

The speed test's crowd figures are how many enemies were asked for, not how many were drawn: 130 asked is 97 drawn, and 200 is 118.

Then Ivan asked for higher limits, and what 500 would take. The test room now holds 500 at once (it was 40), and from shift 15 a dodo alone in horde mode meets up to 48 (it was 40; the mill has no room for more, though 120 would run). Everybody up in the mill, in a test browser on a server at 1280 by 720; our own work is thinking, posing and sound together:

| Up at once | Our work, usual | Slowest 1 in 20 | Triangles seen | Triangles for shadows |
|---|---|---|---|---|
| 40 | 1.0 ms | 1.9 | 0.68 million | 0.83 million |
| 120 | 2.1 | 3.5 | 1.18 | 1.34 |
| 250 | 3.2 | 5.7 | 2.07 | 2.16 |
| 500 | 7.9 | 11.7 | 3.93 | 3.81 |

So the rules can carry 500, and drawing gives way first. On the M1 Pro Mac the lighter crowd saved about 1.7 ms for every million triangles, so 500 would add some 10 ms to the 10 of an empty place, before the dots they cover: an estimate, not timed. Memory stayed under 30 MB. Next for 500: a third, still plainer model for the far ones and for shadows, which is about three quarters of these triangles.

## Sound that fell silent in horde mode (31 December 2026)

Ivan reported, on the Mac and the Steam Deck, that horde mode would go silent all of a sudden. In a test browser with 48 enemies up, played in real time, the sound's own clock was 5 seconds behind after 20 seconds and 46 behind after 68: sound was being made slower than it is played. Nothing was broken in the page, and only 50 to 150 sounds were playing at a time.

The cause was what they left behind. Each sound is some twenty parts joined to a shared mix, and none was ever taken off it, so the browser went on working out every finished one until it happened to tidy up. With the recipes switched off, or their parts joined to nothing, there was no delay; without the echoes, or without the volume changes made every picture, it was as long as before. Neither device was measured, but a clock that falls behind is heard there as gaps and then silence.

| After 28 seconds | Before | Now |
|---|---|---|
| 48 enemies | 9.6 s behind | none |
| 500 enemies | not measured | none |

- A finished sound comes off the mix at the next picture (`Sound.clear`).
- The limit footsteps had, the 12 loudest of a kind in a quarter of a second, now holds for every sound of the crowd, and no more of them start while 60 sounds are playing (90 for warnings). What the dodo does is never left out. With 500 enemies the slowest pictures of our own work went from 35 to 50 ms down to 13 to 17.
- If a device stops the sound, or it says it runs and does not, the game starts it again by itself (`Sound.mind`). Before, only a key press or a click could.
- The play record notes it as `silent`, with the reason, so the next horde nights on both devices will show whether this was all of it.
