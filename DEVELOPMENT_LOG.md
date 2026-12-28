# Development log

What changed, why, what else was considered, and who decided. For how the game works today, read the other documents; this one explains how it got there.

**How to read it.** [Where it stands](#where-it-stands) is the short version. [Changes](#changes) is the history, newest first. [Decisions](#decisions) holds the reasoning, numbered so that changes can point to it. [Open questions](#open-questions) lists what is still undecided or unproven.

**How it is kept.**
- Every entry comes from a commit, a pull request, a project document or a conversation in the project. Where no source gives a reason, the entry says *not recorded* and does not guess.
- Decision numbers are permanent. They are grouped by topic, so they do not run in order.
- A decision that is replaced stays here, marked with the number of the one that replaced it.
- "Ivan" is the project's owner. "Claude" is the AI doing the work, in several threads at once: [build](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaHsTqToCxE7zemeZoe5m5H5), [bugs](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaWomGLH6HhDqu31UVv87eto), [design](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaAg4i6mqb41ZXnNoEdPHNMX) and [changelog](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuza1got3MJb7gBJekcqjTghxQ). Those links, and the project chat and brief mentioned below, are private to the project.
- Times are UTC.

## Where it stands
*As of 2026-12-28, after PR 7.*

- **Phase 0, research and validation:** complete, apart from what is listed as untested in [TEST_PLAN.md](TEST_PLAN.md).
- **Phase 1, playable foundation:** every feature exists and passes scripted tests in Chromium. Not signed off (D11).
- **Phase 2, combat depth:** under way. The boss, boat exit and cyclone play through in a browser, and things to throw are in (D20). Weapon attachments are next (D15).

## Changes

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
Ivan asked for the bug and design threads and wants both to run until told to stop. Claude agreed the split between threads: each fixes on its own branch, and one publisher means no build overwrites another.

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
Nothing then needs a licence except two fonts, and nothing can be copied from another game, which the brief forbids. *Also considered:* not recorded. Known cost: characters are posed from rigid parts, with no skinning.

**D8. The simulation is seeded, runs at a fixed 60 steps a second, and takes one `Intent` per step.** 2026-12-28, Claude.
The same seed and inputs give the same raid. The brief wants room for multiplayer later without building networking now: a second player would be a second `Intent`. Sight, saves and the camera still assume one dodo.

**D9. Saves are one line of checksummed text, in two slots written in turn.** 2026-12-28, Claude.
This answers the brief's list: versioning, interrupted writes, validation, recovery, and moving a save from desktop to iPhone. *Known compromise:* the whole save is rewritten every 8 seconds in a raid, which is fine at about 30 KB. Detail: [SAVE_SYSTEM.md](SAVE_SYSTEM.md).

**D16. Edges are smoothed at every quality level, with no setting.** 2026-12-28 11:53, asked for by Ivan; the method was Claude's.
"On by default" was read as on without having to find a setting. *Ruled out:* relying on multisampling alone. It was already there but off at low quality, it averages light before the film curve so bright edges stay hard, and it does nothing for shadows or cut-out leaves.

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
Throwing needs a button that can be held while the right stick aims. D-pad left and right only picked a gun, which Y already does.

**D22. The trader will not buy the dodo's last gun while it has under 180 rupees.** 2026-12-28, Claude.
The free pistol of D7 could be sold back to him for ever. *Ruled out:* counting the gifts in the profile, because that changes the save format.

## Open questions
- **How does it run on an iPhone?** The main mobile target, and never tried. No graphics speed has been measured on real hardware either ([PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md)).
- **Is it too hard?** Scripted bots win about 2 raids in 12, which says little about people. Ivan has been asked and has not said yet.
- **What does it sound like?** Nobody has reported on it.
- **Can enemy throws be escaped by a person?** They pass rule tests, but nobody has recorded seeing one in a browser.
- **Can the dodo's gun be seen from play distance?** [ART_DIRECTION.md](ART_DIRECTION.md) still lists it as hard to see.
- **When does the second region come?** Planned for later. No date or design is recorded.
