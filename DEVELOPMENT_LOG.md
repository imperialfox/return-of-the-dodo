# Development log

What changed, why, what else was considered, and who decided. For how the game works today, read the other documents; this one explains how it got there.

**How to read it.** [Where it stands](#where-it-stands) is the short version. [Changes](#changes) is the history, newest first. [Decisions](#decisions) holds the reasoning, numbered so that changes can point to it. [Open questions](#open-questions) lists what is still undecided or unproven.

**How it is kept.**
- Every entry comes from a commit, a pull request, a project document or a conversation in the project. Where no source gives a reason, the entry says *not recorded* and does not guess.
- Decision numbers are permanent. They are grouped by topic, so they do not run in order.
- A decision that is replaced stays here, marked with the number of the one that replaced it.
- "Ivan" is the project's owner. "Claude" is the AI doing the work, in several threads at once: [build](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaHsTqToCxE7zemeZoe5m5H5), [bugs](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaWomGLH6HhDqu31UVv87eto), [design](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaAg4i6mqb41ZXnNoEdPHNMX), [changelog](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuza1got3MJb7gBJekcqjTghxQ), [test room](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaLz6FM6XfuvwKUKXLkqDwnv), [gun sounds](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaAkqETgJ5eCu4MknfcEtRg1), [music](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaGqjNiA7oGxDtCCysyNgRWh), [speed](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaTNCkWMm35sBFX5V8gKeRAW) and [co-op](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaGrboGuhAEoeASY2UJoofqr). Those links, and the project chat and brief mentioned below, are private to the project.
- Times are UTC.

## Where it stands
*As of 2026-12-28 13:12, after PR 32.*

- **Phase 0, research and validation:** complete, apart from what is listed as untested in [TEST_PLAN.md](TEST_PLAN.md).
- **Phase 1, playable foundation:** every feature exists and passes scripted tests in Chromium. Not signed off (D11).
- **Phase 2, combat depth:** everything planned in D15 is in, and since then enemies that run away, locked rooms, a second boss and weather. Nobody has declared the phase finished.
- **Also in:** a test room, controls the player can choose, a wiki, and recorded gunfire and music where a build has the files.
- **Being built, not merged:** co-op for up to four players (D37), with other features waiting for it, and faster drawing on a Mac.

## Changes

### 2026-12-28 · [PR 32](https://github.com/imperialfox/return-of-the-dodo/pull/32) · A wiki, on GitHub and in the game
Merged 13:12. Commit `48994b0`.
- **What.** Thirteen pages in [wiki/](wiki/README.md), and the same pages in the game with a search that takes everyday words. K, holding Menu, or a question mark on touch opens it.
- **Why.** Ivan asked for a wiki readable in both places, opened by its own button, with a search that is a little clever without being an AI. See D34 and D35.
- **Checked.** 95 rule tests, 11 app tests with 85 everyday questions among them, and a new browser suite on three devices. Not checked: a real phone's keyboard, a real controller.

### 2026-12-28 · [PR 33](https://github.com/imperialfox/return-of-the-dodo/pull/33) · Weather changes what the dodo hears too
Merged 13:07. Commit `6c80a38`. Ninth design round.
- **What.** Rain and wind now change how loud things are for the dodo and which rings appear. Violet light is kept for the cyclone alone.
- **Why.** The design says weather works on the staff and the dodo alike, and only the staff's hearing followed it. The cyclone now muffles sounds for the dodo by up to 45 % as well.

### 2026-12-28 · [PR 31](https://github.com/imperialfox/return-of-the-dodo/pull/31) · Weather
Merged 13:04. Commit `52e2730`.
- **What.** Every raid is clear, showery, misty or windy, told at the hatch. Rain hides sound, mist shortens sight, and wind carries sound east.
- **Why.** Every raid ran through the same calm and the same cyclone. Each kind is meant to change the plan and not only the picture. See D36.
- **Checked.** 95 rule tests and every browser suite. Not checked: how it sounds, mist on a real graphics chip, Safari.

### 2026-12-28 · [PR 30](https://github.com/imperialfox/return-of-the-dodo/pull/30) · The Chief Bailiff's warning and name
Merged 13:01. Commit `4dda8ff`. Eighth design round.
- **What.** A heavy hit no longer shortens his warning, "Move!" looks the same wherever it appears, and he has one name everywhere.
- **Why.** The design promises fair warning, and a well placed shot made him charge about 0.4 seconds sooner.

### 2026-12-28 · [PR 29](https://github.com/imperialfox/return-of-the-dodo/pull/29) · A steadier music test
Merged 13:00. Commit `49df9b7`.
- **What.** The test waits for each part of a recording to be ready. The game is unchanged.
- **Why.** It had failed once on a busy machine. The fixed wait is the likely cause; the failure itself was not reproduced.

### 2026-12-28 · [PR 28](https://github.com/imperialfox/return-of-the-dodo/pull/28) · A second boss, the Chief Bailiff
Merged 12:57. Commit `f01e450`.
- **What.** A very large boar who walks the yard outside the pay office on about two raids in three. He charges up to three times, stamps, whistles once for help, and leaves a key to the room beside him.
- **Why.** The Factor is beaten with distance and hard rounds. This one asks the player to use the ground. See D33.
- **Checked.** 88 rule tests and every browser suite. Not checked: whether he is fair for a person.

### 2026-12-28 · [PR 27](https://github.com/imperialfox/return-of-the-dodo/pull/27) · Faults with locked rooms
Merged 12:53. Commit `4205588`. Seventh bug round.
- **What.** Three faults. In a raid from before the locked rooms, a clerk or dropped loot could be walled up inside one; such a room now stands open. Prompts no longer flash up after they are used. The map marks a door in a raid only if its key was brought along.
- **Ruled out.** Moving what was walled up, because loot would then lie where nobody dropped it.

### 2026-12-28 · [PR 25](https://github.com/imperialfox/return-of-the-dodo/pull/25) · Recorded classical music, with a switch
Merged 12:49. Commit `274fd67`.
- **What.** El Choclo plays on the title and in the Nest. Tchaikovsky's Fifth, First Piano Concerto and *Swan Lake* follow the raid. Settings switches to the game's own music, and there is a page of credits.
- **Why.** Ivan asked for these works and the switch (D31). Which movement plays where, and how loud, was Claude's choice, by measurement and not by ear.
- **Checked.** 83 tests and every browser suite. Not checked: by ear, Safari, speed.

### 2026-12-28 · [PR 26](https://github.com/imperialfox/return-of-the-dodo/pull/26) · Shelves back in place, door names readable
Merged 12:49. Commit `c426e2f`. Seventh design round.
- **What.** Shelf boards that hung in the air behind their furniture are back on it, in every building that has shelves. Door names on the map have a dark plate and no longer run into other names.
- **Why.** Each board had been placed from the last thing on the shelf below. No test covers furniture; it was judged from pictures.

### 2026-12-28 · [PR 24](https://github.com/imperialfox/return-of-the-dodo/pull/24) · Locked rooms and their keys
Merged 12:45. Commit `79ac445`.
- **What.** A vanilla shed, a pay office and the Museum of the Late Dodo, each with one door, its own key and better loot than anything lying about. Saves become version 3.
- **Why.** See D32.
- **Checked.** Rule tests, a new browser suite, and real saves from versions 1 and 2. Not checked: how often keys should drop.

### 2026-12-28 · [PR 23](https://github.com/imperialfox/return-of-the-dodo/pull/23) · A crash at the hatch, and four more faults
Merged 12:41. Commit `2dba725`. Fifth and sixth bug rounds.
- **What.** The game could stop dead on leaving through the hatch on screens faster than 60 Hz. Also fixed: the same crash in the test room, a button that closed a menu and fired as well, dead buttons after changing device, and damaged settings that stopped the game.
- **Why it hid.** At 60 pictures a second nearly every picture has a step of the rules before it. The browser tests can now draw at 120.
- **Ruled out.** Checking only while drawing, because other code uses the same number.

### 2026-12-28 · [PR 22](https://github.com/imperialfox/return-of-the-dodo/pull/22) · The last page fits its panel
Merged 12:39. Commit `99a0209`. Sixth design round, asked for by Ivan.
- **What.** A long cause of death no longer runs off the last page, old messages no longer cover the pockets, and the design document lists everything the difficulty levels change.

### 2026-12-28 · [PR 21](https://github.com/imperialfox/return-of-the-dodo/pull/21) · Changelog update
Merged 12:37. Commit `9bbafe7`. Logged PRs 8 to 20 and decisions D24 to D31.

### 2026-12-28 · [PR 19](https://github.com/imperialfox/return-of-the-dodo/pull/19) · Recorded gunfire, with a switch
Merged 12:36. Commit `2e33aa4`.
- **What.** Each of the five guns can play a recording. Settings switches between recorded gunfire and the game's own. All other sounds are unchanged.
- **Why.** Ivan supplied the recordings and asked for both the default and the switch. See D30.
- **Checked.** 77 rule tests and every browser suite, with recordings in the build. Not checked: the mix by ear, Safari, logic speed.

### 2026-12-28 · [PR 20](https://github.com/imperialfox/return-of-the-dodo/pull/20) · Test room wording
Merged 12:32. Commit `f88aa79`. Fifth design round.
- **What.** The spawn hint uses a key cap, "Boar" is "Bailiff" as in the rest of the game, medicine says "Use", and the weight line says nothing slows you down.
- **Why.** Each follows a rule in the design documents, named in the pull request. The round also looked for text that still names a movable key directly and found none.

### 2026-12-28 · [PR 18](https://github.com/imperialfox/return-of-the-dodo/pull/18) · The test room
Merged 12:29. Commits `728f679`, `8ae0d60`. This carries [PR 12](https://github.com/imperialfox/return-of-the-dodo/pull/12), which clashed with PR 17 and could no longer merge by itself.
- **What.** A walled room reached from the title or the pause menu, with enemies, god mode, and a menu that spawns any item or enemy.
- **Why.** Ivan asked for it, to try things without risk, and chose to merge it. See D28.
- **Found on the way.** Floor slabs exactly level with the ground flickered. Settling the clash first lost the line that stops the world while keys are being chosen, and no test noticed, so there is now one that does.
- **Checked.** 73 rule tests and every browser suite on the merged build. Not on a real phone or controller.

### 2026-12-28 · [PR 17](https://github.com/imperialfox/return-of-the-dodo/pull/17) · Choose your own keys and buttons
Merged 12:27. Commit `c58a4f8`.
- **What.** All 18 keyboard actions and 15 controller actions can be moved, and prompts show the chosen names.
- **Why.** The coverage matrix had listed it as not started; why it came next is *not recorded*. How it behaves is D29.
- **Checked.** Rule tests and every browser suite. Not checked: a real controller, or keyboards not laid out like a US one.

### 2026-12-28 · [PR 16](https://github.com/imperialfox/return-of-the-dodo/pull/16) · Frightened enemies run the right way
Merged 12:27. Commit `966fb5f`. Bug hunt, round 4.
- **What.** An enemy that lost its nerve at long range ran towards the dodo, because its run was measured from the dodo. It is now measured from the runner.
- **Ruled out.** Adding the dodo's distance to the run: the sideways choices would land far away and mostly be blocked.

### 2026-12-28 · [PR 15](https://github.com/imperialfox/return-of-the-dodo/pull/15) · The map arrow points the right way
Merged 12:24. Commit `3826d40`. Bug hunt, round 3.
- **What.** The map arrow pointed backwards and the stash's scroll arrows were swapped. One shape was drawn upside down, so it was fixed there. *Ruled out:* correcting each use, because the next arrow would be wrong again.
- **Also.** 300 random moves on each of 60 dodos showed no gun part or round made or lost.

### 2026-12-28 · [PR 14](https://github.com/imperialfox/return-of-the-dodo/pull/14) · Enemies that run away and fetch help
Merged 12:21. Commits `f6f1b10`, `0c0bccc`.
- **What.** A badly wounded clerk, auditor or macaque with no colleague fighting beside it may run for help. See D27.
- **Checked.** 62 rule tests and every browser suite. Not checked: the squeal by ear, or whether it happens often enough for a person.

### 2026-12-28 · [PR 13](https://github.com/imperialfox/return-of-the-dodo/pull/13) · Gun parts named
Merged 12:21. Commit `97379e7`. Third design round.
- **What.** Choosing a gun names the parts on it, a controller is told which part X takes off, and the monocle mentions its longer range.
- **Why.** The part boxes show only pictures, and the brief asks for clarity on all three inputs.

### 2026-12-28 · [PR 10](https://github.com/imperialfox/return-of-the-dodo/pull/10) · Four faults with things to throw
Merged 12:19. Commit `52faf3f`. Bug hunt, round 2.
- **What.** Opening a panel while winding up threw the tin; very short taps did nothing; pots could rest inside solid things, where they reached nobody; warning rings covered the health bar. The pull request gives each cause and what was ruled out.
- **Checked.** 57 rule tests and every browser suite. A new test shows a clerk throwing a tin in the page, which had not been seen before.

### 2026-12-28 · [PR 11](https://github.com/imperialfox/return-of-the-dodo/pull/11) · Gun parts
Merged 12:17. Commits `1f9c450`, `c542d00`.
- **What.** Two choices each for muzzle, sight and magazine, on any gun. Saves become version 2 and older ones are converted. A quick tap on touch no longer presses the button that appears under a panel it opened.
- **Why.** Every gun of one kind was the same, so a second one was worth only its price. See D25 and D26.
- **Checked.** 56 rule tests, two real version 1 saves loading whole, and every browser suite. Not checked: balance with people, the quiet shot by ear.

### 2026-12-28 · [PR 9](https://github.com/imperialfox/return-of-the-dodo/pull/9) · Clouds and fire drawn where they act
Merged 12:14. Commit `0bfb1f1`. Second design round.
- **What.** The chilli cloud, burning rum and fuse glow were drawn at the middle of the map, so people were hurt by something nobody could see. This had reached the playable page with PR 7. Chilli became a dull red, because orange looked like fire. On touch, the throw button no longer overlaps search.
- **Checked.** 48 simulation tests and scripted trips. The throwing test now fails if an effect is drawn away from where it acts.

### 2026-12-28 · [PR 8](https://github.com/imperialfox/return-of-the-dodo/pull/8) · Changelog update
Merged 12:10. Commit `72f93ba`. Logged PRs 4 to 7. Documents only.

### 2026-12-28 · [PR 7](https://github.com/imperialfox/return-of-the-dodo/pull/7) · Things to throw
Merged 12:08. Commits `c5f5a2b`, `dd9ab8f`.
- **What.** A powder tin, a chilli jar and burning rum, to find, buy or make, on all three devices. Clerks and the Factor throw tins back. The phone workbench has three columns, because the new recipes made its rows too small for a thumb. On a controller, mending moved from RB to D-pad left (D21).
- **Why.** Enemies behind cover had no answer but guns or a peck. See D20.
- **Checked.** 48 rule tests, and every browser suite after merging PRs 5 and 6. Not checked: an enemy throw seen in a browser, the new sounds by ear, an iPhone, a real controller.
- **Also.** Browser tests moved from island seed 7 to 5. The new loot changes what a seed makes, and on 7 a boar now stood where the tests leave the dodo.

### 2026-12-28 · [PR 6](https://github.com/imperialfox/return-of-the-dodo/pull/6) · First bug hunt, 16 faults
Merged 12:04. Commits `a7312ee`, `92ba393`, `0e53f4b`, `32d6a31`.
- **What.** Among them: a raid that ran on behind the title screen, quick clicks that did nothing, pecks and bites through walls, goods destroyed by swapping bags or splitting stacks, and saving that could stop for good. The pull request gives the cause of each and why it was fixed that way; [BUG_TRACKER.md](BUG_TRACKER.md) keeps the list.
- **Why.** Ivan asked for continuous bug fixing (D14). Each fault was reproduced by a failing test before it was fixed.
- **A rule changed.** The trader refuses the dodo's last gun while it is poor (D22).
- **Checked.** 38 rule tests, all browser suites, and a new test that sends random input. Browser tests now use a fixed island, because two of them had each failed once on a random one. Not checked: Safari or an iPhone. The lost storage connection was simulated.

### 2026-12-28 · [PR 5](https://github.com/imperialfox/return-of-the-dodo/pull/5) · First design consistency round
Merged 12:01. Commit `908db2b`.
- **What.** Health shows while searching, in the pockets and on the map (D19). Refusals such as full pockets can be seen while searching. Messages wait while the help page is open. Small controls answer to a thumb-sized area on touch. One name for each thing, and Belle Misère has its accent.
- **Why.** Ivan asked for the game to be checked against its design (D14). The pull request names the part of the brief, dossier or design documents behind each change.
- **Left different on purpose.** The display face has only French and Creole accents, because its glyph sheet has no room for more. With eight or nine errands listed, rows on a phone are still shorter than a thumb.
- **Checked.** 28 simulation tests, full trips on three devices, and a new test of every phone panel. Not on a real iPhone.

### 2026-12-28 · [PR 4](https://github.com/imperialfox/return-of-the-dodo/pull/4) · This log
Merged 12:00. Commit `5a9ee23`. Turned a short progress note into this history (D18). Documents only.

### 2026-12-28 · [PR 3](https://github.com/imperialfox/return-of-the-dodo/pull/3) · Smooth edges, always on
Merged 11:56. Commit `691584c`.
- **What.** A last pass blends stair-stepped edges in the finished picture at every quality level. Screens with room in the drawing budget get up to 1.5 drawn pixels per shown one. Film grain moved to after the smoothing.
- **Why.** Ivan played the game and asked for anti-aliasing from the start. See D16.
- **Checked.** Before and after pictures; mouse, touch and pointer tests. Not measured: frame rate on a real graphics card, or in Safari.

### 2026-12-28 · [PR 2](https://github.com/imperialfox/return-of-the-dodo/pull/2) · A pointer in menus
Merged 11:54. Commit `cb7bcab`.
- **What.** An arrow in menus and the Nest, a hand over anything that can be pressed, a closed hand while dragging, nothing in a raid. Place names no longer cover the pirogue's countdown. New browser tests for the pointer, the boat, the cyclone and the Factor.
- **Why.** Ivan could not see the cursor while choosing things in menus. The page hid it everywhere, but only a raid draws a reticle in its place. The new raid tests are there because those three had only ever run in simulation.
- **Checked.** Pointer, boat, cyclone, boss and the full mouse raid. The pull request says touch and controller raids were not rerun. The build thread said it would run them before merging; their result is not recorded.

### 2026-12-28 · [PR 1](https://github.com/imperialfox/return-of-the-dodo/pull/1) · First playable version
Merged 11:49 at Ivan's request. The first commit was at 10:56, in a repository that had been empty.

| Time | Commit | What it added |
|---|---|---|
| 10:56 | `17974be` | The rules in Blood: island, combat, enemies, loot, extraction, saves, with 28 passing tests. Doorways too narrow to walk through were found by those tests and fixed first |
| 11:16 | `20a9cd6` | Models, animation, scene building and the WebGL2 renderer |
| 11:30 | `9f9893a` | Interface, three input devices, sound, browser saves, the playable page |
| 11:33 | `3551fd4` | Support for a hosted page, and the first browser test. Ivan was given the page to play at this point (D12) |
| 11:35 | `19844b2` | Full scripted trips by mouse, touch and controller. They exposed two faults: opening the bag by touch shut it again, and closing a panel by controller also dodged. In both, one press was read twice |
| 11:37 | `aa0d987` | Save tests and a speed measurement |
| 11:38 | `4370c64` | The project documents and the coverage matrix |
| 11:40 | `e660910` | What three of the dossier's screenshots showed |
| 11:42 | `08b548e` | Brighter gunfire, numbers on hits, calmer ground, a violet cyclone, changing rounds by touch (D17) |

- **Contents.** One hideout, one region, five enemy types, five guns, trade, crafting, upgrades, nine errands, three ways out.
- **Checked.** Simulation tests, scripted trips on three devices, saves. After the last full run the exit markers moved slightly and only the mouse trip was repeated.
- **Not checked at the time.** Safari, an iPhone, a real controller, graphics speed on real hardware, sound by ear, difficulty with people, and the boss, boat and cyclone in a browser.

## Decisions

### How the work is run

**D10. `main` began with only the research dossier.** 2026-12-28 11:47, Ivan.
The repository started empty, so a pull request had nothing to compare against. *Also offered:* making the game `main` directly, with no review; leaving everything on a working branch. Claude recommended the option Ivan chose.

**D11. Phase 1 is not signed off until a person has played it and it has run on an iPhone.** 2026-12-28, Claude.
The brief says a feature is not complete because its code exists, and names iPhone Safari as the main mobile target. Ivan has since played it in a browser. No iPhone run is recorded.

**D12. The game is played from one private page, updated in place.** 2026-12-28 11:31, asked for by Ivan; the method was Claude's.
Ivan wanted to test while work went on, so an early build went out before the first cycle was finished. Saves made there must keep loading, which constrains every later change to the format (D9).

**D13. Threads may merge their own pull requests once tests pass, until Ivan says stop.** 2026-12-28 11:53, Ivan.
Ivan had asked not to be waited for. *Also offered:* approving PR 2 only, which was Claude's recommendation because the fix was small and easy to roll back; or Ivan merging each one. The choice names the build and bug threads.

**D14. Separate threads for features, bugs and design consistency. Only the build thread publishes the page.** 2026-12-28 11:52 to 11:54.
Ivan asked for the bug and design threads and wants both to run until told to stop. Claude agreed the split between threads: each fixes on its own branch, and one publisher means no build overwrites another. *Since then:* the bug, design and changelog threads also go round again whenever Ivan asks (12:36). Single features Ivan asks for get their own thread.

**D15. Phase 2 starts by playing what had never been played, then throwables, then attachments.** 2026-12-28 11:50, Claude.
The boss, boat exit and cyclone had not run in a browser, and the coverage matrix listed throwables and attachments as not started. Why throwables come before attachments is *not recorded*. Ivan's feedback from playing goes ahead of all of it.

**D18. This log is the only history, and one thread writes it.** 2026-12-28 11:57, asked for by Ivan; the form was Claude's.
Ivan wanted the whole process traceable, including the thinking behind it. The brief already called for this file, so it was extended. *Ruled out:* a separate changelog or decision file, which would compete with it. One writer avoids conflicts between threads that all commit at once.

**D23. Changelog updates merge themselves.** 2026-12-28 12:08, Ivan.
D13 named only the build and bug threads. PR 4 was merged once on Claude's own call, because it changed only documents and was easy to undo, and Ivan was then asked about later ones. *Also offered:* asking each time; Ivan merging them.

### How it is built

**D1. All game logic is in Blood; JavaScript only reaches the browser.** 2026-12-28. The language is Ivan's requirement; the exact boundary was Claude's.
Blood compiles to WebAssembly with no imports and has no WebGL binding, so the module computes everything and a thin host draws and plays it. *Ruled out:* building on Blood's own `pkg/ui/web`, which hosts 2D interfaces and is not a 3D engine. Why WebGL2 was chosen over WebGPU is *not recorded*. Detail: [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md).

**D2. Blood is pinned at 0.0.25.** 2026-12-28, Claude.
The brief asks for a pinned or documented version because the language is young and may break. The reference commit is in [AGENTS.md](AGENTS.md).

**D3. Models, textures and sounds are generated by code.** 2026-12-28, Claude.
Nothing then needs a licence except two fonts, and nothing can be copied from another game, which the brief forbids. *Also considered:* not recorded. Known cost: characters are posed from rigid parts, with no skinning. *Changed in part by D30:* gunfire may now come from recordings.

**D8. The simulation is seeded, runs at a fixed 60 steps a second, and takes one `Intent` per step.** 2026-12-28, Claude.
The same seed and inputs give the same raid. The brief wants room for multiplayer later without building networking now: a second player would be a second `Intent`. Sight, saves and the camera still assume one dodo.

**D9. Saves are one line of checksummed text, in two slots written in turn.** 2026-12-28, Claude.
This answers the brief's list: versioning, interrupted writes, validation, recovery, and moving a save from desktop to iPhone. *Known compromise:* the whole save is rewritten every 8 seconds in a raid, which is fine at about 30 KB. Detail: [SAVE_SYSTEM.md](SAVE_SYSTEM.md).

**D16. Edges are smoothed at every quality level, with no setting.** 2026-12-28 11:53, asked for by Ivan; the method was Claude's.
"On by default" was read as on without having to find a setting. *Ruled out:* relying on multisampling alone. It was already there but off at low quality, it averages light before the film curve so bright edges stay hard, and it does nothing for shadows or cut-out leaves.

**D24. The game keeps its own renderer.** 2026-12-28 12:00, Claude, answering a question from Ivan.
It works, it is small, and the whole download was about 1.1 MB. *Considered:* Three.js, which could have drawn the picture while Blood kept the logic; Babylon.js and PlayCanvas, had Blood not been required; Unity and Godot, whose downloads are usually much heavier. To be looked at again if it runs badly on an iPhone, or if many detailed animated models are brought in.

**D26. A gun's parts are one new number on the item, and saves are now version 2.** 2026-12-28, Claude.
Items stay simple values, so guns with parts move, sell, drop and save through rules that already existed. *Ruled out:* a list of parts on each gun. Version 1 saves are converted when loaded, as D12 requires.

**D28. The test room is a separate game that never touches the real save.** 2026-12-28 12:10. The room, god mode and spawn menu were Ivan's request; the separation was Claude's.
The real game is set aside while the room is open and put back as it was. *Ruled out:* god mode inside ordinary raids, because spawned goods would reach real progress; and a god mode that ignores hits, because nobody could tell whether enemies were hitting. It holds 16 living enemies at most, to keep phones smooth.

**D29. A chosen key is translated as it is read, and clashes trade places.** 2026-12-28, Claude.
Gameplay code never learns that keys moved, so new features work without knowing. *Ruled out:* refusing a key already in use, which is annoying, and clearing the other action, which could leave a player unable to reload. Esc, Enter, the arrows and Menu cannot be moved, so nobody is locked out. Ctrl cannot be chosen, because running on Ctrl and reloading on R would reload the page.

**D30. Recorded gunfire is the default, and the recordings stay out of the repository.** 2026-12-28 12:25. The default and the switch were Ivan's request; keeping the files out was Claude's call.
Ivan bought the recordings. Such licences often do not allow passing files on, and this repository is public, so a build picks the files up from a folder git ignores. If any of the five is missing, the game makes all its own gunfire and hides the switch. *Ruled out:* mixing the two, because the guns would not sound like one set. Which recording suits which gun, and how loud, was Claude's choice by name, type and measurement, not by ear.

**D31. Classical music, with El Choclo as the main theme.** 2026-12-28 12:33, Ivan. Built in PR 25.
Ivan asked for it with a switch like the guns have, for Tchaikovsky's Fifth Symphony, First Piano Concerto and *Swan Lake* as favourites, and for the game's own sound to go on being developed. The recordings are CC BY-NC 4.0: free to use and pass on with credit, not for money. If the game is ever sold they need a commercial licence or have to go. They stay out of the repository because they are 23 MB, and are unpacked in 20-second parts because a whole movement would take about 330 MB of a phone's memory. *Ruled out:* the browser's own audio player, because Safari needs a server that sends files in ranges and wants a tap for each one.

**D34. One wiki in one folder, shown in two places.** 2026-12-28 12:45, asked for by Ivan; the form was Claude's.
The pages in `wiki/` are what GitHub shows, and a script turns them into what the game shows. Tables are filled in from the rules, and sentences that quote a number are tied to the line of code behind them, so a change to the rules is noticed. *Ruled out:* GitHub's separate Wiki tab, which is a repository of its own and could not be checked against the rules or built into the game. Ivan also asked for it to go on improving without reminders, so it is part of the changelog's regular rounds.

**D35. The wiki's search is word matching, not an AI, and a controller opens it by holding Menu.** 2026-12-28 12:46. No AI was Ivan's condition; the rest was Claude's.
Word endings are cut, other words for things come from a list, near misses in spelling are forgiven, and rare words count for more. It runs inside the game with no network. Holding Menu was chosen because all fifteen changeable buttons already have a job. That one cannot be moved.

### What the game is

**D4. Extinct species against the Company.** 2026-12-28, Claude.
The brief asks for an original island inspired by Mauritius, with its own factions and a dark comic tone. The residents are lost Mascarene species, the enemies are the animals that came on the ships, and the joke is bureaucracy. Other settings considered: *not recorded*. Detail: [WORLD_BIBLE.md](WORLD_BIBLE.md).

**D5. Carrying too much slows the dodo but never stops it.** 2026-12-28, Claude.
A deliberate departure: the dossier reports that Duckov stops the player entirely above maximum weight. Overload here is allowed, noisy and miserable. Why it was softened is *not recorded*.

**D6. Three ways out, each with a different price.** 2026-12-28, Claude.
The pirogue costs noise and a wait, the culvert costs load, the cart costs money. This serves the finding that leaving should be a decision the player owns. The culvert takes no money, so a broke dodo can still get home if it travels light.

**D7. Death takes everything but the gizzard, and leaves remains for one trip.** 2026-12-28, Claude.
Loss has to matter, as the brief asks, without a death spiral. The safe slot starts at one and grows to three, and a dodo with nothing is given a pistol once.

**D17. A look and feel pass after comparing with three reference screenshots.** 2026-12-28 11:40, Claude.
Most of the dossier's pictures could not be opened. The three that could showed gunfire readable at a glance, calmer ground, numbers on hits and a storm that changes the whole palette. The art direction changed with it: the cyclone was going to drain colour and now turns the island violet. The pictures were used for comparison only.

**D19. Health is never hidden while a raid is running.** 2026-12-28, Claude.
Pockets, searching and the map do not stop time, but they covered the health bar. The dossier asks for stakes to be legible, so any panel that leaves time running now carries health in its heading. It is a standing rule in [ART_DIRECTION.md](ART_DIRECTION.md).

**D20. Three things to throw, each with one job, and the Company throws too.** 2026-12-28, Claude.
Powder clears a group, chilli breaks sight, burning rum closes a doorway. The thrower can be hurt by their own powder. *Ruled out:* making it safe, because it would then be the answer to everything. Enemies aim at where they last saw the dodo and never at where it is, which keeps the rule that they only know what they saw or heard. Their fuse is longer, with a red ring and a shout, so it can be escaped, and clerks do not throw on Gentle.

**D21. On a controller, throwing takes RB and mending moves to D-pad left.** 2026-12-28, Claude.
Throwing needs a button that can be held while the right stick aims. D-pad left and right only picked a gun, which Y already does. Since PR 17 a player can move both.

**D22. The trader will not buy the dodo's last gun while it has under 180 rupees.** 2026-12-28, Claude.
The free pistol of D7 could be sold back to him for ever. *Ruled out:* counting the gifts in the profile, because that changes the save format.

**D25. Any part fits any gun, and most parts cost something.** 2026-12-28, Claude.
*Ruled out:* rules about which part fits which gun, because with five guns most finds would be useless. A price on most parts means no single best set. The curtain ring and greased spring have none yet, and may need one once people have played with them.

**D27. A wounded enemy fighting alone may run and fetch help.** 2026-12-28, Claude.
Every fight ended with one side dead. A runner makes the player choose between chasing it towards more enemies and letting it go. The question is asked once, as the wound is taken, so nobody dithers and nothing new is saved. Bailiffs and the Factor never run. *Ruled out:* dropping its gun, because wounding would then pay better than winning.

**D32. A key works once, and locked rooms are new buildings.** 2026-12-28, Claude.
A key kept for good would become a routine stop; one that is spent asks each time whether to go now or come back better armed. *Ruled out:* locking rooms that already existed, because each had a second way in and moving walls would change fights that had been tested. The rooms have no windows, and a room that holds the dodo or its remains stands open.

**D33. The second boss is beaten with the ground, not with better rounds.** 2026-12-28, Claude.
He is soft only while dazed, and only running into something solid dazes him. He stands by the pay office because nobody of note was near the new rooms. His 380 health was chosen by hand, because the bots suggested nothing.

**D36. The weather follows the number of raids, not the island.** 2026-12-28, Claude.
The hatch draws a new island each time it is opened, so weather tied to the island could be redrawn by closing and opening it. This way the forecast is always true and saves need no new field. The first raid is clear, and the first five show every kind.

**D37. Co-op for up to four players, built now.** 2026-12-28 13:02, Ivan.
Ivan asked what playing with friends would take, then chose the full build. *Also offered:* only a connection test first, which was Claude's recommendation because it settles the two biggest unknowns before a large change; or keeping the plan for later. The connection test still comes first, and other features wait while the rules learn about more than one dodo. The [plan](https://claude.ai/artifact/BRqLDu4N9dUGchb5E8Ufo6) is private to the project.

## Open questions
- **How does it run on an iPhone?** The main mobile target, and never tried. No graphics speed has been measured on real hardware either ([PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md)).
- **Is it too hard?** Scripted bots win about 2 raids in 12, which says little about people. Ivan has been asked and has not said yet.
- **What does it sound like?** Nobody has reported on it, including how the recorded guns and music sit with the rest.
- **Which branch does GitHub show first?** Still an old working branch, not `main`. Only Ivan can change it, and has been asked.
- **Are enemy throws, gun parts and the Chief Bailiff fair?** All pass tests. No person has reported on any of them.
- **How often should keys drop?** Needs people playing.
- **What do people ask the wiki?** Its search was taught with questions Claude thought of. Real ones will differ.
- **Can the dodo's gun be seen from play distance?** [ART_DIRECTION.md](ART_DIRECTION.md) still lists it as hard to see.
- **When does the second region come?** Planned for later. No date or design is recorded.
