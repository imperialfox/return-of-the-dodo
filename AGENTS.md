# Working on this repository

## Rules that do not bend
- All game logic is Blood. JavaScript in `web/` only touches browser APIs: WebGL, WebAudio, input events, storage, files. If a change needs a rule, a number or a decision, it goes in `game/`.
- `game/sim` knows nothing about pictures, sound, input devices or the browser. `game/art` reads the simulation and never changes it. `game/app` joins them.
- Nothing is "done" because its code exists. Run it, then update the status in `DESIGN_COVERAGE_MATRIX.md` and `BUG_TRACKER.md` with what was seen.
- Original assets only. Nothing from Escape from Duckov or any other game: no models, names, maps, sounds or text.
- Recordings are the one exception, for gunfire and music only. `recordings/` is ignored by git, and the game must build and run without it.
  - Gunfire (`recordings/guns/`) is bought: licensed for playing, not for passing on. Never commit it while this repository is public. The six in `site/guns/` are others, free for any use (CC0), for the public copy.
  - Music (`recordings/music/`, cut by `scripts/cut-music.sh`) is from www.classicals.de under CC BY-NC 4.0: free to pass on with credit, never for money. The credit in the game (`App.credits_panel`, and the line on the title) is a condition of the licence. `recordings/music/` is ignored by git; the same pieces are in `site/music/` for the public copy.
- Saves already in players' browsers must keep loading. See `SAVE_SYSTEM.md` before changing anything stored.
- Say why in every pull request: the reason, what was ruled out, who decided. `DEVELOPMENT_LOG.md` is built from that by one thread; do not edit it alongside code.

## Toolchain
- Blood **0.0.25**, linux-x86_64 release archive, SHA-256 checked. Reference source: `anomalyco/blood` at commit `f3debcfbd7e3a89b7097d254384a85dd083634ef`.
- Unpack so that `blood` and `std-store` stay together. The build script looks for `blood` on the path, then in `~/.local/blood`.
- `clang` and `wasm-ld` 18 for the web target. Node 22 and Playwright for browser tests.

## Which tests
Tests cost everyone time, so run what the change needs and no more. Every game change: `scripts/build.sh` and the rule tests of what you are working on (`blood test game/sim -k sneak`), then open the pull request.
- With a pull request open, GitHub's machines run every rule test and browser suite the change can reach. Leave it to them: don't run the whole of `blood test` or the same suites here as well. Without a pull request, `node scripts/test.mjs --rules` and `node scripts/test.mjs` make the same choice here (`--plan` shows it first, `--also horde` adds a suite).
- Only colours changed in `game/app` or `game/art` (Ivan, 2026-12-31): the script sees that by itself and runs the screens' rule tests, one trip and any suite that measures colours. No test can say whether a colour looks right, so take one picture of where it shows, look at it and put it in the pull request. Moving or resizing something is not a colour change and gets the usual tests.
- A change to the screens, the models, the page or the Ship's Log skips the rule tests of `game/sim`, which cannot use any of them. A change to `game/words` does not: the rules read it
- After a failure, `node scripts/test.mjs --failed`. Don't rerun what passed when nothing it covers has changed.
- The full set runs once, on the joined game, before a page update: put the label `full` on that pull request. Nowhere else. Once that run has started, later features wait for the next update.
- A pull request taken into a joining one gets the label `joined`: its own run stops, because the joined game's run covers it. GitHub lends 20 machines in all, so every run that isn't needed holds up the update.
- Pictures are slow to draw without a graphics card, so `scripts/test.mjs` draws only the first two on each page (`--pictures` draws all; run a suite by itself to get its pictures). A suite that measures its pictures is marked `looks` there.
- A change to the looks may not make a picture more than 10% slower: GitHub draws it against main with `tests/cost.cjs`. If it is worth more, say why and give the pull request the label `heavier`. Leave costly detail out below High (`LEVELS` in `web/gl.js`, `share` in `game/art/part.blood`).
- A new suite must be listed in `scripts/test.mjs`, and a new file in `game/` or `web/` needs a rule there saying which suites cover it.

## Commands
| Task | Command |
|---|---|
| Type check | `blood check` |
| Simulation tests | `blood test game/sim` |
| Build the page | `scripts/build.sh` |
| Serve | `node scripts/serve.mjs 8099` |
| Trips in a browser | `node tests/raid.cjs mouse`, `touch`, `pad` (needs the server on 8099) |
| Notes, notices and stakes read in passing, and staff talking to themselves (a new place needs its row in `SCRAPS` and its lines in `game/words/lines.txt`) | `blood test game/art/scraps_tests.blood game/app/scraps_tests.blood`, `node tests/scraps.cjs mouse`, `touch`, `pad` |
| Everything the game says: check it, and write the game's copy of it | `node scripts/words.mjs` (the build does this too; `--check` changes nothing), `blood test game/words` |
| Hiding, lanterns, pebbles, the eye | `blood test game/sim -k sneak`, `node tests/sneak.cjs mouse`, `touch`, `pad` |
| Throwing in a browser | `node tests/throw.cjs mouse`, `touch`, `pad` |
| Which side a sound comes from, walls, distance and echoes, measured in each ear; with a folder, a sample to listen to | `blood test game/app/hear_tests.blood`, `node tests/ears.cjs` |
| Recorded or home-made gunfire | `node tests/guns.cjs` |
| What a shot looks and feels like: flames, light, spent cases, rumble, bullet holes, birds leaving the trees, shots under a roof, the steps of a reload, the gun in pieces and what it drops | `blood test game/art`, `node tests/shots.cjs` |
| Recorded or home-made music | `node tests/music.cjs` |
| Gun parts and old saves in a browser | `node tests/parts.cjs mouse`, `touch`, `pad` |
| Proof of life in a browser | `node tests/proofs.cjs mouse`, `touch`, `pad` |
| The looking-glass and clothes in a browser | `node tests/glass.cjs mouse`, `touch`, `pad` |
| The hotbar in a browser | `node tests/bar.cjs mouse`, `touch`, `pad` |
| Melee weapons in a browser | `node tests/melee.cjs mouse`, `touch`, `pad` |
| Food and drink in a browser | `node tests/food.cjs mouse`, `touch`, `pad` |
| Locked rooms in a browser | `node tests/doors.cjs mouse`, `touch`, `pad` |
| The Chief Bailiff in a browser | `node tests/chief.cjs mouse`, `touch`, `pad` |
| The Factor: his wedge, his loading, his purse, his drawer | `blood test game/sim/factor_tests.blood`, `node tests/factor.cjs mouse`, `touch`, `pad` |
| Walking with the pockets, a search or the map open | `node tests/roam.cjs mouse`, `touch`, `pad` |
| The card a mouse gets on any item, what a find is worth beside yours, matching rounds, the load, the nearest way out | `node tests/compare.cjs mouse`, `touch`, `pad` |
| Keeping things, and holding a button before something dear goes | `node tests/keep.cjs mouse`, `touch`, `pad` |
| Prices and marks on squares, sorting two ways, holding on to take a crate or its valuables | `blood test game/sim/tidy_tests.blood game/app/loot_tests.blood`, `node tests/loot.cjs mouse`, `touch`, `pad` |
| Same again, still to find, change underfoot, the end of a trip | `node tests/again.cjs mouse`, `touch`, `pad` |
| Flags and the compass | `node tests/marks.cjs mouse`, `touch`, `pad` (two players: `together.cjs`) |
| Insurance | `blood test game/sim`, `node tests/hatch.cjs mouse`, `touch`, `pad` |
| Finding things in the stash, what came home, what the trader is short of, the list of ways out | `blood test game/sim`, `node tests/find.cjs mouse`, `touch`, `pad` |
| The Nest's stages, and improving it while you stand in it | `node tests/home.cjs mouse`, `touch`, `pad` |
| Work left at the bench during a trip | `blood test game/sim`, `node tests/jobs.cjs mouse`, `touch`, `pad` |
| Small jobs, which never run out | `blood test game/sim`, `node tests/chores.cjs mouse`, `touch`, `pad` |
| Being shown round, controls named when needed, advice after a death | `blood test game/sim`, `blood test game/app/advice_tests.blood`, `node tests/ropes.cjs mouse`, `touch`, `pad` |
| What changes on the island between trips: patrols, crates, the closed road, cut cane, and what there is to come across (`shift.blood`, `sights.blood`) | `blood test game/sim/shift_tests.blood`, `node tests/marks.cjs mouse`, `node tests/trial.cjs mouse` |
| Lost property, the trip that risks nothing | `blood test game/sim`, `node tests/loan.cjs mouse`, `touch`, `pad` |
| What a thing is for, Fill guns, cases for the stash | `blood test game/sim`, `node tests/about.cjs mouse`, `touch`, `pad` |
| The three health bars and the switch between them | `node tests/vitals.cjs mouse`, `touch`, `pad` |
| Settings: the groups, what each kind of row does, the ways in and out (`game/app/settings.blood`) | `node tests/settings.cjs mouse`, `touch`, `pad` |
| Easier to see, hear and control: colours, small print, soft flashes, sounds in words, press instead of hold, pace | `node tests/sight.cjs mouse`, `touch`, `pad` |
| Photo mode | `blood test game/app`, `node tests/photo.cjs mouse`, `touch`, `pad` |
| Dev mode: flying, pinning and sending (a new screen needs its name in `screen_name`, a new kind of prop its row in `prop_words`) | `blood test game/app/dev_tests.blood`, `node tests/dev.cjs mouse`, `touch`, `pad`, and `node tests/markup.cjs` the same for areas, arrows, distances, eyes and the heat map |
| Dev mode's builder: drafts, stamps, versions (`game/app/build.blood`; the list of changes and how it is laid over a map is `game/sim/draft.blood`; a new `PropKind` needs its place in `KINDS`, at the end, and in `group_of`) | `blood test game/sim/draft_tests.blood game/app/build_tests.blood`, `node tests/build.cjs mouse`, `touch`, `pad` |
| Painting in the builder: mixtures, paths, wear, the air, the speed meter and the check that blends (`game/app/paint.blood`; a new plant needs its place in `MIXTURES`), and an area described in words (`game/app/wish.blood`; a new thing needs its word in `NOUNS`) | `blood test game/app/paint_tests.blood game/app/wish_tests.blood`, `node tests/paint.cjs mouse`, `touch`, `pad` |
| Robots that try a draft out (`game/app/robots.blood`; the dodo they play is `game/pilot`) | `blood test game/pilot game/app/robots_tests.blood`, `node tests/tryout.cjs mouse`, `touch`, `pad` |
| The colour panel, its nodes and the grain | `blood test game/app`, `node tests/colour.cjs mouse`, `touch`, `pad` |
| How wide shots go, how the crosshair opens with distance and how far a shot flies for where it was aimed (`aim.blood`), the look of your own rounds, the reload ring, and the tuning area with its sliders (`#try-gun-tuning`, `tune.blood`) | `blood test game/sim/aim_tests.blood game/app/tune_tests.blood`, `node tests/tune.cjs mouse`, `node tests/shots.cjs` |
| The pause on a hit, the hollow last rounds and the glance at the gun, how heavy each gun is to turn, rounds that just miss | `blood test game/sim/trial_tests.blood game/app/rumble_tests.blood game/art/glance_tests.blood`, `node tests/shots.cjs`, `node tests/trial.cjs mouse` |
| Motion blur | `blood test game/art -k smear`, `node tests/graphics.cjs mouse` |
| Up the hatch: kits, cures, the small map, tweaks to the difficulty | `node tests/hatch.cjs mouse`, `touch`, `pad` |
| Twirl, burst out of a roll, kills in a row, rupees and pick-ups | `blood test game/sim`, `node tests/fidget.cjs mouse`, `touch`, `pad` |
| What the dodo does at a wall: bump, push, slide, lean, peek round the end | `blood test game/art game/sim/peep_tests.blood`, `node tests/walls.cjs` |
| Coming down off a roll, dust and splashes by the ground, steps in time with the feet, the picture running on ahead | `blood test game/art/footing_tests.blood`, `node tests/footing.cjs` |
| What a dodo does when it stands about, how fast each ground is | `blood test game/art/idle_tests.blood game/sim/trial_tests.blood` |
| Emotes, their wheel, and two dodos bumping into each other | `blood test game/app/emotes_tests.blood`, `node tests/emotes.cjs mouse`, `touch`, `pad`; between two players `node tests/nest.cjs` |
| The kick into a sprint, puffing under a load, panting when the wind is gone, the limp and breath of low health | `blood test game/art/effort_tests.blood`, `node tests/effort.cjs` |
| Dragging a friend who is down, and helping them up | `blood test game/sim/crew_tests.blood`, `node tests/drag.cjs mouse`, `touch`, `pad` |
| The piano that takes two to carry | `blood test game/sim/heavy_tests.blood`, `node tests/piano.cjs mouse`, `touch`, `pad` |
| The same piano at home in the Nest | `blood test game/app/encore_tests.blood`, `node tests/encore.cjs mouse`, `touch`, `pad` |
| Zooming in a browser | `node tests/zoom.cjs mouse`, `touch`, `pad` |
| Marks on the map and its three styles | `node tests/marks.cjs mouse`, `touch`, `pad` |
| The Cartographer in a browser | `node tests/cartographer.cjs mouse`, `touch`, `pad` |
| The wiki in a browser | `node tests/wiki.cjs mouse`, `touch`, `pad` |
| Fill the wiki's tables and the game's copy of it | `node scripts/wiki.mjs` (the build does this too; `--check` changes nothing) |
| The opening, the ship, both launches, the hen, the family and a long errand board | `node tests/ship.cjs mouse`, `touch`, `pad` (every other suite skips the opening, with `brief` in the address) |
| Weather in a browser | `node tests/weather.cjs mouse`, `touch` |
| Chosen keys and buttons in a browser | `node tests/keys.cjs mouse`, `pad` |
| Enemies running away | `node tests/flee.cjs` |
| Boat, cyclone, boss | `node tests/coast.cjs boat`, `cyclone`, `boss` |
| Crates, barrels and fences shot to pieces, and what is left of them | `blood test game/sim/frail_tests.blood`, `node tests/breakables.cjs mouse`, `touch`, `pad` |
| Powder barrels, boobytraps, the mill's engine | `blood test game/sim`, `node tests/traps.cjs mouse`, `touch`, `pad` (the flume is in `tests/highlands.cjs`) |
| Blood and other marks on floors and walls | `blood test game/app/blood_tests.blood`, `node tests/blood.cjs mouse`, `touch`, `pad` |
| Horde mode, its boiler and its engine | `blood test game/sim`, `node tests/horde.cjs mouse`, `touch`, `pad` |
| How enemies' bodies bend | `blood test game/art`, `node tests/foe.cjs`, `node tests/spots.cjs <older commit> --expect "enemy"` |
| How worn enemies look, with a sheet of the four levels | `blood test game/art`, `node tests/wear.cjs mouse <folder>`, `touch`, `pad` |
| Test room in a browser | `node tests/lab.cjs mouse`, `touch`, `pad` |
| What each of the staff drops, its ribbon and its card | `blood test game/sim/trial_tests.blood`, `node tests/trial.cjs mouse` (the `drops` try) |
| Opening straight into something to try out (`#try-rum-still`), without touching the player's own game; every new try needs its words in `ASKS` (`game/app/asks.blood`), pinned to the top left | `blood test game/sim/trial_tests.blood`, `node tests/trial.cjs mouse`, `touch` |
| The row of hurdles in the wood | `blood test game/sim/hurdles_tests.blood`, `node tests/hurdles.cjs mouse`, `touch`, `pad` |
| Vaulting over low things | `blood test game/sim/over_tests.blood`, `node tests/over.cjs mouse`, `touch`, `pad` |
| Command line in a browser | `node tests/line.cjs mouse`, `touch`, `pad` |
| Menu pointer | `node tests/pointer.cjs` |
| Saves in a browser | `node tests/saves.cjs` |
| Design promises on a phone | `node tests/design.cjs` |
| Faults already fixed | `node tests/faults.cjs` |
| The highlands in a browser | `node tests/highlands.cjs mouse`, `touch`, `pad` |
| Walking from one place to the next | `blood test game/sim/paths_tests.blood`, `node tests/paths.cjs mouse`, `touch`, `pad` |
| The Tracker in a browser | `node tests/tracker.cjs mouse`, `touch`, `pad` |
| Two players in one raid | `node tests/together.cjs` (and `highlands`; `crossing` walks both to another area), `node tests/lobby.cjs`, `node tests/smooth.cjs`, `node tests/nest.cjs` |
| Four players and the relay | `node tests/hall.mjs`; `node tests/wire.mjs`; `npm install` in `relay/`, then `node tests/party.cjs` and, for commands between friends, `node tests/friends.cjs` |
| The public copy, game and relay at one address | `HERE=1 sh site/build.sh`, `npm install` in `relay/`, then `node tests/site.cjs`, or `node tests/site.cjs https://its.address` |
| Nowhere can you see past the end of the land | `node tests/edge.cjs` (or only `coast`, `highlands`, and after it `wide` or `phone`) |
| Before and after pictures | `node tests/spots.cjs <published commit> --expect "what you meant to change"` (no server needed, about 3 minutes) |
| How mouse, keyboard and controller feel | `node tests/feel.cjs`, `node tests/stick.cjs` |
| Random input | `node tests/monkey.cjs touch 3 500` |
| Logic speed | `node tests/speed.cjs` |
| Quality ladder | `node tests/pace.cjs` |
| Measuring play | `node tests/gauge.cjs` |
| The pause menu in every place it opens, on three devices and at both interface sizes | `node tests/pause.cjs mouse`, `touch`, `pad` |
| The Ship's Log, what is new | `blood test game/app/log_tests.blood`, `node tests/log.cjs mouse`, `touch`, `pad` |
| Moving a save to another device | `blood test game/app`, `node tests/ferry.cjs mouse`, `touch`, `pad` |
| Whole trips, kept moments and what they add up to | `node tests/shelf.cjs mouse`, `touch`, `pad` |
| Robot playtesters | `blood test game/pilot game/bots`, then `node scripts/robots.mjs` (7,680 raids in about four minutes; the report is `dist/robots/index.html`) |
| Reports, play-back and the live readout | `node tests/tape.cjs mouse`, `touch`, `pad` |

## Robot playtesters
`game/pilot` holds robot dodos that play raids (`game/bots` sends them out by the thousand, dev mode a dozen at a time to try a draft) through the same `Intent` a person's buttons make. They see only what the screen would show, react late and aim unsteadily, sell and buy between raids, and write down where they die, get stuck or find little.
- Run them after changing loot, staff, weapons or the ground. `--before older/summary.json` lists what changed by more than luck.
- Any raid can be played again: the summary gives the command, such as `dist/dodobots play 5 1 3 8 0`, and `trip` says which line of its output.
- Their skill is a guess. Trust one place, start or difficulty against another, not the percentages.
- A trip may walk on to another place. It counts for the place it began in, and what the robot notes down stops there.
- `game/app` must never depend on them. A new item, weapon or way out may need a line in `brain.blood` or `keeper.blood` before they use it.

## The wiki
`wiki/` is the wiki, for GitHub and for the game: `scripts/wiki.mjs` turns it into `game/app/pages.blood`, so never edit that file.
- Tables come from the rules. A new item, enemy, ware, recipe, upgrade, errand or key appears in them by itself; the script says so when it needs a name or a word.
- Prose is by hand. `wiki/facts.json` ties a sentence to the line of code it depends on, and the script complains when that line changes.
- New things need a line of prose where they belong, other words for them in `wiki/words.txt` or an `also:` comment, and a question in `game/app/wiki_tests.blood`.
- A row ending in the comment `wiki: skip` is left out.

## The words
Everything the game says is in `game/words/lines.txt`: speech, notes, signs, the story, messages. `scripts/words.mjs` turns it into `game/words/lines.blood`, so never edit that file. Ivan reads and rewrites these lines in the Words tab of the hub, without the code, so the file has to be all there is.
- A new line goes there under a name, never in the code: `[who.when]`, who says it and when, then `k7: The words.` The game says `words.WHO_WHEN`. The script refuses words written into `say`, `say_all`, `no`, `remark` or a `Toast` (`// words: skip` lets one through; say why).
- A name never changes, whatever the words become, and the code of a line that is gone is never used again: Ivan's edits, tags and undo hang on it.
- A label says who, when and where in words Ivan can follow. A line that gives away a puzzle gets `clue:`, one that belongs to a story gets `(ship)` or `(certificate)`.
- Ivan may add, mute or take out any line that takes turns, and mute the others. Never count on how many there are: `words.turn` and `words.note` choose, and a muted line is an empty one, which `say` and the messages pass over.
- Tests never quote a line. In Blood compare with `words.NAME`, or `words.like(said, words.NAME("*"))` where it has gaps; in a browser suite use `line('who.when')` from `tests/driver.cjs`.
- Nothing said is ever saved or read by a rule.
- Surprises put in for the player to find get no plain label: say `clue:`, so that the tab hides them.
- A thing with a name and a text (items, errands, small jobs, medals, clothes) has two groups, `[item.rope]` and `[item-text.rope]`, which the hub shows as one. In a browser suite `word('item.rope')` is the name as it stands.
- Before a name changes, look for it in the other lines, in `wiki/` and in `game/app/wiki_tests.blood`: they do not follow by themselves.
- Menus, buttons and settings stay in the code. `scripts/words-menus.mjs` finds them for the hub by what draws them, and puts Ivan's wording back there; a new screen needs a row in its `PLACES`, and a new helper that draws words one in `DRAWN`. After a batch, look at each changed screen at iPhone size.

## The Ship's Log
The page in the game that says what is new, on the title screen and in the pause menu. Its entries are the text in `game/app/news.blood`, newest first.
- Every page update adds an entry on top, written in the pull request that joins it: a day, a name, and a line for each thing the player will notice. No version numbers, tests or documents.
- A feature's own pull request may say in its text what its line should be, but leaves the file alone, so that features do not clash there.
- Never mention a surprise that was put in for the player to find.
- Entries already on the page are never taken away or joined: the game counts them to know what has been read.

## Blood habits that save time
- No `use` imports: write `sim.PropKind` in full. Mutability goes before the name: `mut x: T`.
- A closure that captures cannot be stored. Write the expression out, or a `priv fn`.
- `Vec.remove` can fail; use `retain`. Take random numbers into a `let` before a call that also borrows the generator.
- `priv fn` is private to its file, not its namespace.
- A trap is reported by function and expression number; `web/bridge.js` prints both.

## House style
Plain words in names, comments and on screen. Dry humour in the game's own text; never in errors about saves. No exclamation marks unless something has seen you.
