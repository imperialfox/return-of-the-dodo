# Development log

What changed, why, what else was considered, and who decided. For how the game works today, read the other documents; this one explains how it got there.

**How to read it.** [Where it stands](#where-it-stands) is the short version. [Changes](#changes) is the history, newest first. [Decisions](#decisions) holds the reasoning, numbered so that changes can point to it. [Open questions](#open-questions) lists what is still undecided or unproven.

**How it is kept.**
- Every entry comes from a commit, a pull request, a project document or a conversation in the project. Where no source gives a reason, the entry says *not recorded* and does not guess.
- Decision numbers are permanent. They are grouped by topic, so they do not run in order.
- A decision that is replaced stays here, marked with the number of the one that replaced it.
- "Ivan" is the project's owner. "Claude" is the AI doing the work, in several threads at once: [build](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaHsTqToCxE7zemeZoe5m5H5), [bugs](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaWomGLH6HhDqu31UVv87eto), [design](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaAg4i6mqb41ZXnNoEdPHNMX), [changelog](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuza1got3MJb7gBJekcqjTghxQ), [test room](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaLz6FM6XfuvwKUKXLkqDwnv), [gun sounds](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaAkqETgJ5eCu4MknfcEtRg1), [music](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaGqjNiA7oGxDtCCysyNgRWh), [speed](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaTNCkWMm35sBFX5V8gKeRAW), [co-op](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaGrboGuhAEoeASY2UJoofqr), [play-testing tools](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaC6zna5PbzbPX9kDCLF2HDi), [robot playtesters](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaPy2LTzgp8d2KgdPobAscLX), [controls](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaMwbCvdZ8GMgqX8zFhG4s35), [the dodo's look](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaPJSpDgtYKXAPC3yxGi2HMq) and [story](https://claude.ai/code/project/chan_018qMHV2dvJKJCuHytifLuza?thread=cmsg_018qMHV2dvJKJCuHytifLuzaEdZd37HtHndJ8z1DN4k7CY), and since the evening one for each new feature. Those links, and the project chat and brief mentioned below, are private to the project.
- Times are UTC.

## Where it stands
*As of 2026-12-31 02:16, after PR 408.*

- **Phase 0, research and validation:** complete, apart from what is listed as untested in [TEST_PLAN.md](TEST_PLAN.md).
- **Phase 1, playable foundation:** every feature exists and passes scripted tests in Chromium. Not signed off (D11).
- **Phase 2, combat depth:** everything planned in D15 is in, and since then enemies that run away, locked rooms, a second boss, weather, a hunter that follows trails (D49), a third boss (D55), a revolver and melee weapons (D60). The camera is turned at an angle (D65). Nobody has declared the phase finished.
- **Also in:** a second place to raid (D45), a hotbar (D59), food and drink (D58), proofs of life (D62), insurance and trips without risk (D63), horde mode (D66), small jobs that never run out (D67), a card for any item (D68), a test room, controls the player can choose, a wiki, and recorded gunfire and music where a build has the files.
- **The new story:** two launches are in (D50). Ivan was happy with the first and has not reported on the second. The third waits for that.
- **Since the evening:** clothes, powder barrels, boobytraps and engines (D69), new rain, a Nest that grows (D70), livelier shooting (D71), blood (D72), things to fidget with (D74), enemies with a backbone (D75), and reloads done by hand (D76). Horde mode has had two more rounds (D66).
- **Since the morning of 29 December:** all nine enemies in a new style (D77), with wear, rain and hats that come off (D83); better light, ground, plants, water and wildlife (D79); a command line and a much larger test room (D81); six graphics levels (D82); more zoom and two sliders for the dark (D84); enemies that can be heard, and a new rumble (D85); and tweaks on top of the difficulty (D86).
- **Since 10:00 on 29 December:** a guided first trip (D89), saves that move between devices (D88), music that follows danger, and a level for the Steam Deck (D87); a map in three styles (D90); enemies that search and come from the side (D93); guns and a dodo remodelled (D94, D95); a new corner for health and rounds (D96); a Ship's Log (D97); photo mode, medals and more ways to make the game easier to play (D98). Horde mode was rebalanced after Ivan played it to the thirteenth shift (D66).
- **Since 13:00 on 29 December:** sneaking with hiding places and disguises (D99), a colour panel (D100), walls that are felt and corners to peek round (D101), a menu for the dodo's looks (D95), light motion blur (D103), commands and games between friends (D109), and a mill that has to be brought back to life (D102). From a review of the whole game came quieter first trips, low cover to rely on, mixed posts, and a longer way home (D104 to D107).
- **Since 16:00 on 29 December:** the Wrecked Ship (D91), trips that build up and an island that changes between them (D111), signposts and a map that fills in as ways out are seen (D105), and rupees that can be lost (D110). Bosses are much tougher (D112). Moving has more feel, with a vault over low cover (D114, D115), dodos have emotes (D116), there is more to find and more that wood does under fire (D113, D119), each enemy leaves its own thing behind (D118), and the inventory is quicker (D117).
- **Since 19:00 on 29 December:** the Mangrove Swamp, so all four places exist (D91). Clerks are dressed for each place (D113), bosses swing at whoever stands too close (D112), and creeping hides a dodo by day (D99). Shooting, reloading and being hit have weight (D120, D114), houses are lived in and the cane is thick (D121), and there is writing to find (D122). Crowds give way and wrap round (D123), and up to four friends can work a night in the mill (D124), or carry a grand piano home (D125).
- **Since 22:30 on 29 December:** answers to Ivan's testing, above all bosses with twice the health (D112), a gentler shotgun on the ship (D113), and more to sneaking (D99). Places are joined by paths (D131), the swamp has a puzzle (D91) and the Nest a piano (D125). `/dev` lets Ivan fly, pin, build and paint (D128). Every word of the game sits in one file (D129). Friends have a public copy of their own (D130).
- **Horde mode since 30 December:** the crowd is tighter and trails a running dodo, and the mill is a ring of seven rooms round a hall (D133). Big crowds are lighter to draw, and late shifts are bigger (D134). At 23:53 Ivan told of getting past shift 20, which they had called practically impossible four hours before.
- **Paused:** since 19:54 on 30 December, at Ivan's word, for the second time in two days (D127). The bigger mill still went on the playable page at 00:57 on 31 December, because Ivan asked for it. This log had one update for the day, also asked for, and rests again.
- **Ideas, not in the game:** the Dodomiser (D135), and a list of wishes for horde mode (D136). A plan against invisible walls waits for a go (D138).
- **Built, not merged:** a pause menu round the edges of the picture ([PR 409](https://github.com/imperialfox/return-of-the-dodo/pull/409), D137) and easier building in dev mode ([PR 407](https://github.com/imperialfox/return-of-the-dodo/pull/407)).
- **Saves** are at version 16.
- **Co-op:** two players can raid together on the main page since 20:28 (D73). Ivan has, on a Mac and an iPhone: it works, but friends jittered on each other's screens. A fix is merged and waits for word from real devices. Dodos can now hurt each other (D57), and share a Nest between trips (D61). The relay for up to four (D54) is online with the public copy since 30 December (D130). No friend is recorded as having played there yet.
- **Learning from play:** the private page records speed and moments when control is lost, and can keep the last half minute when something feels wrong (D40, D46). It can also keep whole trips to watch again (D53). Robots play thousands of raids to look for unfair or stuck places (D47).

## Changes

### 2026-12-30 · [PR 408](https://github.com/imperialfox/return-of-the-dodo/pull/408) · Design documents: the mill has eight rooms
Merged 20:05. Commit `71a4fd4`.
- **What.** The design documents describe the bigger mill, and up to four players. Nothing in the game changes.

### 2026-12-30 · [PR 406](https://github.com/imperialfox/return-of-the-dodo/pull/406) · A bigger mill for horde mode
Merged 19:52. Commit `6d43cfb`.
- **What.**
  - [PR 405](https://github.com/imperialfox/return-of-the-dodo/pull/405): a ring of seven rooms with a packing hall across the middle, with slanted walls, a dark tunnel and a yard under the moon (D133).
  - [PR 404](https://github.com/imperialfox/return-of-the-dodo/pull/404): by touch, the round signs in the mill step off the thumb's buttons.
- **Why.** Ivan saw a draft of this layout and chose to have it built.
- **Checked.** All rule tests, and the full browser set. Robots that never leave the first room last 7.0 shifts, against 7.3 in the old mill, and go down early more often. *Not checked then:* any person playing it, or its speed on a phone or Steam Deck. It went on the playable page at 00:57 on 31 December, and Ivan then called the building practically perfect.

### 2026-12-30 · [PR 403](https://github.com/imperialfox/return-of-the-dodo/pull/403) · Six free gun sounds for the public copy
Merged 17:40. Commit `bb670b5`.
- **What.** The copy friends open has recorded gunfire of its own, six sounds free for any use (CC0), each named in [site/README.md](site/README.md).
- **Why.** The recordings on the private page may not be passed on (D30). Ivan listened to free ones beside them, in two rounds, and picked these. Most plain recordings of real guns were turned down.
- **Checked.** Two players join and stay in step on a finished copy, which holds exactly these six.

### 2026-12-30 · [PR 402](https://github.com/imperialfox/return-of-the-dodo/pull/402) · Messages in the mill keep clear of the powers
Merged 17:10. Commit `02d6f72`.
- **What.** [PR 400](https://github.com/imperialfox/return-of-the-dodo/pull/400), design round 34: a message no longer lies over the line that says which egg is at work.
- **Checked.** Rule tests, and horde mode by touch. *Not checked:* a real phone.

### 2026-12-30 · [PR 401](https://github.com/imperialfox/return-of-the-dodo/pull/401) · Horde mode: a tighter crowd that trails you
Merged 16:57. Commit `1378f01`.
- **What.** Staff stand 72 cm apart, not 95, and shoulder through one another. They stay behind a dodo that runs, in one trail. At most three have an arm up against one dodo (D133).
- **Why.** Ivan wanted a crowd that squeezes, and that can be led round a room.
- **Checked.** Robots reach shift 7.4, against 7.3. Running is a little easier, and standing still about 14 % worse. *Not checked:* shared nights.

### 2026-12-30 · [PR 399](https://github.com/imperialfox/return-of-the-dodo/pull/399) · Higher limits on enemies
Merged 16:02. Commit `e4f6ae8`.
- **What.** [PR 396](https://github.com/imperialfox/return-of-the-dodo/pull/396): the test room holds 500 living enemies. In horde mode alone, late shifts grow from 40 at once to 48 from shift 15 (D134).
- **Checked.** Rule tests, and 500 enemies running in the test room and the mill. *Not checked:* whether a person can win those shifts.

### 2026-12-30 · [PR 398](https://github.com/imperialfox/return-of-the-dodo/pull/398) · A page for friends
Merged 15:55. Commit `90bafdf`.
- **What.** A page on the public copy says how to join by link, which controls come first, and how to get a controller working on a Steam Deck (D130).
- **Why.** On Ivan's Deck, Chrome saw no controller until one setting was changed.
- **Checked.** At phone and Deck width. *Not checked:* the Deck command itself.

### 2026-12-30 · [PR 397](https://github.com/imperialfox/return-of-the-dodo/pull/397) · Lighter crowds, and lines that can be muted
Merged 15:50. Commit `c23b264`.
- **What.**
  - [PR 396](https://github.com/imperialfox/return-of-the-dodo/pull/396), its first part: with many enemies in view, only the nearest are drawn in full (D134).
  - [PR 392](https://github.com/imperialfox/return-of-the-dodo/pull/392): a line that is muted leaves no empty card. Muting one had also let a rope trap be laid without rope.
- **Checked.** Rule tests, with every line that can be muted muted once. *Not checked:* a phone or a Steam Deck.

### 2026-12-30 · [PR 395](https://github.com/imperialfox/return-of-the-dodo/pull/395) · Big crowds without a stop
Merged 15:35. Commit `34a663c`.
- **What.** [PR 394](https://github.com/imperialfox/return-of-the-dodo/pull/394): of the enemies' footsteps, only the twelve loudest in a quarter of a second are made.
- **Why.** With 120 enemies the game stopped for 50 to 90 ms now and then, because of 475 footsteps a second.
- **Checked.** In a test browser the longest wait fell from 92 to 7 ms. Later play with 500 enemies on Ivan's Mac still showed freezes (see Open questions).

### 2026-12-30 · [PR 393](https://github.com/imperialfox/return-of-the-dodo/pull/393) · The public copy brings its own compiler
Merged 15:28. Commit `e77de5c`.
- **What.** The build of the public copy fetches its own compiler, because Cloudflare's machine has none.
- **Checked.** On a machine with the compiler hidden. The copy went online after this.

### 2026-12-30 · [PR 391](https://github.com/imperialfox/return-of-the-dodo/pull/391) · Lighter shadows for crowds
Merged 14:59. Commit `9f5946e`.
- **What.** [PR 389](https://github.com/imperialfox/return-of-the-dodo/pull/389): simpler models cast the enemies' shadows.
- **Why.** Ivan's speed test on the Mac held 60 pictures a second everywhere but in a pile of 32 enemies.
- **Checked.** Shadow triangles in that pile fall from 561,000 to 260,000, and the shadows cannot be told apart by eye. *Not measured:* the gain in time.

### 2026-12-30 · [PR 390](https://github.com/imperialfox/return-of-the-dodo/pull/390) · A public copy for friends
Merged 14:53. Commit `7e02bcb`.
- **What.** The game, and the relay that joins players, at one public address (D130).
- **Checked.** Two players meet by link on one machine, and no request goes anywhere else. *Not checked then:* the real internet.

### 2026-12-30 · [PR 388](https://github.com/imperialfox/return-of-the-dodo/pull/388) · Menus and buttons can be reworded too
Merged 14:48. Commit `aaf59b9`.
- **What.** The last step of the Words tab (D129). Only scripts change, not the game.

### 2026-12-30 · [PR 386](https://github.com/imperialfox/return-of-the-dodo/pull/386) · Names, descriptions and tips join the file of words
Merged 14:37. Commit `d123167`.
- **What.** 364 more places move into the one file of words (D129). No word changes, and saves are untouched.
- **Checked.** 1,100 rule and app tests, and the wiki's pages come out the same.

### 2026-12-30 · [PR 387](https://github.com/imperialfox/return-of-the-dodo/pull/387) · The Steam Deck's own speed
Merged 14:32. Commit `a830b46`.
- **What.** [PR 385](https://github.com/imperialfox/return-of-the-dodo/pull/385): buildings and plants draw their nearest parts first, and the Steam Deck level shows what High shows (D87).
- **Why.** Ivan ran the speed test on a real Deck for the first time. In the old mill, every dot was painted 2.4 times.
- **Checked.** Now 1.4 times. Eight places look the same to at most 27 dots in a million. *Not measured then:* the gain on a Deck.

### 2026-12-30 · [PR 384](https://github.com/imperialfox/return-of-the-dodo/pull/384) · One file for everything the game says
Merged 14:21. Commit `0bd2d8b`.
- **What.** All 448 spoken and written lines move into one file, each with a lasting name (D129). No word changes.
- **Checked.** 1,100 rule and app tests, and thirteen browser suites.

### 2026-12-30 · [PR 383](https://github.com/imperialfox/return-of-the-dodo/pull/383) · Ship's Log entry
Merged 10:27. Commit `086ce5c`.
- **What.** The entry for the morning's fixes.

### 2026-12-30 · [PR 382](https://github.com/imperialfox/return-of-the-dodo/pull/382) · What the hand can do keeps off the dodo
Merged 10:18. Commit `a500762`.
- **What.** Design round 33. On a phone, an offer such as "Dig here" goes under the dodo's feet when messages would push it on to the dodo.
- **Checked.** 1,090 rule and app tests, and pictures. *Not checked:* a real phone or controller.

### 2026-12-30 · [PR 381](https://github.com/imperialfox/return-of-the-dodo/pull/381) · Building near the map's edge
Merged 10:16. Commit `97328b0`.
- **What.** Changes made near the edge of a map in dev mode were gone at the next visit, and a new thing could be taken in hand but not put down. Both are mended.
- **Checked.** Three new tests, each failing before.

### 2026-12-30 · [PR 376](https://github.com/imperialfox/return-of-the-dodo/pull/376) · The swamp's returning water, and watching friends
Merged 10:05. Commit `ddc1e3b`.
- **What.** Things left in a drained channel wash up on dry ground for the next trip, and a carried piano is put ashore with everybody else. Only friends who are really there can be watched.
- **Why.** Found by reading the new code, and by a random test of shared trips. *Ruled out:* keeping the channel dry for the next trip, which would give away where to dig.
- **Checked.** Tests that failed before, and sixteen shared trips without a failure.

### 2026-12-30 · [PR 380](https://github.com/imperialfox/return-of-the-dodo/pull/380) · The dodo tries to fly without a word
Merged 10:00. Commit `13beb44`.
- **What.** [PR 379](https://github.com/imperialfox/return-of-the-dodo/pull/379): it still tries when left standing, and no longer talks about it (D114).
- **Why.** Ivan's answer after trying it.

### 2026-12-30 · PR 378 · A small change to something hidden
Merged 09:43. Commit `53e313b`.
- **What.** What was added in PR 373 and left out on purpose is now less obvious, after Ivan tried it.

### 2026-12-30 · [PR 377](https://github.com/imperialfox/return-of-the-dodo/pull/377) · Dev mode: build, paint and try a draft
Merged 09:34. Commit `8171ade`.
- **What.** [PR 374](https://github.com/imperialfox/return-of-the-dodo/pull/374): the last three steps of dev mode, on a draft of a place that players never see (D128).
- **Checked.** All rule tests and the full browser set. *Not checked:* how building feels. Ivan later found it works but is fiddly.

### 2026-12-30 · [PR 375](https://github.com/imperialfox/return-of-the-dodo/pull/375) · No dark edges for a camera that has left the dodo
Merged 09:20. Commit `16cb255`.
- **What.** In photo mode and dev mode, the edges of the picture no longer darken because of where the dodo stands.
- **Checked.** One new test, failing before.

### 2026-12-30 · [PR 373](https://github.com/imperialfox/return-of-the-dodo/pull/373) · A puzzle for the swamp, and a home for the piano
Merged 09:13. Commit `c49ff6e`.
- **What.**
  - [PR 371](https://github.com/imperialfox/return-of-the-dodo/pull/371): two wheels that move the swamp's water, and an old map that is not to be trusted (D91).
  - [PR 372](https://github.com/imperialfox/return-of-the-dodo/pull/372): a piano carried off the island stands in the Nest, where two can play it (D125).
  - One more thing is left out on purpose, because Ivan wants it found by chance.
- **Why.** All three are Ivan's own picks.
- **Checked.** All rule tests and the full browser set. *Not checked:* two people over a real connection.

### 2026-12-30 · [PR 369](https://github.com/imperialfox/return-of-the-dodo/pull/369) · Tall cane, aim distance and dev mode's second step
Merged 08:57. Commit `5788388`.
- **What.**
  - [PR 368](https://github.com/imperialfox/return-of-the-dodo/pull/368): tall cane hides a dodo even from somebody chasing it (D99).
  - [PR 366](https://github.com/imperialfox/return-of-the-dodo/pull/366): a shot that comes down where it is aimed, in the tuning area only (D132).
  - [PR 367](https://github.com/imperialfox/return-of-the-dodo/pull/367): areas, arrows, distances, what enemies see, and where trips went (D128).
- **Checked.** All rule tests and the full browser set. Two clerks lose a scripted dodo that turns off inside the cane in 88 tries of 100, against 9 before.

### 2026-12-30 · [PR 365](https://github.com/imperialfox/return-of-the-dodo/pull/365) · Ship's Log entry
Merged 04:23. Commit `ed0b888`.
- **What.** The entry for the night's work.

### 2026-12-30 · [PR 364](https://github.com/imperialfox/return-of-the-dodo/pull/364) · Path names and map messages keep clear
Merged 04:16. Commit `43464c2`.
- **What.** Design round 32. The names of paths, and messages over the open map, no longer lie on buttons, the dodo or other words.
- **Checked.** 1,032 rule and app tests, and pictures. *Not checked:* a real phone or controller.

### 2026-12-30 · [PR 363](https://github.com/imperialfox/return-of-the-dodo/pull/363) · Out of tight nooks
Merged 03:28. Commit `430dadf`.
- **What.** Enemies find their way out of about twenty small nooks where they had stood still. An emptied body no longer hides the chest behind it.
- **Why.** The robots of the night led to both. *Ruled out:* moving rocks and walls, since the next place would bring more.
- **Checked.** Two new tests, both failing before.

### 2026-12-30 · [PR 362](https://github.com/imperialfox/return-of-the-dodo/pull/362) · Robots report on all four places
Merged 03:13. Commit `44bc23d`.
- **What.** The robots' report covers the ship and the swamp too, and copes with a trip that ends somewhere else than it began.
- **Checked.** 7,680 raids without a crash.

### 2026-12-30 · [PR 361](https://github.com/imperialfox/return-of-the-dodo/pull/361) · A test for two players crossing
Merged 02:44. Commit `64342d8`.
- **What.** A browser test walks two players from one place to another together. Nothing in the game changes.

### 2026-12-30 · [PR 360](https://github.com/imperialfox/return-of-the-dodo/pull/360) · Walking between places, quicker barrels and tighter guns
Merged 02:34. Commit `21cb8ac`.
- **What.**
  - [PR 358](https://github.com/imperialfox/return-of-the-dodo/pull/358): three paths lead from one place to the next in the middle of a trip (D131).
  - [PR 357](https://github.com/imperialfox/return-of-the-dodo/pull/357): powder barrels go off after 0.22 seconds, not 0.6. Shots are tighter, bullets thinner, and there is an area with sliders to tune them (D132).
  - [PR 359](https://github.com/imperialfox/return-of-the-dodo/pull/359): dev mode can no longer trap whoever is in it.
- **Checked.** 1,027 rule and app tests, and the full browser set. *Not checked:* two people crossing for real, or how a trip through two places balances.

### 2026-12-30 · [PR 356](https://github.com/imperialfox/return-of-the-dodo/pull/356) · Dev mode, first step
Merged 02:02. Commit `f5b6bc2`.
- **What.** [PR 355](https://github.com/imperialfox/return-of-the-dodo/pull/355): fly over the island and pin what should change (D128).
- **Checked.** 1,011 rule and app tests, and its own test by mouse, touch and controller. *Not checked:* a real phone, or sending on the real page.

### 2026-12-30 · [PR 352](https://github.com/imperialfox/return-of-the-dodo/pull/352) · Near misses, footsteps, heavy packs and the ship's shotgun
Merged 01:27. Commit `18a0ee2`.
- **What.**
  - [PR 351](https://github.com/imperialfox/return-of-the-dodo/pull/351): a whoosh behind a near miss (D120).
  - [PR 353](https://github.com/imperialfox/return-of-the-dodo/pull/353): a full blast from a ship clerk takes 17.6 health, not 24, with longer between shots (D113).
  - [PR 354](https://github.com/imperialfox/return-of-the-dodo/pull/354): footsteps twice as loud, a dodo that tries to fly when left standing, and a stamina bar whose dark end is what the pack has taken (D114).
- **Why.** Ivan's answers on the testing page.
- **Checked.** 1,006 rule and app tests. *Not checked then:* the sounds by ear. Ivan has since called all of them right.

### 2026-12-30 · [PR 350](https://github.com/imperialfox/return-of-the-dodo/pull/350) · A try's messages keep off the dodo
Merged 00:28. Commit `0ca7dd1`.
- **What.** Design round 30. On a phone, messages during a try stand beside the pinned card and not over the dodo.
- **Checked.** All tries by mouse and touch. *Not checked:* a real phone.

### 2026-12-30 · [PR 349](https://github.com/imperialfox/return-of-the-dodo/pull/349) · Twice the health for the island's bosses
Merged 00:10. Commit `5080f08`.
- **What.** [PR 348](https://github.com/imperialfox/return-of-the-dodo/pull/348): the Factor has 2,580, the Cartographer 2,040 and the Chief Bailiff 760. Horde mode is unchanged (D112).
- **Why.** Asked what "times two" covered, Ivan chose the health as well as the swing.
- **Checked.** All rule tests and the boss suites. The best robots now win 18 duels in 100 with the Factor, against 54. Robots do not play like people.

### 2026-12-29 · [PR 347](https://github.com/imperialfox/return-of-the-dodo/pull/347) · Clerks on edge, harder swings, magazines that stay
Merged 23:49. Commit `06eda12`.
- **What.**
  - [PR 344](https://github.com/imperialfox/return-of-the-dodo/pull/344): a clerk who finds nothing where a noise came from stays on edge for ten seconds and looks round near by (D99).
  - [PR 345](https://github.com/imperialfox/return-of-the-dodo/pull/345): a boss's swing takes 20 health before armour, not 10, and throws the dodo further (D112).
  - [PR 346](https://github.com/imperialfox/return-of-the-dodo/pull/346): the old magazine drops on every reload and lies there for five minutes (D120).
- **Why.** Ivan's answers on the testing page, let through although new building was paused.
- **Checked.** All rule tests, and the suites for sneaking and bosses.

### 2026-12-29 · [PR 343](https://github.com/imperialfox/return-of-the-dodo/pull/343) · The green line is not felt on a back
Merged 23:22. Commit `0c926d1`.
- **What.** [PR 342](https://github.com/imperialfox/return-of-the-dodo/pull/342): an enemy with its back turned does not notice the Limelight's line, but a colleague who sees it there raises the alarm. [PR 341](https://github.com/imperialfox/return-of-the-dodo/pull/341) matches the pinned question to the testing page.
- **Why.** Ivan asked for it, thinking others already reacted. They did not, so that half is new too.
- **Checked.** All rule and app tests. Ivan later said the right ones notice.

### 2026-12-29 · [PR 340](https://github.com/imperialfox/return-of-the-dodo/pull/340) · A reward on the walk to the wreck, and a way to stop its gun
Merged 22:50. Commit `7fdb8d7`.
- **What.** [PR 339](https://github.com/imperialfox/return-of-the-dodo/pull/339): a strongbox of lost wages in reach of the gun, and a gun that falls silent when the powder beside it goes up (D91).
- **Why.** Ivan accepted that the walk is hard, and asked for a reward and for something to work out.
- **Checked.** All rule and app tests. Robots get home about as often as before. Ivan set this walk aside at 23:10, happy with the details for now.

### 2026-12-29 · [PR 338](https://github.com/imperialfox/return-of-the-dodo/pull/338) · What is being tested is pinned to the corner
Merged 22:41. Commit `69c1fcc`.
- **What.** Every try from the testing page shows at the top left what is being tested and what to say about it (D108).
- **Checked.** 36 tries by mouse and touch. *Not checked:* a real iPhone.

### 2026-12-29 · [PR 336](https://github.com/imperialfox/return-of-the-dodo/pull/336) · A dodo that is out touches nothing
Merged 22:35. Commit `9509c4f`.
- **What.** Four faults, three of them from shared nights in the mill. A dodo that is out until the shift ends can no longer use its pockets, and can go home. A bandage can no longer be put on with both wings under the piano.
- **Checked.** Four new tests, each failing before, and 995 rule tests.

### 2026-12-29 · [PR 337](https://github.com/imperialfox/return-of-the-dodo/pull/337) · Changelog update
Merged 22:17. Commit `3f458a4`.
- **What.** Entries for PRs 332 to 335, and the pause of 29 December.

### 2026-12-29 · [PR 334](https://github.com/imperialfox/return-of-the-dodo/pull/334) · Wiki: hits, hiding and new questions
Merged 22:16. Commit `972036c`.
- **What.** The wiki says what a hit does to you and what grass and flowers do not hide, and finds the right page for seventeen more questions.
- **Checked.** The app's tests on the joined tree. The wiki's browser test passed before the piano was joined in. *Not checked:* touch or a controller.

### 2026-12-29 · [PR 333](https://github.com/imperialfox/return-of-the-dodo/pull/333) · A grand piano for two
Merged 22:14. Commit `a12817e`.
- **What.** [PR 331](https://github.com/imperialfox/return-of-the-dodo/pull/331): a grand piano on every shared trip, which two dodos carry to a way out (D125).
- **Why.** Step 8 of the review (D104), a job that is better with two.
- **Checked.** 991 rule and app tests, and the piano's own test. Scripted trips alone are the same as before. *Not checked:* two people over a real connection, a real phone, or how the piano sounds.

### 2026-12-29 · [PR 335](https://github.com/imperialfox/return-of-the-dodo/pull/335) · Notes that keep off the dodo
Merged 22:13. Commit `28f9998`.
- **What.** Design round 29. A note on a wall moves aside when it would cover the dodo. With a controller, the item card no longer repeats the strip above it, and a friend who is out for a shift is told so once.
- **Checked.** 982 rule and app tests, and pictures by mouse, touch and controller. *Not checked:* a real phone or controller.

### 2026-12-29 · [PR 332](https://github.com/imperialfox/return-of-the-dodo/pull/332) · Changelog update
Merged 22:01. Commit `b80d380`.
- **What.** Entries for PRs 310 to 330, and decisions D122 to D126.

### 2026-12-29 · [PR 330](https://github.com/imperialfox/return-of-the-dodo/pull/330) · Horde mode for up to four friends
Merged 21:30. Commit `123e3df`.
- **What.** [PR 329](https://github.com/imperialfox/return-of-the-dodo/pull/329): a night in the mill for up to four dodos, chosen under Play together (D124).
- **Why.** Step 7 of the review (D104), which Ivan had marked for later. Every step marked "Do it" was built, and this one is closest to a game to enjoy with friends.
- **Checked.** 982 rule and app tests, and the full browser set. Eight scripted nights alone are the same to the last bit as before. *Not checked:* two players in two homes, a real phone or a real controller.

### 2026-12-29 · [PR 328](https://github.com/imperialfox/return-of-the-dodo/pull/328) · Thick cane, a lighter swamp, and a gentler start on phones
Merged 20:59. Commit `dd828ec`.
- **What.**
  - [PR 313](https://github.com/imperialfox/return-of-the-dodo/pull/313): cane with about two and a half times the leaves, taller meadows and wildflowers, and a quicker way to draw plants (D121).
  - [PR 325](https://github.com/imperialfox/return-of-the-dodo/pull/325): mangroves with a third fewer triangles. *Ruled out:* going further, which made the leaves visibly bigger for little gain.
  - [PR 327](https://github.com/imperialfox/return-of-the-dodo/pull/327): Automatic picture quality begins where it ended last time, and lower on a phone nobody has played on.
- **Why.** Ivan's iPhone raid at 19:40 ran at 28 pictures a second in its first minute and 45 in its second, because it began at the best picture.
- **Checked.** All rule tests. On GitHub's machine the cane is 33 % faster than the old thin cane, and other places 2 to 16 % faster. *Not checked:* a real iPhone or Mac.

### 2026-12-29 · [PR 326](https://github.com/imperialfox/return-of-the-dodo/pull/326) · Writing on the walls, emotes that mix, and crowds that give way
Merged 20:46. Commit `fe133bf`.
- **What.**
  - [PR 319](https://github.com/imperialfox/return-of-the-dodo/pull/319): 44 notes, notices and stakes, and staff who mutter (D122).
  - [PR 321](https://github.com/imperialfox/return-of-the-dodo/pull/321): emotes go on while the dodo moves, and mix with each other (D116).
  - [PR 322](https://github.com/imperialfox/return-of-the-dodo/pull/322): shoves run back through a packed crowd, and those behind come round the sides (D123).
  - [PR 324](https://github.com/imperialfox/return-of-the-dodo/pull/324): a badly hurt dodo hears a duller world, limps and breathes hard. Looks and sound only, as Ivan asked (D120).
- **Checked.** 969 rule tests and the full browser set. *Not checked:* the new sounds by ear, or two real players.

### 2026-12-29 · [PR 320](https://github.com/imperialfox/return-of-the-dodo/pull/320) · Weightier shots, lived-in houses, and a harder walk to the wreck
Merged 20:25. Commit `595fe09`.
- **What.**
  - [PR 309](https://github.com/imperialfox/return-of-the-dodo/pull/309): a pause on a hit, hollow last rounds, guns with weight, and close calls. [PR 311](https://github.com/imperialfox/return-of-the-dodo/pull/311): reloading in beats (D120).
  - [PR 312](https://github.com/imperialfox/return-of-the-dodo/pull/312): breaking wood can be heard and felt (D119). [PR 314](https://github.com/imperialfox/return-of-the-dodo/pull/314): one held button loots, and the trigger only shoots (D117).
  - The houses and rocks of [PR 313](https://github.com/imperialfox/return-of-the-dodo/pull/313). The thick cane was held back, because GitHub's machine drew it 22 to 31 % slower (D121).
  - The second half of [PR 290](https://github.com/imperialfox/return-of-the-dodo/pull/290): cut cane, camps, carts and boats (D111).
  - [PR 318](https://github.com/imperialfox/return-of-the-dodo/pull/318): a gun fires at the causeway to the wreck, and two stretches of it are gone (D91).
  - [PR 317](https://github.com/imperialfox/return-of-the-dodo/pull/317): a hit pushes the dodo a little and knocks feathers off, and a full pack costs a very little stamina (D114).
  - [PR 316](https://github.com/imperialfox/return-of-the-dodo/pull/316): wiki update.
- **Checked.** 948 tests and the full browser set. Drawing costs 3 % more on average. *Not checked:* the new sounds by ear.

### 2026-12-29 · [PR 323](https://github.com/imperialfox/return-of-the-dodo/pull/323) · The pockets' keys on caps
Merged 20:17. Commit `feb2430`. Design round 28. The help lines in the pockets and by an open crate now show each key on a cap with a word beside it. The countdown at a way out names it properly, as in "Leaving by the hollow tree".

### 2026-12-29 · [PR 310](https://github.com/imperialfox/return-of-the-dodo/pull/310) · The Mangrove Swamp, dressed clerks, and better creeping
Merged 19:22. Commit `c5237cb`.
- **What.**
  - [PR 293](https://github.com/imperialfox/return-of-the-dodo/pull/293): the fourth place, a village on stilts (D91).
  - [PR 306](https://github.com/imperialfox/return-of-the-dodo/pull/306): clerks wear and carry what their place calls for (D113).
  - The rest of [PR 301](https://github.com/imperialfox/return-of-the-dodo/pull/301): a bigger health bar for bosses, a hard rumble, and a swing up close (D112).
  - [PR 302](https://github.com/imperialfox/return-of-the-dodo/pull/302): staff notice the Limelight's line on them, and it can be switched off. Ivan had aimed it at somebody who took no notice.
  - [PR 303](https://github.com/imperialfox/return-of-the-dodo/pull/303): a high five, a hug, and dragging a friend who is down (D116).
  - [PR 305](https://github.com/imperialfox/return-of-the-dodo/pull/305): a wider view while creeping, creeping that hides, and lanterns worth putting out (D99).
  - [PR 308](https://github.com/imperialfox/return-of-the-dodo/pull/308): ground that feels and sounds different (D114).
  - The Cartographer's rockets fall 5 % faster.
- **Checked.** 921 rule tests and the full browser set. *Not checked:* what the wider view costs on the Mac. In a test browser that draws without a graphics card it is 23 to 50 % more.

### 2026-12-29 · [PR 315](https://github.com/imperialfox/return-of-the-dodo/pull/315) · Changelog update
Merged 19:02. Commit `a6cda3c`. Logged PRs 263 to 307 and decisions D111 to D121.

### 2026-12-29 · [PR 304](https://github.com/imperialfox/return-of-the-dodo/pull/304) · Treasures and tonics, breakable wood, and a drop for each enemy
Merged 18:24. Commit `a549fdf`.
- **What.**
  - [PR 288](https://github.com/imperialfox/return-of-the-dodo/pull/288): fourteen treasures that each belong to one place, three tonics, four recipe pages, and half a coconut that is a hat or a snack (D113).
  - [PR 295](https://github.com/imperialfox/return-of-the-dodo/pull/295): pockets that sort by type or by value, prices on squares, and a held button that empties a crate (D117).
  - [PR 294](https://github.com/imperialfox/return-of-the-dodo/pull/294): each of the nine enemies leaves its own thing behind, shut until it is searched (D118).
  - [PR 298](https://github.com/imperialfox/return-of-the-dodo/pull/298): crates, barrels and fences splinter and then fall apart (D119).
  - [PR 297](https://github.com/imperialfox/return-of-the-dodo/pull/297): a kick into the sprint, a pack that swings and makes the dodo waddle, and panting (D114).
  - [PR 299](https://github.com/imperialfox/return-of-the-dodo/pull/299): the mill lights up room by room. [PR 300](https://github.com/imperialfox/return-of-the-dodo/pull/300): a fainter ring round its parts (D102).
  - Part of [PR 301](https://github.com/imperialfox/return-of-the-dodo/pull/301): the Factor and his staff search longer, and smoke out a dodo who hides in a room (D112).
- **Mended while joining.** A treasure's crate could move away from the place it belongs to. Remains could end up inside a crate that had moved. Three branches had taken the same numbers for models and sounds.
- **Checked.** 882 rule tests and the full browser set. Robots got home about as often as before with the new finds, and with the breakable wood. *Not checked:* the new sounds by ear, or anything on a real iPhone or controller.

### 2026-12-29 · [PR 307](https://github.com/imperialfox/return-of-the-dodo/pull/307) · An emote hint on key caps, and a clear open map
Merged 18:20. Commit `a3d42ae`. Design round 27. The hint for emotes shows its keys on caps and keeps clear of messages. The clock, the weather and small messages stay left of the open map. The looking-glass had two gold buttons side by side, and now only buying is gold.

### 2026-12-29 · [PR 296](https://github.com/imperialfox/return-of-the-dodo/pull/296) · Vaulting, an island that changes, and emotes
Merged 17:44. Commit `6b658a2`.
- **What.**
  - [PR 291](https://github.com/imperialfox/return-of-the-dodo/pull/291): the button that rolls takes the dodo over sandbags, a fence or a crate right ahead (D115).
  - The first half of [PR 290](https://github.com/imperialfox/return-of-the-dodo/pull/290): some patrols and crates move from trip to trip, and one road is closed (D111).
  - [PR 292](https://github.com/imperialfox/return-of-the-dodo/pull/292): eight emotes besides a wave, on a wheel, and dodos that bump into each other. B opens the wheel and no longer the pockets (D116).
  - A third round with the Cartographer (D112).
- **Checked.** 836 rule tests and the full browser set. *Not checked:* balance with people, two real players, a real phone or controller.

### 2026-12-29 · [PR 289](https://github.com/imperialfox/return-of-the-dodo/pull/289) · Signposts, and landings that can be felt
Merged 17:27. Commit `f81f565`.
- **What.** [PR 285](https://github.com/imperialfox/return-of-the-dodo/pull/285): two signposts lead to each main way out, and the map shows a way out only once the dodo has seen it (D105). [PR 287](https://github.com/imperialfox/return-of-the-dodo/pull/287): rolls end in a squash and a thud, dust follows the ground, and the picture runs a little ahead of a run (D114).
- **Checked.** All rule tests and the full browser set. Robots cannot say how hard the ways out are to find, because they already know them. *Not checked:* the sounds by ear.

### 2026-12-29 · [PR 286](https://github.com/imperialfox/return-of-the-dodo/pull/286) · The end of a trip counted once
Merged 17:19. Commit `787db69`. Bug round 33. Whoever died and then watched their friends got the last page twice, with advice nobody had asked for, because the game took it for a second death. *Ruled out:* opening that page from the code that stops the watching, which could pull somebody out of an open menu.

### 2026-12-29 · [PR 284](https://github.com/imperialfox/return-of-the-dodo/pull/284) · Things light up slowly
Merged 17:14. Commit `af2d125`. [PR 283](https://github.com/imperialfox/return-of-the-dodo/pull/283): the mill's parts have to be walked onto, from 0.7 metres instead of 1.3, and whatever can be picked up comes up gently and then breathes. Ivan found the parts "too easy to grab". Asked for in the mill, and done on the island as well, because Ivan spoke of items.

### 2026-12-29 · [PR 282](https://github.com/imperialfox/return-of-the-dodo/pull/282) · Answers from the testing page: the Factor, sneaking, the engine and rupees
Merged 17:02. Commit `78fa0b6`.
- **What.**
  - [PR 279](https://github.com/imperialfox/return-of-the-dodo/pull/279): the Factor has 1290 health instead of 430 (D112).
  - [PR 280](https://github.com/imperialfox/return-of-the-dodo/pull/280): a wider view while creeping, fans that show who looks where, and a darkness that hides a creeping dodo better (D99).
  - [PR 281](https://github.com/imperialfox/return-of-the-dodo/pull/281): the engine takes 50 to 55 seconds, its dial cannot be trusted, and lighting it late in a shift brings more staff (D102).
  - [PR 277](https://github.com/imperialfox/return-of-the-dodo/pull/277): rupees found on a trip stay with the remains (D110).
- **Checked.** 801 rule tests and the full browser set. *Not checked:* what the wider view costs on the Mac and the iPhone.

### 2026-12-29 · [PR 278](https://github.com/imperialfox/return-of-the-dodo/pull/278) · The Wrecked Ship
Merged 16:52. Commit `2ad1728`.
- **What.**
  - [PR 275](https://github.com/imperialfox/return-of-the-dodo/pull/275): a third place to raid, open to whoever has beaten the Cartographer (D91).
  - [PR 276](https://github.com/imperialfox/return-of-the-dodo/pull/276): sticky tins and the Limelight can be found on the island (D104).
  - A second round with the Cartographer (D112).
- **Checked.** 787 rule tests and the full browser set. In the ship's first version robots came home from 1 trip in 100, so posts were thinned and cover was added. Now it is 5 to 22 in 100, against 31 to 59 elsewhere. *Not checked:* any of it by a person, or two dodos there together.

### 2026-12-29 · [PR 272](https://github.com/imperialfox/return-of-the-dodo/pull/272) · Tips when wanted, and trips that build
Merged 16:36. Commit `ca3f49d`.
- **What.**
  - [PR 266](https://github.com/imperialfox/return-of-the-dodo/pull/266): the first trip teaches six controls. The rest are named when first needed, and advice comes when asked for (D105).
  - [PR 269](https://github.com/imperialfox/return-of-the-dodo/pull/269): search parties, an earlier cyclone, and strongboxes that the wind uncovers (D111).
  - [PR 274](https://github.com/imperialfox/return-of-the-dodo/pull/274): at the looking-glass, clothes still to be earned show as a grey dodo with a lock, as Ivan asked at 16:09.
  - [PR 271](https://github.com/imperialfox/return-of-the-dodo/pull/271): wiki update.
- **Mended while joining.** The Cartographer's bullets were put down to the Factor on the last page.
- **Checked.** 773 rule tests and the full browser set. *Not checked:* how hard the search parties and the sooner cyclone feel.

### 2026-12-29 · [PR 273](https://github.com/imperialfox/return-of-the-dodo/pull/273) · Friends' names and messages keep off each other
Merged 16:24. Commit `49e78dc`. Design round 26. Two friends in the same direction had their names on top of each other, words ran in under the open map, and on a phone a long message covered the button that shuts the pause menu.

### 2026-12-29 · [PR 268](https://github.com/imperialfox/return-of-the-dodo/pull/268) · The Factor gets a fight of his own
Merged 16:10. Commit `4cd7e63`.
- **What.**
  - [PR 263](https://github.com/imperialfox/return-of-the-dodo/pull/263): the Factor fires both barrels into a wedge that can be stepped out of, has to load, and pays his clerks to hurry (D112).
  - [PR 264](https://github.com/imperialfox/return-of-the-dodo/pull/264): sneaking to try a part at a time (D108). [PR 265](https://github.com/imperialfox/return-of-the-dodo/pull/265): short signs with prices in the mill. [PR 267](https://github.com/imperialfox/return-of-the-dodo/pull/267): a title for the robots' report.
  - A first round with the Cartographer (D112).
- **Checked.** All rule tests and the full browser set. *Not checked:* how either boss feels to a person.

### 2026-12-29 · [PR 270](https://github.com/imperialfox/return-of-the-dodo/pull/270) · Changelog update
Merged 16:01. Commit `6969139`. Logged PRs 230 to 262 and decisions D102 to D110.

### 2026-12-29 · [PR 262](https://github.com/imperialfox/return-of-the-dodo/pull/262) · A longer way home, and trying something again
Merged 15:52. Commit `5909386`.
- **What.**
  - [PR 258](https://github.com/imperialfox/return-of-the-dodo/pull/258): from the fourth trip on, the way out nearest to the start is shut. The bell and the cart always bring staff. The culvert and the goat track count only what is in the pockets (D107).
  - [PR 261](https://github.com/imperialfox/return-of-the-dodo/pull/261): whatever a testing link opens can be tried again from exactly the same start (D108).
  - [PR 260](https://github.com/imperialfox/return-of-the-dodo/pull/260): the mill's engine is held for 45 seconds instead of 30, and the Rum Still costs 4000 rupees instead of 2500, after Ivan called them too short and too cheap (D102).
- **Checked.** All rule tests and the suites for the touched files. The full set had passed on PR 259 within the hour. Robots now get home from 49 trips in 100 instead of 57. *Not checked:* how the walk feels to a person.

### 2026-12-29 · [PR 259](https://github.com/imperialfox/return-of-the-dodo/pull/259) · Low cover to rely on, mixed posts, and the dodo's last two passes
Merged 15:41. Commit `7ba34ac`.
- **What.**
  - [PR 256](https://github.com/imperialfox/return-of-the-dodo/pull/256): whoever is right behind something waist high cannot be hit over it, and staff walk round it instead. Posts mix kinds of staff, and one alarm calls them all (D106).
  - [PR 244](https://github.com/imperialfox/return-of-the-dodo/pull/244): cloth, wet and ruffled feathers, a face that moves, and gear made in detail (D95). *Dropped:* a second layer of feathers at the back of the head, which made dark notches from above.
- **Checked.** All rule tests and the full browser set. Robots got home from 56.8 % of trips, before 58.6 %, which is within chance.

### 2026-12-29 · [PR 257](https://github.com/imperialfox/return-of-the-dodo/pull/257) · Own guns back after a game
Merged 15:25. Commit `c720e30`. Bug round, five faults in the new games and the Rum Still. After a gun game nobody got their own guns back. Whoever was down when a duel began stayed down, and so did whoever lost the connection while down. A choice of PvP was forgotten after two games. A shot took the rum of the gun in hand when it landed, not of the one that fired it. *Ruled out:* giving back what everybody set out with, which would undo what was found since.

### 2026-12-29 · [PR 255](https://github.com/imperialfox/return-of-the-dodo/pull/255) · A quiet start for the first three trips
Merged 15:15. Commit `d93fb01`. [PR 253](https://github.com/imperialfox/return-of-the-dodo/pull/253): on a dodo's first three trips nobody stands within 30 metres of the start, and there is something to find close by (D105). In the review a first trip had met enemies after 3 seconds and ended after 42. Staff near the start are left out, not moved, because moving them would crowd the first real fight. Robots got home from 63 of 100 such trips on the coast instead of 59.

### 2026-12-29 · [PR 254](https://github.com/imperialfox/return-of-the-dodo/pull/254) · Links that open something to try
Merged 15:02. Commit `53bccff`. [PR 252](https://github.com/imperialfox/return-of-the-dodo/pull/252): a link can open the game straight at one thing that needs a person's opinion, with the player's own game set aside (D108). A test that had once failed by chance was waiting too short a time, and now waits for the event.

### 2026-12-29 · [PR 251](https://github.com/imperialfox/return-of-the-dodo/pull/251) · The mill looks recently overrun
Merged 14:52. Commit `4c77ff9`. [PR 242](https://github.com/imperialfox/return-of-the-dodo/pull/242): supper left on a bench, coats on pegs, split sacks, and tracks out of every drain (D102). Pictures only, so nothing changes in a fight. *Ruled out:* belts and gears overhead, which would hide enemies from the camera; and blood and bodies, which would be mixed up with the fight. Up to 8.6 % slower in a test browser, and not measured on a real machine.

### 2026-12-29 · [PR 250](https://github.com/imperialfox/return-of-the-dodo/pull/250) · Games between friends, and reasons to want the power
Merged 14:29. Commit `50c4d07`.
- **What.** [PR 246](https://github.com/imperialfox/return-of-the-dodo/pull/246): duels, scores and party games on a shared trip (D109). [PR 247](https://github.com/imperialfox/return-of-the-dodo/pull/247): a workbench that keeps the gun while it works, a lamp that shows the power, and the Rum Still (D102).
- **Checked.** All rule tests and the full browser set. *Not checked:* balance with real people, or friends between real homes.

### 2026-12-29 · [PR 249](https://github.com/imperialfox/return-of-the-dodo/pull/249) · Signs clear of messages and thumbs
Merged 14:20. Commit `ab55b60`. Design round 25. On a phone the mill's new signs lay over messages, and the name of a way out ran under the thumb's buttons. New panels show keys on caps like the rest.

### 2026-12-29 · [PR 248](https://github.com/imperialfox/return-of-the-dodo/pull/248) · Hiding ends when the dodo is moved
Merged 14:15. Commit `46708c5`. Bug round. In the test room a dodo moved while hiding stayed unseen in its new place until it took a step.

### 2026-12-29 · [PR 245](https://github.com/imperialfox/return-of-the-dodo/pull/245) · Motion blur on fast things
Merged 14:12. Commit `cf6970d`. [PR 243](https://github.com/imperialfox/return-of-the-dodo/pull/243): a roll, a run or a flying coconut leaves a light smear, with a switch (D103). Up to 7 % slower in a crowd in a test browser.

### 2026-12-29 · [PR 241](https://github.com/imperialfox/return-of-the-dodo/pull/241) · The engine in pieces, a tidy hotbar, coloured health bars and commands with friends
Merged 13:55. Commit `ec825b5`.
- **What.**
  - [PR 238](https://github.com/imperialfox/return-of-the-dodo/pull/238): the mill's engine has to be found, fitted and defended (D102).
  - [PR 236](https://github.com/imperialfox/return-of-the-dodo/pull/236): horde mode's hotbar shows only what the mill has. Bandages work there and are scarce: one to start with, and one to find before each boss. How often was Claude's choice.
  - [PR 239](https://github.com/imperialfox/return-of-the-dodo/pull/239): the tail plume and the long dodo wear the colours of the player's dodo (D96).
  - [PR 240](https://github.com/imperialfox/return-of-the-dodo/pull/240): about 27 commands for being together on a trip (D109).
- **Why.** All asked for by Ivan, most of them while playing.
- **Checked.** 686 rule tests and the full browser set. *Not checked:* whether defending the engine is fun or fair.

### 2026-12-29 · [PR 237](https://github.com/imperialfox/return-of-the-dodo/pull/237) · Disguises, peeking, the dodo's looks, a torch, and lighter reloading
Merged 13:39. Commit `f03fe1b`.
- **What.**
  - [PR 232](https://github.com/imperialfox/return-of-the-dodo/pull/232): a coat borrowed from a dead clerk or auditor (D99). [PR 235](https://github.com/imperialfox/return-of-the-dodo/pull/235): peeking round corners (D101).
  - [PR 223](https://github.com/imperialfox/return-of-the-dodo/pull/223): the looking-glass changes the dodo's colour and shape (D95). Saves are at version 16.
  - [PR 234](https://github.com/imperialfox/return-of-the-dodo/pull/234): the light in front of the dodo is brightest in the middle and fades, as a torch does. Ivan asked for the "flashlight"; the game has none, so Claude read it as this. How far the dodo sees did not change.
  - [PR 233](https://github.com/imperialfox/return-of-the-dodo/pull/233): reloading slows the dodo by 10 %. Ivan asked for a slight slowing. It was 18 % already, which is more than slight. *Ruled out:* a separate number for horde mode.
- **Checked.** All rule tests and the full browser set.

### 2026-12-29 · [PR 231](https://github.com/imperialfox/return-of-the-dodo/pull/231) · A shot dodged at the last moment earns its proof
Merged 13:16. Commit `23b3e67`. Bug round. A roll out of the way of a shot felt like a success and earned no medal, because only one of the two ways to dodge counted. Both now go through one place.

### 2026-12-29 · [PR 228](https://github.com/imperialfox/return-of-the-dodo/pull/228) · Sneaking, a colour panel, walls, and quicker loading
Merged 13:11. Commit `62c134c`.
- **What.**
  - [PR 227](https://github.com/imperialfox/return-of-the-dodo/pull/227): hiding places, lanterns, darkness, noisy ground, pebbles and bait (D99).
  - [PR 226](https://github.com/imperialfox/return-of-the-dodo/pull/226): a panel to colour the picture (D100). [PR 225](https://github.com/imperialfox/return-of-the-dodo/pull/225): a dodo that reacts to walls (D101).
  - [PR 224](https://github.com/imperialfox/return-of-the-dodo/pull/224): the helpers for loading are called first. About half a second quicker in a slow test browser, and not known on the Mac.
  - [PR 230](https://github.com/imperialfox/return-of-the-dodo/pull/230): wiki update.
- **Checked.** 648 rule tests and the full browser set. *Not checked:* whether sneaking is balanced, and the new sounds by ear.

### 2026-12-29 · [PR 229](https://github.com/imperialfox/return-of-the-dodo/pull/229) · Changelog update
Merged 13:02. Commit `6919f75`.

### 2026-12-29 · [PR 222](https://github.com/imperialfox/return-of-the-dodo/pull/222) · Photo mode, medals, Make it easier, and edges that close in
Merged 12:40. Commit `24b565b`.
- **What.**
  - [PR 219](https://github.com/imperialfox/return-of-the-dodo/pull/219): a photo mode, a medal for every proof of life and six new proofs, and a settings page with three parts for seeing, hearing and control (D98).
  - [PR 221](https://github.com/imperialfox/return-of-the-dodo/pull/221): soft dark edges close in while the dodo aims, with a switch to turn them off.
- **Why.** Ivan asked for the edges at 12:15. The rest is the sixth phase of the agreed list (D87).
- **Checked.** 622 rule tests and the full browser set. *Not checked:* a real iPhone or controller, and how fast the edges should close for a person.

### 2026-12-29 · [PR 220](https://github.com/imperialfox/return-of-the-dodo/pull/220) · A new dodo, and two mends for horde mode
Merged 12:27. Commit `1e0596f`.
- **What.**
  - [PR 212](https://github.com/imperialfox/return-of-the-dodo/pull/212): the dodo is sculpted and feathered like the enemies, with a colour and shape Ivan mixed (D95).
  - [PR 217](https://github.com/imperialfox/return-of-the-dodo/pull/217): a shotgun blast that hit no longer ends a run of hits because one pellet flew past. *Ruled out:* a longer allowance for misses, which would also forgive a real one.
  - [PR 218](https://github.com/imperialfox/return-of-the-dodo/pull/218): horde banners and small messages no longer lie over each other. Design round 24.
- **Checked.** All rule tests and the browser suites for the touched files. The dodo has 58,000 triangles instead of 13,000 and took 3 % longer to draw in a test browser. Not measured on a Mac or an iPhone.

### 2026-12-29 · [PR 216](https://github.com/imperialfox/return-of-the-dodo/pull/216) · Three health bars
Merged 12:04. Commit `f5580f1`. [PR 215](https://github.com/imperialfox/return-of-the-dodo/pull/215): health can be shown as a tail feather, a very long dodo or a quiet bar (D96). Checked with mouse, touch and controller, and with old saves and settings.

### 2026-12-29 · [PR 214](https://github.com/imperialfox/return-of-the-dodo/pull/214) · A roll that is felt, horde crawlers and streaks, old guns, and cloth
Merged 11:53. Commit `890c272`.
- **What.**
  - [PR 213](https://github.com/imperialfox/return-of-the-dodo/pull/213): all six guns remodelled close to real old ones (D94).
  - [PR 211](https://github.com/imperialfox/return-of-the-dodo/pull/211): horde mode gets crawlers, bonuses for hits and kills in a row, and a darker mill while a boss lives (D66).
  - [PR 209](https://github.com/imperialfox/return-of-the-dodo/pull/209): a roll in the last moment before a hit is felt, heard and seen. The edges go faintly red while the dodo bleeds, with a switch.
  - [PR 210](https://github.com/imperialfox/return-of-the-dodo/pull/210): cloth has a weave and no longer shines. Leather has a soft sheen and buttons still shine.
- **Why.** All asked for by Ivan. The roll gives a sign and no reward: Claude suggested giving the wind back, and Ivan has not decided.
- **Ruled out.** Pictures of cloth, because a rule costs no loading and follows any coat. Threads twice as thick, which looked like corduroy.
- **Checked.** All rule tests and the full browser set. *Not checked:* how it feels to a person, and a crowd of armed staff on a real machine.

### 2026-12-29 · [PR 208](https://github.com/imperialfox/return-of-the-dodo/pull/208) · The Ship's Log, rounds in the hotbar, and wings before a roll
Merged 11:37. Commit `ba3f9d9`.
- **What.**
  - [PR 205](https://github.com/imperialfox/return-of-the-dodo/pull/205): a page in the game that says what is new (D97).
  - [PR 206](https://github.com/imperialfox/return-of-the-dodo/pull/206): the first two places of the hotbar show each gun's rounds, and the gun panel is gone (D96).
  - [PR 207](https://github.com/imperialfox/return-of-the-dodo/pull/207): a roll opens with one beat of the wings, and to the side with one wing. *Ruled out:* a pause before the dash, which would make it slower to answer.
- **Why.** All asked for by Ivan.
- **Checked.** All rule tests and the suites for the touched files. *Not checked:* a real controller or iPhone.

### 2026-12-29 · [PR 204](https://github.com/imperialfox/return-of-the-dodo/pull/204) · Horde mode rebalanced, clearer hits, and crowds that push
Merged 11:27. Commit `407b672`.
- **What.**
  - [PR 203](https://github.com/imperialfox/return-of-the-dodo/pull/203): horde mode after Ivan's morning of play: a syrup boiler, tougher hard ones, less money, and a slower pace (D66).
  - [PR 200](https://github.com/imperialfox/return-of-the-dodo/pull/200): a hit enemy glints instead of turning white, and glints red for a lucky hit. A short tick marks a hit. The muzzle flash is bigger and the crosshair fainter.
  - [PR 199](https://github.com/imperialfox/return-of-the-dodo/pull/199): a crowd pushes by weight, bunches at doors, and ripples from a blast (D93).
- **Checked.** 592 rule tests and the full browser set. Scripted nights: money earned fell by 30 %, and the average shift reached went from 7.1 to 6.5. Crowds and the horde changes were measured apart, not together.

### 2026-12-29 · [PR 201](https://github.com/imperialfox/return-of-the-dodo/pull/201) · Smarter enemies, faster loading, and blood in many sizes
Merged 11:16. Commit `0cc0b31`.
- **What.**
  - [PR 199](https://github.com/imperialfox/return-of-the-dodo/pull/199), first part: enemies search hiding places, free themselves when stuck, choose their ground and come from the side (D93).
  - [PR 198](https://github.com/imperialfox/return-of-the-dodo/pull/198): helpers build models beside the main program while the game loads.
  - [PR 200](https://github.com/imperialfox/return-of-the-dodo/pull/200), first part: pools of blood in many sizes, which Ivan asked for while playing.
- **What came of the loading.** A test page on Ivan's Mac showed that part taking half as long. In real play the gain did not show: the first picture came after 3.0 to 4.1 seconds, as before. [PR 224](https://github.com/imperialfox/return-of-the-dodo/pull/224) calls the helpers sooner.
- **Ruled out after measuring.** Finding paths in a helper, lighter textures and reusing objects, which gained nothing worth having.
- **Checked.** 583 rule tests and the full browser set.

### 2026-12-29 · [PR 202](https://github.com/imperialfox/return-of-the-dodo/pull/202) · The lesson leaves the real game's shopping alone
Merged 11:11. Commit `e804577`. Bug round. Buying something in the first trip taken again changed what the trader's "Same again" button buys in the real game. The lesson no longer reads or writes that list. *Ruled out:* giving the list back at the end, because closing the page halfway would still lose it.

### 2026-12-29 · [PR 197](https://github.com/imperialfox/return-of-the-dodo/pull/197) · The scanner counts the places you have been to
Merged 10:59. Commit `cd95c3b`. The line on the map said "SCAN 71% COMPLETE" for good. It now counts the named places seen on this trip. Ivan had asked for improvements to the scanner whenever there is occasion.

### 2026-12-29 · [PR 196](https://github.com/imperialfox/return-of-the-dodo/pull/196) · Rings on the water and soft reflections
Merged 10:59. Commit `e6a159c`. [PR 195](https://github.com/imperialfox/return-of-the-dodo/pull/195): whoever wades leaves rings, sand dries slowly behind a wave, and lamps and gunfire show in puddles. The fourth phase of D87. An animal out of sight sends no rings, because they would give it away. Not measured on the Mac or an iPhone.

### 2026-12-29 · [PR 194](https://github.com/imperialfox/return-of-the-dodo/pull/194) · A map in three styles, silly commands, and a mood for each place
Merged 10:49. Commit `9059797`.
- **What.**
  - [PR 191](https://github.com/imperialfox/return-of-the-dodo/pull/191): the island map as a ship's scanner, a painting or the Company's survey (D90).
  - [PR 192](https://github.com/imperialfox/return-of-the-dodo/pull/192): the Wrecked Ship and the Mangrove Swamp are named at the hatch with a padlock (D91).
  - [PR 190](https://github.com/imperialfox/return-of-the-dodo/pull/190): commands for friends, staged fights, being somebody else, and twelve silly ones, in the test room only (D81).
  - [PR 189](https://github.com/imperialfox/return-of-the-dodo/pull/189): each place has its own colour of light, rooms have soft shade, and dust shows in the sun. *Ruled out:* a greener forest, which turned the red road grey.
- **Checked.** 568 rule tests and the full browser set. Two suites failed: one found the new places too small to tap on a phone, and the other was out of date itself. Both were mended and pass.

### 2026-12-29 · [PR 193](https://github.com/imperialfox/return-of-the-dodo/pull/193) · Messages stay clear of the way out
Merged 10:38. Commit `38b06da`. Design round. On a phone, messages lay over the countdown while the dodo was leaving. It now has a fixed place below them.

### 2026-12-29 · [PR 188](https://github.com/imperialfox/return-of-the-dodo/pull/188) · A guided first trip, saves that move, music that follows danger, and the Steam Deck
Merged 10:28. Commit `59f8119`.
- **What.**
  - [PR 177](https://github.com/imperialfox/return-of-the-dodo/pull/177): a guided first trip for new players (D89).
  - [PR 174](https://github.com/imperialfox/return-of-the-dodo/pull/174): moving a save by QR code or a typed one (D88).
  - [PR 172](https://github.com/imperialfox/return-of-the-dodo/pull/172): music that builds and settles with the danger the dodo has noticed. Before, a fight anywhere on the island turned the fight music on and gave enemies away. Ivan found the first sample too abrupt, so it now settles over about 20 seconds.
  - [PR 179](https://github.com/imperialfox/return-of-the-dodo/pull/179): pictures drawn small are sharpened, and a level chosen by hand eases in a busy fight. *Ruled out:* the enlarging half of the same method, because drawing more dots in that time looks better.
  - [PR 180](https://github.com/imperialfox/return-of-the-dodo/pull/180): a level for the Steam Deck, a limit on pictures a second, and its button names. 45 a second and not 60, because its screen shows 90.
  - [PR 182](https://github.com/imperialfox/return-of-the-dodo/pull/182): footprints wear away, and rain and waves take them. With PvP on, other players leave none, because a trail would give them away.
  - [PR 185](https://github.com/imperialfox/return-of-the-dodo/pull/185): wiki update.
- **Checked.** 556 rule tests and one full browser set. Four parts failed through two out-of-date tests, which were mended and pass; there was no second full run. *Not checked:* a real iPhone, a real Steam Deck, or scanning the code from the real page.

### 2026-12-29 · [PR 187](https://github.com/imperialfox/return-of-the-dodo/pull/187) · Each gun kicks like itself
Merged 10:14. Commit `e439661`. Bug round. Since PR 175 every gun shook the controller like a different one, because the rules count guns from 1 and the rumble's table from 0. Its tests had the same mistake and so agreed. *Ruled out:* changing the number itself, because sounds and shared trips read it too.

### 2026-12-29 · [PR 186](https://github.com/imperialfox/return-of-the-dodo/pull/186) · Messages off the test room's tabs
Merged 10:15. Commit `b54111c`. Design round. On a phone a message lay over two tabs. With a controller, the buttons for placing things were named in plain words and are now drawn as buttons.

### 2026-12-29 · [PR 184](https://github.com/imperialfox/return-of-the-dodo/pull/184) · Shorter test runs, and lamplight at dusk
Merged 10:11. Commit `37efdcb`.
- **What.** [PR 181](https://github.com/imperialfox/return-of-the-dodo/pull/181): tests draw fewer pictures, and a feature takes at most four of GitHub's machines (D80). [PR 176](https://github.com/imperialfox/return-of-the-dodo/pull/176): houses with a lamp glow from their windows at dusk. The glow never depends on who is inside.
- **Why.** Eight pull requests had shared twenty machines, and the full run for PR 175 had to queue.

### 2026-12-29 · [PR 183](https://github.com/imperialfox/return-of-the-dodo/pull/183) · Changelog update
Merged 10:02. Commit `05d4670`.

### 2026-12-29 · [PR 175](https://github.com/imperialfox/return-of-the-dodo/pull/175) · Hearing enemies, a new rumble, a bigger test room, and difficulty tweaks
Merged 09:59. Commit `3c8791c`. Joins five pieces of work, so that they need one full test run instead of five.
- **What.**
  - [PR 170](https://github.com/imperialfox/return-of-the-dodo/pull/170): enemies out of sight can be heard, with direction, walls, echoes and a tread for each kind (D85).
  - [PR 169](https://github.com/imperialfox/return-of-the-dodo/pull/169): the controller rumble rebuilt, with Off, Low, Medium and High (D85).
  - [PR 167](https://github.com/imperialfox/return-of-the-dodo/pull/167): 15 test room upgrades, among them undo, a shooting range, rooms of your own and challenges, and the second half of the command line (D81). It also puts the search box on the page in the stash and at the trader. It had never been there: its test switched the box on by itself and so did not notice.
  - [PR 171](https://github.com/imperialfox/return-of-the-dodo/pull/171): four tweaks on top of the difficulty (D86). Save version 15.
  - [PR 168](https://github.com/imperialfox/return-of-the-dodo/pull/168): an icon with today's dodo. The old one was a flat bird from before the dodo was modelled. Safari still shows Claude's icon for the private link, because that page is not the game's own.
- **Why.** Ivan asked for each of them.
- **Ruled out.** For the hearing, the browser's own 3D sound, which differs between browsers and is weak at front and back. For the icon, a public address, which Ivan has not agreed to.
- **Checked.** 535 rule tests and the full browser set. One suite failed through a mistake in the test, and passes since that was mended. *Not checked:* a real controller, a real iPhone, headphones.

### 2026-12-29 · [PR 178](https://github.com/imperialfox/return-of-the-dodo/pull/178) · The command key drawn as a key
Merged 09:57. Commit `1204679`. Design round over everything since PR 166. In the test room's hint the `/` ran into the sentence. It now stands on a key cap like every other key.

### 2026-12-29 · [PR 173](https://github.com/imperialfox/return-of-the-dodo/pull/173) · Saver draws 60 pictures a second on every screen
Merged 09:40. Commit `0a09cbd`. Bug round.
- **What.** On screens that show 75, 90, 100 or 144 pictures a second, Saver drew 45, 50 or 72. It now keeps the time the next picture is due.
- **Ruled out.** Drawing every picture on screens under 120, because Saver is there to keep a device cool. A little slack in the time, because it put longer gaps into screens of 120, which were fine.
- **Checked.** A new test with made-up screens of seven speeds, which fails without the fix. Not tried on a real screen of 90.

### 2026-12-29 · [PR 165](https://github.com/imperialfox/return-of-the-dodo/pull/165) · Graphics levels, command line, sea and wildlife, worn enemies, more zoom
Merged 09:29. Commit `287939f`. Joins five pieces of work that touch the same files.
- **What.**
  - [PR 163](https://github.com/imperialfox/return-of-the-dodo/pull/163): six graphics levels from Saver to Max, a "Scenery amount" slider, and soft shadows worked out twice as fast (D82).
  - [PR 155](https://github.com/imperialfox/return-of-the-dodo/pull/155): better trees, a living sea, weathered houses, washing lines, footprints, puddles and small wildlife (D79).
  - [PR 159](https://github.com/imperialfox/return-of-the-dodo/pull/159): the first half of the command line (D81).
  - [PR 161](https://github.com/imperialfox/return-of-the-dodo/pull/161): four states of wear for every enemy, hats that can be shot off, and rain that soaks (D83).
  - [PR 162](https://github.com/imperialfox/return-of-the-dodo/pull/162): zoom much closer and further, and a slider for the darkness out of sight (D84).
- **Checked.** The full browser set. On Ivan's M1 Pro the levels' build took 5.5 ms a picture in the mill instead of 10.8, and the scenery added 0 to 5 %. The joined build was not measured there, and nothing was measured on an iPhone. In a browser that draws without a graphics card it is a third slower than before, and it was let through on the Mac's figures.

### 2026-12-29 · [PR 166](https://github.com/imperialfox/return-of-the-dodo/pull/166) · Engine marks no longer cover place names
Merged 08:14. Commit `6649086`. Design round 20. On a phone the engine marks on the map lay over two names, and the words by an arrow ran in under the list of ways out. A sentence on the Limelight that a merge had moved to the wrong place in the wiki is back.

### 2026-12-29 · [PR 164](https://github.com/imperialfox/return-of-the-dodo/pull/164) · Tests wait as long for a reload as for the first load
Merged 08:05. Commit `61000f0`. One suite had failed once and then passed. Reloading took 4 seconds alone and up to 26 on a busy machine, close to the limit of 30, which is now 90. That this was the cause is likely, not proven.

### 2026-12-29 · [PR 160](https://github.com/imperialfox/return-of-the-dodo/pull/160) · New light, new ground and plants, and all nine enemies redrawn
Merged 07:53. Commit `02d5ebd`. Joins four pieces of work that touch the same shader and scene.
- **What.**
  - [PR 157](https://github.com/imperialfox/return-of-the-dodo/pull/157): soft shadows, sunbeams in rooms, oil lamps, and a sun that moves (D79). Also a smaller circle of light round the dodo, with a slider (D84).
  - [PR 155](https://github.com/imperialfox/return-of-the-dodo/pull/155), first part: painted ground, undergrowth and fuller trees (D79).
  - [PR 158](https://github.com/imperialfox/return-of-the-dodo/pull/158): all nine enemies redrawn with calm faces (D77).
  - [PR 154](https://github.com/imperialfox/return-of-the-dodo/pull/154): wiki and changelog update.
- **Ruled out.** Sunbeams out of doors, which greyed the whole island. Beams through every crack, which shimmered. Shadows cast by lamps, too dear for a phone. Enemies with a third less detail, which lost the Clerk's badge.
- **Checked.** The full browser set. Speed on a Mac or an iPhone was not measured before it went in; PR 163 then won much of it back on the Mac.

### 2026-12-29 · [PR 156](https://github.com/imperialfox/return-of-the-dodo/pull/156) · Only the tests a change needs, on GitHub's machines
Merged 07:31. Commit `9735362`.
- **What.** Each pull request runs the browser suites that cover the files it touches, spread over several of GitHub's machines. The full set runs once, on the joined game, and takes under 6 minutes instead of 13.
- **Why.** Ivan asked to stop tests holding work back. See D80.
- **Ruled out.** Skipping the full set before a page update, because it has caught real faults. More suites at once on one machine, because the two-player ones then fail falsely.

### 2026-12-29 · [PR 153](https://github.com/imperialfox/return-of-the-dodo/pull/153) · Changelog update
Merged 04:00. Commit `47fae40`.

### 2026-12-29 · [PR 152](https://github.com/imperialfox/return-of-the-dodo/pull/152) · A reload never leaves less in the gun
Merged 01:41. Commit `94e96c6`. Twenty-third bug round.
- **What.** With only a round or two of another kind in the pockets, a reload emptied the gun to load them. It is now refused, with a word. The dodo also showed two shells going in when the pockets held one.
- **Ruled out.** Mixing kinds of round in one gun, because a gun holds one kind. Changing kind on purpose still works, since that is a choice.
- **Checked.** 452 rule, app, picture and robot tests, every browser suite on two islands, one of them with the fixes in.

### 2026-12-29 · [PR 151](https://github.com/imperialfox/return-of-the-dodo/pull/151) · The Limelight's line goes out for a reload
Merged 01:19. Commit `b8b26bd`. Design round. Reloading now tips the gun away, so the green line hung in the air beside it. It comes back when the gun is ready. *Not checked:* a real iPhone or controller.

### 2026-12-29 · [PR 150](https://github.com/imperialfox/return-of-the-dodo/pull/150) · Wiki update
Merged 01:08. Commit `ed1d5bf`. Blood and bullet holes, quick streaks, reloading, and the warnings in horde mode ([PR 149](https://github.com/imperialfox/return-of-the-dodo/pull/149)).

### 2026-12-29 · [PR 148](https://github.com/imperialfox/return-of-the-dodo/pull/148) · Changelog update
Merged 01:01. Commit `5c19d6b`.

### 2026-12-29 · [PR 147](https://github.com/imperialfox/return-of-the-dodo/pull/147) · A crowd drawn as cheaply as one animal
Merged 00:55. Commit `18acf66`.
- **What.** All things of one kind are drawn together. A mill with 28 staff went from 163 runs of drawing to 37, before shadows.
- **Why.** Ivan's recordings from the evening hold a steady 60 on the Mac. The one uneven moment came with 508 draw calls in a picture. That this matters more on the iPhone is a guess, not a measurement.
- **Ruled out.** Sorting in the renderer, because the renderer is meant to decide nothing.
- **Checked.** 119 of 119 before and after pictures the same, 445 rule tests, 59 browser runs. Not measured on a Mac or an iPhone.

### 2026-12-29 · [PR 146](https://github.com/imperialfox/return-of-the-dodo/pull/146) · Reloads done with two wings
Merged 00:47. Commit `f707a5a`.
- **What.** Every gun is loaded by hand, each in its own way: magazines come out and go in, the shotgun breaks open, the rifle and revolver take their rounds one by one.
- **Why.** Asked for by Ivan, and kept for when the list of features was done. See D76.
- **Checked.** 448 rule, app and picture tests, 37 browser runs, reloads looked at frame by frame. Not checked: how it feels to a person at full speed.

### 2026-12-29 · [PR 145](https://github.com/imperialfox/return-of-the-dodo/pull/145) · Doors keep no bullet holes, and two false alarms
Merged 00:22. Commit `f48f715`. Twenty-second bug round.
- **What.** Holes shot in a locked door no longer hang in the air once it opens. The wiki no longer says the Limelight can be found on trips. A place by the mill where robots seemed stuck was a fault in how they were watched, not in the map.
- **Ruled out.** Taking holes away when a door opens. Blood already leaves doors alone, and both should follow one rule.
- **Checked.** 442 tests, browser suites on two islands. The duel test failed once and then passed seven times; the cause is not known.

### 2026-12-29 · [PR 144](https://github.com/imperialfox/return-of-the-dodo/pull/144) · What a hand can do is written where nothing lies over it
Merged 00:14. Commit `37f6ec6`. Design round over PRs 120 to 142.
- **What.** On a phone, two labels lay over the hotbar or under the name of a place. They now move out of the way. Three documents still said there are three ways out everywhere; the highlands have four.
- **Checked.** 443 tests. Not tried on a real iPhone.

### 2026-12-29 · [PR 143](https://github.com/imperialfox/return-of-the-dodo/pull/143) · Enemies with a backbone
Merged 00:03. Commit `0764808`.
- **What.** The body of every enemy bends, leans and twists as it moves ([PR 142](https://github.com/imperialfox/return-of-the-dodo/pull/142), D75). Looks only.
- **Checked.** 443 tests, 48 browser runs, and only the nine enemies changed in the before and after pictures. Not checked: how it looks to a person, and speed on real devices.

### 2026-12-28 · [PR 141](https://github.com/imperialfox/return-of-the-dodo/pull/141) · Horde round three, the rest of the shooting, and things to fidget with
Merged 23:38. Commit `01dc1af`.
- **What.** Three pieces of work, tested together:
  - [PR 139](https://github.com/imperialfox/return-of-the-dodo/pull/139), horde mode: solid crowds, narrow rooms, sticky tins, eggs that show where they are, four touches of suspense, a laser sight called the Limelight, and a longer end to a night (D66).
  - [PR 127](https://github.com/imperialfox/return-of-the-dodo/pull/127), shooting: the killed are thrown back, a rifle round goes through up to three, each reload is heard step by step, bullet holes, birds that leave the trees, and shots that echo outside (D71).
  - [PR 136](https://github.com/imperialfox/return-of-the-dodo/pull/136): a twirl, a burst out of a roll, kills in a row, pick-ups that sound like what they are, and rupees that spin (D74).
- **Why.** Ivan asked for or agreed to all three.
- **A night carries on.** One saved by the build before this resumes, and anybody standing where a wall is now is moved to the nearest free spot.
- **Checked.** 440 tests, 134 browser runs, 3,840 robot raids without a crash. Not checked: the sounds by ear, a real controller or iPhone, and whether horde mode is now the right difficulty for a person.

### 2026-12-28 · [PR 140](https://github.com/imperialfox/return-of-the-dodo/pull/140) · Shared trips with traps load again
Merged 23:24. Commit `a6a2a4b`.
- **What.** A shared trip with a friend's boobytrap out could not be loaded after the page was closed, so an older save was used. Also: traps could be taken up through a window, blood on a locked door stayed in the air, and a controller rattled while the mouse was firing.
- **Ruled out.** Letting others' traps into a save, because whoever goes back from a save goes back alone.
- **Checked.** All tests, every browser suite on two islands. The first fault was on the page from 23:06 to 23:39.

### 2026-12-28 · [PR 138](https://github.com/imperialfox/return-of-the-dodo/pull/138) · The shared raid test finds its way out of horde mode
Merged 22:43. Commit `bd67f4b`. Only a test. It had failed now and then because its random hands wandered into horde mode and waited there. That was the failure noted as unexplained in [PR 134](https://github.com/imperialfox/return-of-the-dodo/pull/134) and [PR 137](https://github.com/imperialfox/return-of-the-dodo/pull/137). *Ruled out:* a slow machine as the cause.

### 2026-12-28 · [PR 137](https://github.com/imperialfox/return-of-the-dodo/pull/137) · Clothes, barrels, rain, a Nest hut, gun effects, blood, and horde round two
Merged 22:37. Commit `9c7d6b2`.
- **What.** Eight pull requests in one build:
  - [PR 120](https://github.com/imperialfox/return-of-the-dodo/pull/120): seven outfits and a looking-glass. Four are for sale and three are earned (D69). Saves become version 14.
  - [PR 121](https://github.com/imperialfox/return-of-the-dodo/pull/121): powder barrels, boobytraps, and an engine on each island that opens something (D69).
  - [PR 125](https://github.com/imperialfox/return-of-the-dodo/pull/125): rain that falls, lands and splashes, frogs after it, and thunder far off.
  - [PR 126](https://github.com/imperialfox/return-of-the-dodo/pull/126): the Nest starts as bare earth and becomes a hut (D70).
  - [PR 127](https://github.com/imperialfox/return-of-the-dodo/pull/127), first piece: a flame, light, kick and spent cases for each gun, and stronger rumble (D71).
  - [PR 129](https://github.com/imperialfox/return-of-the-dodo/pull/129): blood where hits land, and pools that spread (D72).
  - [PR 131](https://github.com/imperialfox/return-of-the-dodo/pull/131): the second round of horde mode (D66).
  - [PR 133](https://github.com/imperialfox/return-of-the-dodo/pull/133): the wiki explains the turned view and more.
- **Why together.** They touch the same files, so testing them one by one would have proved little about the build people play.
- **Why the rain.** Ivan said the old rain was not that good and suggested instancing, then picked frogs and distant thunder. The old streaks were thrown at new places in every picture, so nothing was ever seen to fall. *Ruled out for now:* puddles and swaying palms.
- **Checked.** 407 rule tests, 131 browser runs and 24 again after the last changes, 3,840 robot raids. Not checked: a real iPhone or controller. A cyclone picture takes 8 % longer in a browser that draws in software.

### 2026-12-28 · [PR 135](https://github.com/imperialfox/return-of-the-dodo/pull/135) · Small jobs on a phone leave the dodo in sight
Merged 22:10. Commit `d73beb1`. Design round. The three jobs took most of a phone's width; they now keep to their half.

### 2026-12-28 · [PR 134](https://github.com/imperialfox/return-of-the-dodo/pull/134) · A shared raid test that says why it failed
Merged 22:06. Commit `3582acc`. Only a test and the bug list.

### 2026-12-28 · [PR 132](https://github.com/imperialfox/return-of-the-dodo/pull/132) · Changelog update
Merged 22:02. Commit `02e1d96`.

### 2026-12-28 · [PR 130](https://github.com/imperialfox/return-of-the-dodo/pull/130) · A horde night outlives the page, and cane that parts
Merged 21:46. Commit `21bbfbc`.
- **What.** A night in horde mode is written down every 8 seconds and can be carried on after the page shuts or updates. Cane, grass and bushes lean aside and swing back ([PR 123](https://github.com/imperialfox/return-of-the-dodo/pull/123)).
- **Why.** The page is updated several times a day, and a horde night was lost each time. Ivan asked for grass that moves away and springs back.
- **Ruled out.** Keeping the night in the player's save. For the plants, a trail drawn into a texture, which would cost the graphics card on every leaf.
- **How it stays fair.** An animal the player cannot see moves no leaves, and hiding works as before.
- **Checked.** At least 366 rule and app tests, 120 browser runs. Not checked: a real iPhone, and a reload on the hosted page.

### 2026-12-28 · [PR 128](https://github.com/imperialfox/return-of-the-dodo/pull/128) · A thing is found once, and a shift counts when finished
Merged 21:40. Commit `b987fbe`.
- **What.** Taking something out of a crate and putting it back no longer counts as finding it again. Dying on the tenth shift no longer counts as winning.
- **Why.** A small job pays for finds, so one tin could have earned it. Wins already written down stay, because nobody should lose one.
- **Checked.** 359 rule and app tests, random input inside horde mode, every browser suite.

### 2026-12-28 · [PR 124](https://github.com/imperialfox/return-of-the-dodo/pull/124) · No looting through walls and windows
Merged 21:25. Commit `de7b65c`.
- **What.** Containers, stations, locked doors, things on the ground and helping up a friend all need a clear way to them.
- **Why.** Ivan saw that a drawer could be emptied from outside the window. The old check passed over anything as low as a window sill. The new test found 182 such ways on the coast and 130 in the highlands.
- **Ruled out.** Shortening the old check's allowance, which would have put tall lockers out of reach.
- **Checked.** 372 tests, and everything can still be reached from somewhere. Shooting and seeing through windows are unchanged.

### 2026-12-28 · [PR 122](https://github.com/imperialfox/return-of-the-dodo/pull/122) · A card for whatever the mouse rests on
Merged 21:16. Commit `eedce63`.
- **What.** Rest the mouse on an item and a card says what it is, its figures, who wants it and what it sells for ([PR 118](https://github.com/imperialfox/return-of-the-dodo/pull/118)).
- **Why.** Asked for by Ivan. See D68.
- **Checked.** 358 rule and app tests, 50 browser runs.

### 2026-12-28 · [PR 119](https://github.com/imperialfox/return-of-the-dodo/pull/119) · Horde mode, small jobs, and room for more
Merged 21:05. Commit `b97ea37`.
- **What.** Horde mode ([PR 115](https://github.com/imperialfox/return-of-the-dodo/pull/115), D66), and Madame Rale's small jobs ([PR 116](https://github.com/imperialfox/return-of-the-dodo/pull/116), D67). There is room for more models and item pictures. Saves become version 13.
- **Why.** Ivan asked for the first and picked the second from a list. The numbers for models were running out while four features were being built.
- **Checked.** 356 rule and app tests, 120 browser runs, 3,840 robot raids. The four-player test failed once in five runs and the cause was not caught. Not checked: whether either is fair to a person.

### 2026-12-28 · [PR 117](https://github.com/imperialfox/return-of-the-dodo/pull/117) · The picture softens all the way before giving up
Merged 20:44. Commit `afbaafd`.
- **What.** On Automatic, the game tries every step down in picture quality before it decides that softening does not help.
- **Why.** Ivan's iPhone ran at 45 to 50 pictures a second in raids. The middle steps gain nothing there, so it stopped too soon; the plainest step gives 57 to 60.
- **The price.** A softer picture on that phone, and about ten soft seconds now and then on a phone held back by its power saving.
- **Not checked.** A real iPhone.

### 2026-12-28 · [PR 114](https://github.com/imperialfox/return-of-the-dodo/pull/114) · Rain on the whole of the turned picture
Merged 20:25. Commit `830956a`. With the camera turned, one corner of a wide picture stayed nearly dry in a storm. *Ruled out:* raining on a bigger area, which costs more for the same picture.

### 2026-12-28 · [PR 113](https://github.com/imperialfox/return-of-the-dodo/pull/113) · The Nest's words agree with what is seen
Merged 20:14. Commit `bc47fea`.
- **What.** Messages no longer cover a button by touch, trips in borrowed gear stop listing errands that cannot be done on them, and two hints no longer name a compass direction, which the turned camera had made hard to follow.

### 2026-12-28 · [PR 112](https://github.com/imperialfox/return-of-the-dodo/pull/112) · The turned camera, with better light
Merged 20:04. Commit `e295524`.
- **What.** The view is turned 34 degrees and sits lower ([PR 110](https://github.com/imperialfox/return-of-the-dodo/pull/110), D65). Up is still up the screen. Maps are turned to match and carry a small N. Treetops, walls and roofs open round the dodo and round animals it can already see.
- **Why.** Ivan tried three views side by side and chose this one.
- **Ruled out.** Turning the buildings, which would move every place in saves and recordings; a switch between views, for now, because every picture would have to be kept right twice.
- **Checked.** 331 rule and app tests, 112 browser runs, 114 before and after pictures looked at. Not checked: a real Mac, iPhone or controller. Thick woods take 13 % longer in a browser that draws in software.

### 2026-12-28 · [PR 111](https://github.com/imperialfox/return-of-the-dodo/pull/111) · The second launch, and smoother rolls
Merged 19:38. Commit `32ac47d`.
- **What.** The ship needs its Pendulum, which the Chief Bailiff wears as a watch, and another gearbox. Then a family of three comes home ([PR 107](https://github.com/imperialfox/return-of-the-dodo/pull/107), D50). Rolls no longer jump, and paid insurance survives a reload during a trip ([PR 109](https://github.com/imperialfox/return-of-the-dodo/pull/109), merged 19:21). Saves become version 12.
- **Why.** The next step of the story Ivan described. An existing boss holds the part, so there is no new fight to balance.
- **Ruled out.** A new hull, as the draft had it, because the first launch already shows it whole. For the rolls, a longer blend of the whole body, which would make them start late.
- **Checked.** 328 rule and app tests, 112 browser runs before the rolls came in and 35 after. Nobody has played the second launch by hand.

### 2026-12-28 · [PR 108](https://github.com/imperialfox/return-of-the-dodo/pull/108) · Wiki update, and a test that checked nothing
Merged 19:15. Commit `34468b4`.
- **What.** The wiki explains running out of wind, borrowed gear and insurance ([PR 105](https://github.com/imperialfox/return-of-the-dodo/pull/105)). `tests/faults.cjs` now fails when it is given a name that fits no case.
- **Why.** The build thread had been giving that suite a folder where it expects a name. It checked nothing and said that all had passed. That is how the stash fault below reached the page. **Release notes before this one that list `faults` as passed are wrong on that point.**

### 2026-12-28 · [PR 106](https://github.com/imperialfox/return-of-the-dodo/pull/106) · The stash scrolls again
Merged 19:06. Commit `955bdb9`.
- **What.** Since PR 99 nothing below the stash's fourth row could be reached on a phone. Nothing was lost.
- **Why it happened.** The pockets are drawn beside the stash by the same code. They always fit, and so sent the shared scroll back to the top in every picture.

### 2026-12-28 · [PR 104](https://github.com/imperialfox/return-of-the-dodo/pull/104) · Changelog update
Merged 19:01. Commit `9c7fd41`.

### 2026-12-28 · [PR 103](https://github.com/imperialfox/return-of-the-dodo/pull/103) · Lost property, a free trip in borrowed gear
Merged 18:51. Commit `b7d1006`.
- **What.** Go out in a random gun, rounds, a bandage and a bag, with nothing of your own at risk. What comes back is kept. Saves become version 11. This is the last part of [PR 99](https://github.com/imperialfox/return-of-the-dodo/pull/99).
- **Why.** Last on the list of ideas Ivan agreed to: a way back after losing everything. See D63.
- **Checked.** 318 rule and app tests, 112 browser runs, and 3,840 robot raids with the same results as before. Not checked: whether borrowed gear is too good or too poor for a person.

### 2026-12-28 · [PR 102](https://github.com/imperialfox/return-of-the-dodo/pull/102) · The dodo stays in sight at the workbench
Merged 18:37. Commit `5bf33cc`. Fourteenth design round. Two small fixes on a phone.

### 2026-12-28 · [PR 101](https://github.com/imperialfox/return-of-the-dodo/pull/101) · What things are for, workbench jobs and stash cases
Merged 18:33. Commit `5ed6ea1`.
- **What.** Most of [PR 99](https://github.com/imperialfox/return-of-the-dodo/pull/99): a page saying what any item is for, one press to fill the guns, three cases that pile things deeper, work done while the dodo is out, three things the trader pays more for, a list of ways out, and search in the stash. Saves become version 10.
- **Why.** Two lists of ideas from Escape from Tarkov, which Ivan said yes to. There is only one trader, so "best price" became "what is he short of now".
- **Ruled out.** Selling the cases, because more goods made the trader's rows too small for a thumb. Jobs that finish on any trip: they need 90 seconds outside, or people would go in and out to finish them.
- **Checked.** 311 rule and app tests, 109 browser runs, 3,840 robot raids. Not checked: a real iPhone or controller.

### 2026-12-28 · [PR 100](https://github.com/imperialfox/return-of-the-dodo/pull/100) · A roomier trader on phones
Merged 18:15. Commit `faaea04`.
- **What.** The goods are on two pages with full names, and the shopkeeper and the dodo stay in sight.

### 2026-12-28 · [PR 98](https://github.com/imperialfox/return-of-the-dodo/pull/98) · Kits, flags, insurance, and a page for easier seeing
Merged 18:04. Commit `65d208e`.
- **What.** Carries [PR 96](https://github.com/imperialfox/return-of-the-dodo/pull/96). Things can be marked to keep, whole outfits put on in one press, a flag set down for friends, and worn gear insured. Rupees and scrap are picked up by walking over them. Settings has colours for two kinds of colour blindness, larger small print and softer flashes. Saves become version 9.
- **Why.** The second part of the comforts Ivan asked for. For insurance see D63. Gold and green were nearly one colour to some eyes, and a test now keeps the stand-ins apart.
- **Checked.** 299 rule and app tests, 100 browser runs, 3,840 robot raids. Not checked: people who see colours differently, and whether the price of insurance feels right.

### 2026-12-28 · [PR 97](https://github.com/imperialfox/return-of-the-dodo/pull/97) · LT finds an enemy, and a dodo that moves more smoothly
Merged 17:46. Commit `f7c50b9`.
- **What.** Holding LT turns the aim to the nearest enemy in view ([PR 91](https://github.com/imperialfox/return-of-the-dodo/pull/91), D64). The dodo turns gently, walks in several ways, rolls differently in each direction, and its scarf is cloth ([PR 93](https://github.com/imperialfox/return-of-the-dodo/pull/93)). The line over the hotbar can be read on sand ([PR 95](https://github.com/imperialfox/return-of-the-dodo/pull/95)).
- **Why.** Ivan asked for stronger aim help, and found the dodo "too responsive, like an eagle", without wanting its aim to suffer. So only the drawing is late, and shots still go where the cursor points.
- **Ruled out.** Moving each feather by its own sums, which costs far more than it shows. A springy scarf was tried and dropped because the ends whipped.
- **Not checked.** A real controller, an iPhone, how it feels to a person.

### 2026-12-28 · [PR 94](https://github.com/imperialfox/return-of-the-dodo/pull/94) · A hotbar, five melee weapons, and one Nest for friends
Merged 17:26. Commit `cdb4603`.
- **What.** Nine slots along the bottom ([PR 84](https://github.com/imperialfox/return-of-the-dodo/pull/84), D59). A machete, a cutlass, a baseball bat, an oar and a rum bottle ([PR 87](https://github.com/imperialfox/return-of-the-dodo/pull/87), D60; that one was closed because its work came in here). After a shared trip everyone lands in the same Nest ([PR 92](https://github.com/imperialfox/return-of-the-dodo/pull/92), D61). Saves become version 8.
- **Why.** Ivan asked for all three.
- **Checked.** 271 rule and app tests, 84 browser runs, 3,840 robot raids. Not checked: two real devices, and whether melee feels fair.

### 2026-12-28 · [PR 90](https://github.com/imperialfox/return-of-the-dodo/pull/90) · Leaving by the Culvert, in a sentence
Merged 17:06. Commit `d7b2dd5`. Thirteenth design round. One wording fix; the rest of the new screens followed the rules.

### 2026-12-28 · [PR 88](https://github.com/imperialfox/return-of-the-dodo/pull/88) · Proof of life, a revolver, comparing finds, and shots that land
Merged 17:02. Commit `5925644`.
- **What.** 24 achievements (D62). A sixth gun, the Second Opinion, with a recorded shot ([PR 82](https://github.com/imperialfox/return-of-the-dodo/pull/82)). Guns, armour and bags are compared with what is carried, and an arrow points to a near way out ([PR 83](https://github.com/imperialfox/return-of-the-dodo/pull/83)). Dodos can hurt each other on a shared trip (D57). Saves become version 7.
- **Why the revolver is as it is.** Ivan asked for one with a fitting recording. Claude made it the hard-hitting sidearm, and gave it heavy rounds so that no new kind was needed.
- **Why the comparison leaves things out.** It judges by damage and range. Noise and weight are shown but do not decide, because how much they matter depends on how you play.
- **Joined here:** [PR 77](https://github.com/imperialfox/return-of-the-dodo/pull/77), [PR 82](https://github.com/imperialfox/return-of-the-dodo/pull/82) and [PR 83](https://github.com/imperialfox/return-of-the-dodo/pull/83), tested as one because they touch the same panels.

### 2026-12-28 · [PR 89](https://github.com/imperialfox/return-of-the-dodo/pull/89) · The dodo no longer shakes when out of wind
Merged 16:56. Commit `887ab0c`.
- **What.** Out of wind, the dodo changed between running and walking about 45 times a second. A run now ends at 1 wind and starts again at 20.
- **Why.** Ivan saw the model jitter while running. The fault had been there since the first version.
- **Ruled out.** Smoothing only the picture, because the steps, their noise and how well enemies see the dodo changed too.

### 2026-12-28 · [PR 86](https://github.com/imperialfox/return-of-the-dodo/pull/86) · Aiming after the pockets, old recordings, and two co-op faults
Merged 16:46. Commit `93d5368`. All found by testing. A worn stick could leave aiming dead after a panel shut, and trips recorded before there was food could not be watched.

### 2026-12-28 · [PR 85](https://github.com/imperialfox/return-of-the-dodo/pull/85) · Safari before the first tap
Merged 16:43. Commit `a3898d9`.
- **What.** Safari holds the game to 30 pictures a second until the first tap, and the game took that for a slow device and softened the picture. It now waits for the tap.
- **Why.** Seen in the first recording from an iPhone after PR 79.

### 2026-12-28 · [PR 81](https://github.com/imperialfox/return-of-the-dodo/pull/81) · The shops in see-through pieces
Merged 16:29. Commit `a5dd89a`.
- **What.** Trader, workbench, errands, hatch and ship are laid out round the edge like the pockets, and goods are described before they are bought.
- **Why.** Ivan was asked whether to do it and said yes. See D56.

### 2026-12-28 · [PR 80](https://github.com/imperialfox/return-of-the-dodo/pull/80) · Coming back to a shared raid no longer freezes it
Merged 16:24. Commit `b524342`. Two freezes found by letting pretend players drop out and return at random. Not reported from play.

### 2026-12-28 · [PR 79](https://github.com/imperialfox/return-of-the-dodo/pull/79) · The picture eases down and comes back
Merged 16:22. Commit `098d3da`.
- **What.** Sharpness drops in smaller steps and returns when the game runs well. Everything is drawn once while loading.
- **Why.** After one real drop the picture stayed soft until a reload, and in Safari on the Mac it once gave up softening too early. One freeze of 1.6 seconds in a raid was recorded; its cause is not known, so this may or may not cure it.

### 2026-12-28 · [PR 78](https://github.com/imperialfox/return-of-the-dodo/pull/78) · Every menu is see-through
Merged 16:14. Commit `12ff141`. Twelfth design round. Ivan asked for the look of the new pockets everywhere. See D56. Messages on a phone no longer cover buttons.

### 2026-12-28 · [PR 76](https://github.com/imperialfox/return-of-the-dodo/pull/76) · Walk with the pockets open, food and drink, and a lobby fix
Merged 16:07. Commit `0b5950b`.
- **What.** The dodo keeps walking while the pockets, a search or the map is open, and those panels are see-through pieces at the edge ([PR 70](https://github.com/imperialfox/return-of-the-dodo/pull/70), D56). Tea, coconuts, flatbread and chilli cakes ([PR 71](https://github.com/imperialfox/return-of-the-dodo/pull/71), D58). Two players who wait before setting out no longer drift apart ([PR 73](https://github.com/imperialfox/return-of-the-dodo/pull/73)). More in the wiki ([PR 75](https://github.com/imperialfox/return-of-the-dodo/pull/75)). Saves become version 6.
- **Why.** Ivan asked to move while going through the inventory, for it to be more transparent and broken apart, and said yes to food as a bonus.
- **Ruled out.** Shooting from an open panel, because the pointer is busy choosing. Blur behind the panels, because it costs time in every picture.
- **Checked.** 205 rule and app tests, 71 browser runs. Not checked: an iPhone, a real controller.

### 2026-12-28 · [PR 74](https://github.com/imperialfox/return-of-the-dodo/pull/74) · Changelog update
Merged 16:01. Commit `ea3561d`. Logged PRs 56 to 72 and decisions D52 to D55.

### 2026-12-28 · [PR 72](https://github.com/imperialfox/return-of-the-dodo/pull/72) · The Cartographer, and a locked map room
Merged 15:50. Commit `1d68b28`.
- **What.** A boss for the Ebony Highlands, a rat at the Signal Station who waves flags to call rockets down where the dodo stands. He carries the key to a locked room south of the station. See D55.
- **Joined here, commits whole:** [PR 68](https://github.com/imperialfox/return-of-the-dodo/pull/68), below.
- **Checked.** 196 rule and app tests, 65 browser runs, four players together, and 3,840 robot raids. Robots come home from 54 % of highlands trips and he kills few of them. Not checked: whether he is fun and fair for people, how he sounds, Safari.

### 2026-12-28 · [PR 68](https://github.com/imperialfox/return-of-the-dodo/pull/68) · Unlimited ammo in the test room
Merged 15:50, with PR 72. Commit `1d68b28`.
- **What.** A switch that keeps every gun full, with no reloading and no wear. It is off at every visit and can never be on in a real trip.
- **Why.** Ivan asked for it. Leaving out reloading was Claude's reading, because a long fight would otherwise still stop every few seconds.

### 2026-12-28 · [PR 69](https://github.com/imperialfox/return-of-the-dodo/pull/69) · Staff pass each other in doorways
Merged 15:36. Commit `2ced7d8`.
- **What.** Two animals who meet in a doorway squeeze past each other and no longer push for good. A Tracker that sees the dodo across the river goes round by the bridge, and so do gunners out of range. A loop that could freeze the game now ends.
- **Why.** The robots had seen staff walking on the spot.
- **Ruled out.** Making one of the two wait or turn back, which leaves somebody standing in the doorway.
- **Checked.** 3,840 robot raids before and after: places where staff were stuck fell from 16 to one.

### 2026-12-28 · [PR 65](https://github.com/imperialfox/return-of-the-dodo/pull/65) · The new story, first launch
Merged 15:27, with [PR 67](https://github.com/imperialfox/return-of-the-dodo/pull/67). Commit `8f96582`.
- **What.** Four short pages tell a new dodo how it got here. The wrecked time ship, the Second Clutch, lies in the Nest and takes a patched hull and a borrowed gearbox. Her first launch brings home a hen and her egg, and the hen packs a bandage before every trip. Three new errands. Saves become version 5.
- **Why.** Ivan said yes to this launch only, and wants the story kept easy to change. See D50.
- **Ruled out.** A place for the ship in the save, and new items for her parts. Both are hard to take back, so progress is read from the errands.
- **Checked.** 179 rule tests, and real saves of versions 1 to 4. Not checked: nobody has played it, and what the parts cost is a guess.

### 2026-12-28 · [PR 64](https://github.com/imperialfox/return-of-the-dodo/pull/64) · Zoom in and out
Merged 15:27, with [PR 67](https://github.com/imperialfox/return-of-the-dodo/pull/67). Commit `8f96582`.
- **What.** The camera moves a little nearer or further, by a pinch, two fingers, the wheel or the controller. The wheel no longer swaps guns.
- **Why.** Ivan asked for it. See D52.
- **Checked.** 55 browser runs. Not tried on a real trackpad, iPhone or controller.

### 2026-12-28 · [PR 61](https://github.com/imperialfox/return-of-the-dodo/pull/61) · Whole trips to watch, kept moments and a balance record
Merged 15:17, with [PR 66](https://github.com/imperialfox/return-of-the-dodo/pull/66). Commit `2e337fb`.
- **What.** The last twelve trips can be watched from start to finish, and eight moments kept to go back to. How each trip ended is noted for judging balance. The test room can jump to any place or boss, set the weather and slow time.
- **Why.** The second half of the play-testing tools Ivan picked. See D53.
- **Not checked.** The real page's database, Safari, a real phone or controller.

### 2026-12-28 · [PR 56](https://github.com/imperialfox/return-of-the-dodo/pull/56) · Smoother friends, a bad connection on purpose, and a relay for four
Merged 15:17, with [PR 66](https://github.com/imperialfox/return-of-the-dodo/pull/66). Commit `2e337fb`.
- **What.** Friends and animals glide to where they belong and no longer jump. A switch on a private page makes the connection bad. Four can play through a relay once it has somewhere to run, and a player who drops out can come back. More dodos meet more staff and find more.
- **Why.** Ivan saw players jitter in the first try on a Mac and an iPhone, asked for the bad connection switch, and wants up to four. See D54.
- **Cause of the jitter.** The game that started first ran ahead of its news and guessed everything, and corrections were drawn at once.
- **Ruled out.** Showing friends a fixed moment late, which is smooth but makes every shot near them look wrong.
- **Checked.** Solo raids play out exactly as before, and four players over the relay on one machine. Not checked: the relay on the internet, Safari.
- **Found since.** Two players who waited more than about six seconds before setting out were each counted as gone, and their raids drifted apart. Tries before 15:56 may have been spoiled by this. The repair is [PR 73](https://github.com/imperialfox/return-of-the-dodo/pull/73).

### 2026-12-28 · [PR 63](https://github.com/imperialfox/return-of-the-dodo/pull/63) · Two highlands lines in the wiki put right
Merged 15:17, with [PR 66](https://github.com/imperialfox/return-of-the-dodo/pull/66). Commit `2e337fb`. The guards at the road bridge and the Ford, after PR 62 moved them.

### 2026-12-28 · [PR 62](https://github.com/imperialfox/return-of-the-dodo/pull/62) · A fairer first half minute in the highlands
Merged 15:05. Commit `116b882`.
- **What.** Staff near the two western starts moved further in or were thinned.
- **Why.** Robots lost 23 % of raids within 30 seconds from those two starts, against 4 to 11 % on the coast. Nobody can learn from a death before they have looked about.
- **Result.** 13 % and 10 %, over 1,920 raids each. As many get home as before, within the margin, so the danger moved and did not go away.
- **Ruled out.** Moving only the macaques: the deaths moved to the tea house, or the bridge guard did the same.

### 2026-12-28 · [PR 60](https://github.com/imperialfox/return-of-the-dodo/pull/60) · The wiki explains Trackers and lost controls
Merged 15:05, with PR 62. Commit `116b882`. How to lose a Tracker, what to do when the controls stop, and 13 more questions for the search.

### 2026-12-28 · [PR 59](https://github.com/imperialfox/return-of-the-dodo/pull/59) · Changelog update
Merged 14:55. Commit `4bf94b0`. Logged PRs 42 to 58 and decisions D44 to D51.

### 2026-12-28 · [PR 58](https://github.com/imperialfox/return-of-the-dodo/pull/58) · The Tracker, and four changes joined with it
Merged 14:52. Commit `a1274eb`.
- **What.** A mongoose that hunts by smell, only in the Ebony Highlands. It follows where the dodo has walked, crouches, and leaps. See D49. The planks of the bridges and the jetty no longer flicker.
- **Joined here, commits whole:** [PR 49](https://github.com/imperialfox/return-of-the-dodo/pull/49), [PR 50](https://github.com/imperialfox/return-of-the-dodo/pull/50), [PR 51](https://github.com/imperialfox/return-of-the-dodo/pull/51) and [PR 52](https://github.com/imperialfox/return-of-the-dodo/pull/52), below.
- **Settled in joining.** Two threads had each taken the twentieth place in the list of keys. Steady was already on the page and kept it; "That felt wrong" is the twenty-first.
- **Checked.** 173 rule and app tests and 52 browser runs. Not checked: whether the Tracker is fair for a person, how it sounds, and the robots against it.

### 2026-12-28 · [PR 52](https://github.com/imperialfox/return-of-the-dodo/pull/52) · Reports, play-back and a live readout
Merged 14:52, with PR 58. Commit `a1274eb`.
- **What.** A "That felt wrong" button keeps the last half minute or so with a note. A crash keeps the same by itself. Reports can be played back exactly. Settings has a live readout of frame rate and controls.
- **Why.** Ivan picked these three from a list Claude offered, after losing control of the game on a Mac in a way nobody could reproduce. See D46.
- **Not checked.** The real page's database, Safari, a real phone or controller.

### 2026-12-28 · [PR 51](https://github.com/imperialfox/return-of-the-dodo/pull/51) · A new look for the dodo
Merged 14:52, with PR 58. Commit `a1274eb`.
- **What.** Layered feathers, bigger eyes that blink, a dark hooked beak, and a tail, crest and scarf that swing. The gun is larger and carried beside the beak, and worn gear shows from above.
- **Why.** Ivan looks at the dodo all the time and asked for it to impress quickly. From the play camera it was a plain grey ball with its eyes and gun hidden. See D48.
- **Ruled out.** Moving the real line of fire to the gun, because it would change aiming.
- **Checked.** 20 browser suites and pictures from the play camera. It costs about 1.5 % more to draw in a test browser; not measured on the Mac.

### 2026-12-28 · [PR 50](https://github.com/imperialfox/return-of-the-dodo/pull/50) · Robot playtesters
Merged 14:52, with PR 58. Commit `a1274eb`.
- **What.** Robot dodos that shop, raid and write down where they die, get stuck or come home poor: 3,840 raids in about a minute. The game itself does not change.
- **Why.** Ivan asked for them, from the same list. See D47.
- **Found.** No crash and no raid without an end. Staff and robots got stuck at the jetty and the bridges, which PR 57 then mended.

### 2026-12-28 · [PR 49](https://github.com/imperialfox/return-of-the-dodo/pull/49) · Recording tells time away from slow pictures
Merged 14:52, with PR 58. Commit `a1274eb`.
- **What.** A wait of over five seconds counts as time away and no longer as one slow picture. The recording also says which device is in use.
- **Why.** In the first two recordings from Ivan's play, one 72-second stop dragged a steady 60 pictures a second down to 22.5, and two minutes without a key could not be explained.

### 2026-12-28 · [PR 57](https://github.com/imperialfox/return-of-the-dodo/pull/57) · The controller in use is heard, and slivers of water let go
Merged 14:44. Commit `07f5389`.
- **What.** The game listened to the first controller listed, even when that was an old one. It now hears the one last touched, and pauses if it drops out. The dodo and the staff no longer get caught on strips of water a few centimetres wide.
- **Why.** Two more ways to lose control, found while following up Ivan's report.
- **Ruled out.** Widening the planks, which only moves the corner.
- **Checked.** 3,840 robot raids before and after: raids with staff caught at the jetty fell from 938 to 57. Not checked: a real controller. Staff still get stuck for a while in some buildings.

### 2026-12-28 · [PR 55](https://github.com/imperialfox/return-of-the-dodo/pull/55) · Smoother aiming with a stick, a mouse and a trackpad
Merged 14:38. Commit `e6d3ee9`. Carries [PR 53](https://github.com/imperialfox/return-of-the-dodo/pull/53), joined with main.
- **What.** A calmer right stick, aim help that slows near an enemy, and sliders for aiming speed, dead zone and help. With a mouse, the ring sits exactly at the pointer and presses made a moment too soon count. A trackpad swipe swaps one gun and not eighteen, and Z steadies the aim.
- **Why.** Ivan asked for smoother controls on the Mac, then played with an Xbox One controller and found the stick too aggressive and jittery in small movements. Claude put this ahead of the features waiting in line.
- **Ruled out.** A larger dead zone alone, which does nothing for a thumb that trembles while already pushing. The old aim pull, which switched on all at once at its edge; touch keeps it.
- **Checked.** Measured before and after: a trembling thumb moved the aim 8 degrees and now 1. Not checked by Claude on a real controller or trackpad.

### 2026-12-28 · [PR 54](https://github.com/imperialfox/return-of-the-dodo/pull/54) · Before and after pictures
Merged 14:31. Commit `061e33e`. Eleventh design round.
- **What.** A tool that photographs 99 spots in two versions of the game and shows what differs. The last page says "Time outside" after a trip to either place.
- **Why.** Ivan asked for it, from the same list. Accidents such as shelves hanging in the air had passed every test and were only found by looking.

### 2026-12-28 · [PR 47](https://github.com/imperialfox/return-of-the-dodo/pull/47) · Recording notices when control is lost
Merged 14:22. Commit `873729d`.
- **What.** The recording also notes when the keyboard goes elsewhere, a direction does nothing, the dodo is stuck, a key stays down or the game stands still.
- **Why.** Ivan asked whether it watches for getting stuck and for controls that do not work. It held speed only.
- **Kept out.** Which keys are pressed, and anything typed. Only a control that stays down for 30 seconds is named, by the game's own number for it.

### 2026-12-28 · [PR 48](https://github.com/imperialfox/return-of-the-dodo/pull/48) · A click brings the keys back
Merged 14:18. Commit `98eda93`.
- **What.** If another part of the page has the keyboard, a click in the game takes it back. Also mended: a mouse button that stayed down, a stick that never rests taking over, and five faults in playing together.
- **Why.** Ivan sometimes lost control on a Mac, alone as well as in company. This cause was reproduced in Chromium twice, independently. It is not proven to be what happened to Ivan.
- **Ruled out.** Taking the keyboard back without a click, because it would steal typing from the page around the game.

### 2026-12-28 · [PR 46](https://github.com/imperialfox/return-of-the-dodo/pull/46) · The wiki covers the highlands and shared trips
Merged 14:15. Commit `2be5ed1`.
- **What.** A page for the Ebony Highlands, what a shared trip is like, and 13 more questions for the search.
- **Fault mended.** The wiki script had skipped the two new errands without saying so. It now checks their number.

### 2026-12-28 · [PR 45](https://github.com/imperialfox/return-of-the-dodo/pull/45) · The Ebony Highlands, a second place to raid
Merged 14:11. Commit `3ec2637`.
- **What.** A cloud forest cut in two by a river, chosen at the hatch, with its own buildings, patrols, map, three ways out and two errands. Saves become version 4.
- **Why.** The biggest feature still missing (D42). See D45.
- **Checked.** 144 rule and app tests, 44 browser runs, and real saves of versions 1 to 3. Not checked: whether it is the right difficulty, Safari, a real phone.

### 2026-12-28 · [PR 44](https://github.com/imperialfox/return-of-the-dodo/pull/44) · Two players can find each other and raid together
Merged 14:02. Commit `8387838`.
- **What.** A list of who is waiting, setting out together, helping up a friend who is down, and leaving separately. The buttons show only where a page has a live room, which the main page has not.
- **Why.** The first stage of co-op that two people can try. See D44.
- **Checked.** Two test pages with messages late and one in six lost. Solo raids play out exactly as before. Afterwards Ivan tried it on a Mac and an iPhone.

### 2026-12-28 · [PR 43](https://github.com/imperialfox/return-of-the-dodo/pull/43) · The wiki answers 22 more questions
Merged 14:02. Commit `3a4363c`.
- **What.** New sections on colours, the map, dropping things, pausing and friends. 45 questions were tried and those that failed were taught.

### 2026-12-28 · [PR 42](https://github.com/imperialfox/return-of-the-dodo/pull/42) · One name for each thing in the wiki and the game
Merged 13:53. Commit `19f20f8`. Tenth design round.
- **What.** The wiki says "stash" as the game does, "trip" is used throughout, and rules that had changed since the wiki was written are put right.

### 2026-12-28 · [PR 41](https://github.com/imperialfox/return-of-the-dodo/pull/41) · Changelog update
Merged 13:52. Commit `0f247af`. Logged PRs 34 to 40 and decisions D38 to D43.

### 2026-12-28 · [PR 40](https://github.com/imperialfox/return-of-the-dodo/pull/40) · The game measures how smoothly it runs
Merged 13:35. Commit `002c24c`.
- **What.** While the game is played, a short summary is saved about once a minute to the private page's own database: pictures a second, stumbles and what came before them, and how hard the game was working.
- **Why.** Ivan asked for it, so that Claude can learn from real play. Until now only drawing had been timed, never the frame rate in play, nor anything on the iPhone. See D40.
- **Checked.** A new browser suite covers a database that works, is missing, refuses or fails for a while. Not checked before merging: the real database, and the graphics chip's own clock on a real Mac.

### 2026-12-28 · [PR 39](https://github.com/imperialfox/return-of-the-dodo/pull/39) · Two copies of a raid stay in step
Merged 13:32. Commit `9fb7484`.
- **What.** Two copies of the game can play one raid and stay identical, and each draws the other dodo. It cannot be started from the game yet; in the test, the test passes the messages.
- **Why.** The second stage of co-op. See D38.
- **Checked.** 128 rule and app tests, two real pages 150 ms apart that agree at every second compared, and four scripted solo raids that play out exactly as before. Not checked: Safari, real players.

### 2026-12-28 · [PR 38](https://github.com/imperialfox/return-of-the-dodo/pull/38) · Guns and their rounds share a tint
Merged 13:25. Commit `51fc828`.
- **What.** In menus, a gun and the rounds it takes have the same faint colour behind them: yellow for light rounds, red for shells, blue for heavy rounds.
- **Why.** Ivan asked for a subtle way to see at a glance which rounds go with which gun. See D39.
- **Checked.** A test that every kind of round shares its colour with exactly the guns that take it. Not checked: how the colours read for people who see colours differently. Names and descriptions still say it in words.

### 2026-12-28 · [PR 37](https://github.com/imperialfox/return-of-the-dodo/pull/37) · The rules learn about several dodos
Merged 13:24. Commit `0e96dc4`.
- **What.** A raid can hold up to four dodos. Players see no difference, because nothing offers it yet.
- **Why.** The first stage of co-op; everything else sits on the rules. See D38.
- **Checked.** Four scripted solo raids give the same result as before, step for step. Ivan ran the connection test on a Mac and an iPhone, and both worked out the same raids identically.

### 2026-12-28 · [PR 34](https://github.com/imperialfox/return-of-the-dodo/pull/34) · The same picture in a fifth less time
Merged 13:15. Commit `41088ea`.
- **What.** On Ivan's M1 Pro a picture took 7.3 to 8.4 ms to draw and now takes 5.9 to 6.6 ms. Automatic quality now aims for 120 pictures a second on a fast screen.
- **Why.** Ivan asked for the game to run six times faster on the Mac. Even with almost nothing of the island drawn, a picture takes about 1.4 ms, so that is out of reach without giving up the picture. What it could have cost is in D41.
- **Ruled out.** A separate shader for things without holes, and smoothing with two samples in place of four.
- **Not checked.** The frame rate in play, Safari, an iPhone.

### 2026-12-28 · [PR 36](https://github.com/imperialfox/return-of-the-dodo/pull/36) · Changelog update
Merged 13:12. Commit `96d3948`. Logged PRs 21 to 33 and decisions D32 to D37.

### 2026-12-28 · [PR 35](https://github.com/imperialfox/return-of-the-dodo/pull/35) · Fair warnings, true health bars, and mist that blinds both sides
Merged 13:12. Commit `a09f529`. Eighth bug round.
- **What.** Auditors could shoot out of mist the dodo could not see into. Chilli could turn the Chief Bailiff's stamp into a charge without warning, and the bailiffs he whistles for could appear in plain view. Health bars, and what happens at half health, ignored the difficulty level.
- **Known effect.** Staff now lose their nerve slightly later on Gentle and earlier on Harsh.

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

**D42. New features go on beside co-op, starting with a second place to raid.** 2026-12-28 13:49. Ivan asked; the reading and the order were Claude's.
D37 had put other features on hold while the rules changed. That part is merged, so the reason for waiting is gone. Ivan's question could be read two ways. Claude took it as a request to carry on, told Ivan so, and offered to pause again if that was wrong. The ebony highlands come first as the biggest feature left. Anything new has to work for several dodos from the start.

**D15. Phase 2 starts by playing what had never been played, then throwables, then attachments.** 2026-12-28 11:50, Claude.
The boss, boat exit and cyclone had not run in a browser, and the coverage matrix listed throwables and attachments as not started. Why throwables come before attachments is *not recorded*. Ivan's feedback from playing goes ahead of all of it.

**D18. This log is the only history, and one thread writes it.** 2026-12-28 11:57, asked for by Ivan; the form was Claude's.
Ivan wanted the whole process traceable, including the thinking behind it. The brief already called for this file, so it was extended. *Ruled out:* a separate changelog or decision file, which would compete with it. One writer avoids conflicts between threads that all commit at once.

**D23. Changelog updates merge themselves.** 2026-12-28 12:08, Ivan.
D13 named only the build and bug threads. PR 4 was merged once on Claude's own call, because it changed only documents and was easy to undo, and Ivan was then asked about later ones. *Also offered:* asking each time; Ivan merging them.

**D78. Look at what the game has before suggesting more.** 2026-12-28 21:29, Ivan.
Claude had offered doors that cost rupees for horde mode, which already had them. The wiki is the quickest place to look.

**D80. Tests run only where they are justified.** 2026-12-29 07:07, Ivan; the form was Claude's. Built in PR 156.
An analysis Ivan had asked for found that finished features waited longest for the release tests: 78 of 97 minutes one evening. A change now runs the suites that cover it, and the full set runs once on the joined game. No test was dropped. The first joined update after that still came about 80 minutes after its first feature was ready, because late additions restarted the full run. Since then a batch closes when its full run starts.

**D87. The next work goes in seven phases.** 2026-12-29 09:19, Ivan; the order was Claude's proposal.
Smoother first, because that makes room for new looks. Then Steam Deck, looks that cost little, bigger looks such as water that reacts, deeper speed work that is kept only where it measurably helps, extras such as achievements and photo mode, and online saves last. Online saves need an account, so Ivan is asked again before that phase. Some things on the list turned out to be in the game already. By 13:00 the first six phases were in. The speed work of the fifth kept one thing, helpers for loading, and dropped the rest after measuring.
*30 December:* on Ivan's first speed test on a real Steam Deck, the Balanced and High levels cost the same dot for dot, so the Deck now shows what High shows (PR 385). Later play held a steady 45 pictures a second, and Ivan says it works well.

**D92. New wishes are placed in one list of priorities.** 2026-12-29 10:38, Ivan; the order was Claude's proposal.
Ivan liked many small ideas for crowds, and wanted them sorted so that detail does not crowd out what the game needs. Enemies, new areas and speed come first, then crowds, then extras, and small details last. For each new wish Claude says where it belongs, and Ivan can always push one forward, as with the walls (D101). Work goes on down the list without asking.
*Since 14:37* the steps Ivan picked from the review come first (D104).

**D104. A review of the whole game decides what comes next.** 2026-12-29 13:48 to 14:37, Ivan; the steps were Claude's proposal.
Ivan asked for outside reviews by other AI models to be merged with Claude's own critique, as recommendations first. The measure is Ivan's: a game that is truly fun and memorable, and to be enjoyed with friends. One outside review has arrived and a second is awaited. The main finding was that a trip to the island does not build up to anything. Of twelve steps Ivan picked a trip that builds, leaving as a decision (D107), mixed posts and low cover (D106), gentler first trips (D105), an island that changes between trips, a fight of his own for the Factor, and horde mode's toys on the island. *For later:* a whole evening for two friends, horde mode together, and jobs for two. *Undecided:* the rest of the story. Claude advised against dropping horde mode or co-op, and against harsher deaths before people have been watched playing.

**D108. Whatever needs a person's opinion can be opened with one click.** 2026-12-29 14:37, Ivan; the form was Claude's. Built in PRs 252, 261 and 264.
Ivan wanted one page with everything to test, each with a link into the right state of the game and buttons to answer. The player's own game is set aside and nothing of it is written meanwhile. *Ruled out:* a second saved game for testing, which could be mixed up with the real one. After failing to sneak past a post, Ivan asked to be able to repeat a try from the same state. Four smaller tries for sneaking followed. At 17:05 Ivan added that new ideas about movement go straight into the game and onto this page together, without waiting for a yes.
*29 December, 22:41:* Ivan asked for what is being tested to be pinned to the top left, where errands stand (PR 338). *Ruled out:* sending the words in the link, because a try opened any other way would have none.

**D127. Building stops when Ivan says so, and starts only when Ivan says so.** 2026-12-29 22:02 to 2026-12-30 07:54, and again from 2026-12-30 19:54, Ivan.
The first pause was for testing and for the story. Fixes and answers to tests still went in, and so did what Ivan asked for by name during the night. By the morning Ivan had forgotten the pause, and lifted it. The second covers everything being worked on, merges and updates of the page included. No reason is recorded for it. An answer on the testing page counts as an opinion, not as a go. Nor is an idea told in chat, which is why Ivan's plans of that night are written down here and not built.

### How it is built

**D1. All game logic is in Blood; JavaScript only reaches the browser.** 2026-12-28. The language is Ivan's requirement; the exact boundary was Claude's.
Blood compiles to WebAssembly with no imports and has no WebGL binding, so the module computes everything and a thin host draws and plays it. *Ruled out:* building on Blood's own `pkg/ui/web`, which hosts 2D interfaces and is not a 3D engine. Why WebGL2 was chosen over WebGPU is *not recorded*. Detail: [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md).

**D2. Blood is pinned at 0.0.25.** 2026-12-28, Claude.
The brief asks for a pinned or documented version because the language is young and may break. The reference commit is in [AGENTS.md](AGENTS.md).

**D3. Models, textures and sounds are generated by code.** 2026-12-28, Claude.
Nothing then needs a licence except two fonts, and nothing can be copied from another game, which the brief forbids. *Also considered:* not recorded. Known cost: characters are posed from rigid parts, with no skinning. *Changed in part by D30:* gunfire may now come from recordings.

**D8. The simulation is seeded, runs at a fixed 60 steps a second, and takes one `Intent` per step.** 2026-12-28, Claude.
The same seed and inputs give the same raid. The brief wants room for multiplayer later without building networking now: a second player would be a second `Intent`. Sight, saves and the camera still assume one dodo. *Changed in part by D38:* the rules now know up to four.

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
*30 December:* the public copy has six free recordings of its own, so that these never leave the private page (D130).

**D31. Classical music, with El Choclo as the main theme.** 2026-12-28 12:33, Ivan. Built in PR 25.
Ivan asked for it with a switch like the guns have, for Tchaikovsky's Fifth Symphony, First Piano Concerto and *Swan Lake* as favourites, and for the game's own sound to go on being developed. The recordings are CC BY-NC 4.0: free to use and pass on with credit, not for money. If the game is ever sold they need a commercial licence or have to go. They stay out of the repository because they are 23 MB, and are unpacked in 20-second parts because a whole movement would take about 330 MB of a phone's memory. *Ruled out:* the browser's own audio player, because Safari needs a server that sends files in ranges and wants a tap for each one.

**D34. One wiki in one folder, shown in two places.** 2026-12-28 12:45, asked for by Ivan; the form was Claude's.
The pages in `wiki/` are what GitHub shows, and a script turns them into what the game shows. Tables are filled in from the rules, and sentences that quote a number are tied to the line of code behind them, so a change to the rules is noticed. *Ruled out:* GitHub's separate Wiki tab, which is a repository of its own and could not be checked against the rules or built into the game. Ivan also asked for it to go on improving without reminders, so it is part of the changelog's regular rounds. *Asked again at 13:56:* Ivan wondered about the Wiki tab. Claude explained the reasons and offered to copy the pages there as well, and Ivan chose to keep it as it is.

**D35. The wiki's search is word matching, not an AI, and a controller opens it by holding Menu.** 2026-12-28 12:46. No AI was Ivan's condition; the rest was Claude's.
Word endings are cut, other words for things come from a list, near misses in spelling are forgiven, and rare words count for more. It runs inside the game with no network. Holding Menu was chosen because all fifteen changeable buttons already have a job. That one cannot be moved.

**D38. In co-op every browser runs the whole raid, and players share only what they press.** 2026-12-28, Claude. Built in PRs 37 and 39.
The same seed and the same presses give the same raid (D8), and Ivan's Mac and iPhone agreed exactly in the connection test. The rules still talk about one dodo at a time, and each takes its turn in that seat. Messages took about 0.15 seconds each way, so the player's own dodo moves at once on a guess, which is corrected when the others' presses arrive.
*Ruled out:* a list of dodos everywhere, because about 630 places would change and nearly all were right already; a second set of rules for co-op, because the two would drift apart; waiting for everybody before each step, because the dodo would feel stuck; and one player's machine deciding for all, because it needs far more data and the raid would end when that player left.

**D40. The game records its own speed, for Ivan's play only.** 2026-12-28 13:27, asked for by Ivan; the form was Claude's.
The records go to the private page's own database, because that needs no other service. Only the page's owner can write or read them, so friends are never recorded. They hold speed, picture settings, browser, graphics chip and screen, and nothing from the save. *Since PR 47* they also note lost control and where on the map it happened. The newest 80 sessions are kept, and any failure ends the measuring and leaves the game alone. There is no switch in Settings for now, because it would touch files the co-op work was changing.

**D41. The picture stays sharp.** 2026-12-28 13:17, Ivan.
After PR 34, more speed could only come from drawing less. *Also offered:* half the pixels, for about twice the speed and softer grass; or the plainest picture, for about 3.7 times. Claude recommended keeping it sharp, because the Mac can already draw a picture in the time a 120 Hz screen allows. The game still softens the picture by itself when pictures come late.

**D46. A report is a still of the raid and everything pressed after it.** 2026-12-28 14:10, the tools chosen by Ivan; the form was Claude's.
The same raid and the same presses always give the same result (D8), so a report can be played back exactly in the version that made it. *Ruled out:* video, which is larger and cannot be stepped through or tested against; and recording from the start of a raid, because a long one would have to be played through to reach the moment. *Added to by D53,* which gets round that. Only the owner's play is kept. In a shared raid a report holds the note and nothing a friend did.

**D47. The robots play by the rules, not by the screen.** 2026-12-28 14:11, asked for by Ivan; the form was Claude's.
Playing straight against the rules gives about 60 raids a second, where a browser gives one in minutes. The robots know only what a player would see, react late and aim unsteadily, in three skills. Those skills are guesses, so comparing two versions says more than any single percentage.

**D51. Better aim is worked out before the rules hear of it.** 2026-12-28 14:21, asked for by Ivan; the form was Claude's.
The rules still hear only "aim here, move there, shoot" (D8), so shared raids and saves need no change.

**D53. Whole trips can be watched, with a still of the raid every minute.** 2026-12-28, chosen by Ivan from a list; the form was Claude's. Built in PR 61.
The stills are what can be jumped to, and they put a recording right when the rules have changed since it was made. *Ruled out:* refusing recordings from another version, because the game changes several times a day; and asking "are you sure" before going back to a kept moment, because where you are is kept first. Recordings stay on the device, and only what a trip came to goes to the page's database. All of it is for the owner's own play. Anyone else going back to a kept moment would lose the sting of losing.

**D54. Four players meet through a relay that knows nothing of the game.** 2026-12-28, Claude. Built in PR 56, and online since 30 December (D130).
It passes messages on in one order, which settles where somebody who dropped out had stopped. *Ruled out:* players connecting to each other directly, which fails on some home networks and leaves that unsettled. A silent friend is let go after six seconds, so nobody waits without end. Each extra dodo brings about a third more staff, and bosses take half as much again. Those numbers are Claude's, untested by people.

**D128. Ivan can fly over the island, pin what is wrong, and build a draft.** 2026-12-30 00:52 to 01:20, Ivan; most of the form was Claude's. Built in PRs 355, 367 and 374.
Pointing at a spot is quicker than describing it. `/dev` holds the game still and lets the camera fly. Pins, areas and arrows are sent with a picture and a comment. A place can be rebuilt or painted in a draft, tried on foot and by robots, and sent as a list of changes. *Ruled out:* a number on every object or a QR code, because kind, place and version find a thing again; and the names `/inspect` and `/build`, which exist already. It is for the page's owner only, since it shows everybody on the island. Descriptions in words are read by a small program, not by an AI. Ivan's verdict: pinning works well, and building works but is fiddly. PR 407 answers that and is not merged.

**D129. Everything the game says can be rewritten from one page.** 2026-12-30 11:14 and 13:37, Ivan; the form was Claude's. Built in PRs 384, 386 and 388.
Ivan wanted to read and change every line without the code. The lines were spread over about 60 files. They now sit in one, each with a name that says who speaks and when, and that stays when the words change. *Dropped by Ivan:* seeing a change live in the game. Edits arrive with the next update. Menu labels stay in the code, because moving 1,287 of them would have touched nearly every screen for nothing gained.

**D130. Friends play a public copy, which moves only when Ivan says a version is ready.** 2026-12-30, Ivan. Built in PRs 390, 393, 398 and 403.
The private page cannot be opened without an account and has no relay for four. The game and the relay now share one address on Ivan's own Cloudflare. *Ruled out:* GitHub Pages, because the relay would need a second place; and a branch for the public version, one more thing to keep level. One file names the version friends get. The music goes along, since its licence allows sharing with credit. The private gun recordings do not, and nothing about friends' play is recorded.

**D139. The game stays in Blood.** 2026-12-30 13:35, Ivan.
Ivan asked how easy the game is to look after. Claude gave it 5 out of 10, and 3 for somebody who does not program, and a rewrite in a better known language was weighed. Ivan dropped the rewrite.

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
Ivan asked what playing with friends would take, then chose the full build. *Also offered:* only a connection test first, which was Claude's recommendation because it settles the two biggest unknowns before a large change; or keeping the plan for later. The connection test still comes first, and other features wait while the rules learn about more than one dodo. *Since then:* the test passed, that part is merged, and other features have resumed (D42). The [plan](https://claude.ai/artifact/BRqLDu4N9dUGchb5E8Ufo6) is private to the project.

**D39. Guns and rounds that go together share a colour, behind the picture.** 2026-12-28 13:20, asked for by Ivan; the colours and place were Claude's.
It is behind the picture because the coloured edge already says how rare a thing is. The raid screen has none, because it shows the gun and its rounds together.

**D43. How dodos treat each other in a shared raid.** 2026-12-28, Claude. Each is described as easy to change.
Animals go for the nearest dodo they can see. Bullets do not hurt friends, but powder and burning rum do. *Replaced by D57.* Weather and difficulty follow whoever started the raid. No panel stops the clock, and when one dodo falls or leaves, the raid goes on for the rest. Reasons for the individual choices are *not recorded*.

**D44. In company, a dodo out of health can be helped up.** 2026-12-28, Claude. Each number is described as easy to change.
It lies there for 30 seconds, and a friend can help it up in 4. If nobody is left standing, the trip is over for all. *Ruled out:* dying at once, which leaves one friend watching for the rest of the raid. Alone, nothing changes. Players pick a dodo name from a list, so nobody types and no real name is sent. Messages go through the page's own live room for now; a relay of the game's own is planned for friends, and needs an account of Ivan's.

**D45. The second place shares every rule with the first.** 2026-12-28, Claude.
Only the ground differs, so there is one set of rules to test, and leaving costs noise, weight or money in both. The river offers a choice the coast does not: the short way over a guarded bridge or the long way round. *Ruled out:* new kinds of ways out, which would have to be learned twice; and locking the highlands at first, which would hide them from someone who only wants to look. They had no boss and no locked rooms at first, so that the coast kept its own reasons to go. *Changed by D55.*

**D48. The dodo is designed for the camera above it.** 2026-12-28 14:13, asked for by Ivan; the design was Claude's.
The work went where the camera looks: back, crown, beak and tail. The scarf carries each player's colour, because colouring the whole body would have lost the blue-grey dodo. The detail is in the models and not in how pixels are drawn, because pixels are the main cost on Ivan's Mac.

**D49. The Tracker is lost by water, not by hiding.** 2026-12-28, Claude.
Everyone else can be shaken off by standing still behind something, and the highlands should ask for another answer. No mark is left in water or heavy rain, and the river was already there. The player is told when a trail is picked up and what helps, because a hunter that cannot be seen would otherwise only be unfair. It is a mongoose because real ones were brought to Mauritius to catch rats.

**D50. A new story: a time ship to rebuild, and dodos to save.** 2026-12-28 14:37 to 14:51. The idea is Ivan's; the draft is Claude's. Two launches are built (PRs 65 and 107). A direction, not settled.
The dodo comes from the future to undo the extinction, and its ship breaks up on the way. In Ivan's telling the Dutch of the future, feeling guilty, grow an egg from a museum bone. Bosses hold the parts that cannot be made, and scrap patches the rest. Ivan chose a mixed ending: small launches that each save a few dodos, then one last launch that saves them all. *Also considered:* one launch for everybody, or only small ones; and a family that survived in secret. Claude proposed building only the first launch, to be played before the rest. Ivan likes the direction and does not want it fixed, so words, parts and rewards are to stay easy to change. *At 18:37* Ivan was happy with the first launch. Claude read that as a yes to the second, said so, and began it. *In the second* the family leaves materials after trips of 90 seconds or more, because going up and straight back down would otherwise pay. It changes D4: mending the ship is now the main goal, and the certificate is a side joke. The [world bible](WORLD_BIBLE.md) now allows the Dutch of the far future, never as enemies. The ship's name, the prices, the rewards and what the hen does are Claude's choices, not confirmed by Ivan.

**D52. The wheel and two fingers zoom, and no longer swap guns.** 2026-12-28 15:01, zooming asked for by Ivan; the rest was Claude's. Built in PR 64.
A browser cannot tell a mouse wheel from two fingers on a trackpad, so one of the two jobs had to go, and other keys and buttons still swap. Only the picture changes: zooming out shows more ground but no hidden animals, which keeps it fair and keeps shared raids identical. The limits are gentle because animals further away are hard to make out on a phone.

**D55. The highlands get a boss who makes the dodo move.** 2026-12-28, Claude. Built in PR 72.
There was no reason to go deep into the highlands. The coast's two bosses are fought up close, so the Cartographer strikes from afar, and roofs get a use. Rings on the ground and two seconds of warning are there because a shell nobody sees coming is not a fair death. He was first called the Surveyor General, and was renamed because the story draft has a Surveyor of its own.

**D56. Every menu is see-through, and the busiest ones are in pieces round the edge.** 2026-12-28 15:31 to 16:29, Ivan; the measures were Claude's.
It began with the pockets, where Ivan wanted to keep walking and to see more order. Ivan then made the look a standard for all menus, and said yes to splitting the shops too. How solid a piece is says how much it matters. Settings, pause and the wiki stay in one piece, because a split list is harder to read. The rules are 15 to 18 in [ART_DIRECTION.md](ART_DIRECTION.md).

**D57. Dodos on a shared trip can hurt each other, and a shot counts if it hit what the shooter saw.** 2026-12-28 16:00, asked for by Ivan; the form was Claude's. Built in PR 77. Replaces part of D43.
Ivan wanted it on from the start with a switch in Settings. Whoever starts the trip decides for all, because two copies with different rules would part at the first hit. News of another dodo is about a fifth of a second old, so many hits on the screen were misses in the raid. Every copy now tests a shot against that older view, up to 0.4 seconds back. *Ruled out:* going back to the smoothed picture, which differs from machine to machine. A server was talked about, and Ivan left it for later. In the rules, hits shown that were real rose from 17 of 22 to 27 of 29 with news 0.2 seconds late. Not tried on real devices.

**D58. Food and drink are a bonus, never a chore.** 2026-12-28 15:32, Ivan; the items and numbers were Claude's. Built in PR 71.
Drinks make running easier for a while and meals mend slowly. After six minutes with neither, wind returns a little slower, and nothing worse follows. *Ruled out:* gauges for hunger and thirst that hurt, which are upkeep and not a decision; and a penalty on carrying, which could shut the way out that needs light pockets. *At 20:43* Ivan asked about bars for hunger and thirst, was offered one that shows only when low or two that always show, and chose to leave it as it is for now.

**D59. Nine slots: two for guns, seven for kinds of things.** 2026-12-28 16:14, the number and the gun slots were Ivan's; the rest was Claude's. Built in PR 84.
A slot stands for a kind and not for a pocket, or it would need filling by hand after every bandage. It is kept with the settings, so no save changes. On a controller only one direction was free, so D-pad right goes round one way. Going both ways would have cost the button that mends.

**D60. A melee weapon has a place of its own and uses the Peck key.** 2026-12-28 16:17, the five weapons and the place were Ivan's; the rest was Claude's. Built in PR 87.
So it never costs a gun, and there is no new key to learn. Anyone who has not noticed the dodo is still pecked, because the beak is quieter and does more. Each weapon has one job. A swing costs wind and takes a moment to land, so running at a row of rifles stays a bad idea.

**D61. After a shared trip everyone lands in one Nest, each with a stash of their own.** 2026-12-28 16:38, asked for by Ivan; the form was Claude's. Built in PR 92.
Ivan had played for two, and each player was sent home alone. *Ruled out:* running the Nest in step as a raid is, because everybody's stash would then be in every copy. Only how a dodo looks and where it stands is sent, so nobody can reach another's things.

**D62. Proofs of life mark what was done and unlock nothing.** 2026-12-28, Claude, from a leaning of Ivan's. Built in PR 88.
Ivan liked badges as an acknowledgement and did not want a season pass. God mode earns none, or they would mean nothing.

**D63. Dying gets softer in two ways, and each has a price.** 2026-12-28, Claude, from ideas Ivan agreed to. Built in PRs 96 and 99.
Insurance covers what is worn and not the pockets, costs a quarter of its sale value, and returns it at 60 % condition, so that dying still hurts. Lost property risks nothing, so it counts for no errands or proofs, and there is one between two trips in the dodo's own things. Otherwise nobody would need to risk anything. This softens D7.

**D64. Holding LT finds somebody; the older help steadies the aim.** 2026-12-28, asked for by Ivan; the form was Claude's. Built in PR 91.
Ivan wanted no aiming through walls and none against other players. The dodo has to see the enemy by the rules, and it must be on the screen. It lets go about a tenth of a second after losing sight, and never hops to a second enemy by itself. On a shared trip where dodos can hurt each other it is off altogether.

**D65. The camera is turned at an angle, with better light.** 2026-12-28 18:03, Ivan; the angles and light were Claude's. Built in PR 110.
Ivan had asked what would make the view from above more sophisticated. Claude's study found that walls faced straight on look flat, and that the hard dark wedges at the edge of sight need soft edges. Ivan asked for a rough trial to play, got one on a separate page, and chose the turned view to replace today's. *Also in the trial:* looking straight down. *Ruled out:* strong haze, which washes out the warm colours.

**D66. Horde mode is a game of its own, in a mill of its own.** 2026-12-28 20:07, Ivan; most of the form was Claude's. Built in PR 115.
Ivan's are the rounds, the two lengths, turning on the power, the perks, the eggs with powers and the stamp that wipes everyone out. The dodo and its purse are kept apart from the real game. *Ruled out:* paying into the main game, because the mill would become the best place to earn; and the island's own mill, which has no loop to run and is needed by errands. It is for one player, because friends would first need a shared shop.
*After playing, 21:19 to 21:56,* Ivan asked to see every enemy, a boss every few shifts, health that climbs in very small steps, lucky hits, fewer guns, a longer break now and then, each shift announced in big writing, and boars that can stun on any trip. These came in [PR 131](https://github.com/imperialfox/return-of-the-dodo/pull/131). "Crits only on hard mode" was read as horde mode, and Ivan was told. *Ruled out:* full bosses on the third shift, because half of the scripted players died there; they start with less health.
*From 21:34 to 22:04,* having reached shift 16 and found it very easy to escape, Ivan asked for a crowd that can trap you, sticky grenades, eggs that feel special and show where they are, a narrow place with some risk in it, a laser sight, and an end that is more of a big deal, and said yes to four ideas for suspense. These came in [PR 139](https://github.com/imperialfox/return-of-the-dodo/pull/139). The mill was changed and no second map made, so that there is one place to balance. A roll gets through a thin row. Crowds grow slowly from 24 to 40, which was Claude's choice. *Offered and not taken up:* new tricks for the other enemies, and gun levels bought all night. *Turned down for now:* barrels that foul and need clearing.
*On 29 December, 10:56 to 11:15,* Ivan played to the thirteenth shift and said what to change. The tough enemies of shift 5 died too fast. 9,830 rupees lay unspent on shift 9, and the Overseer could be had too early. Enemies ran a little too fast. Extra health should be something you build. Claude made that a syrup boiler, and the dodo gets rounder from it. The numbers and difficulty of the late shifts were right and stay. These came in [PR 203](https://github.com/imperialfox/return-of-the-dodo/pull/203). Ivan also asked for rare, slow crawlers, a small bonus for hits in a row, a bar that kills fill, and a little speed for kills close together, all "very, very subtle and very short". These came in [PR 211](https://github.com/imperialfox/return-of-the-dodo/pull/211). The hits and kills needed go up with the shift, so that bigger crowds do not make late shifts easier. *For later:* with friends, going down loses the extra health.
*30 December:* the crowd, the mill and the limits changed again (D133, D134). Ivan's wishes after shift 20 are in D136.

**D102. The mill has to be brought back to life.** 2026-12-29 13:15 to 13:38, Ivan while playing; the details were Claude's. Built in PRs 238, 242, 247 and 260.
Turning on the power was one press. Ivan wanted parts to find first, and then to protect the engine while it is built, as with the drill in Payday 2, with the syrup boiler the same but much shorter. Then Ivan asked why anybody would do it. The answers: the mill is dark without power, the workbench is slow without it, and a machine that makes guns much better runs only on it. Ivan first chose a cane press for that and then the Rum Still. Without power the workbench keeps a gun for 10 seconds, with it for 2, and it has to be fetched. Signs show a part only from close by, because they had led the way too much. The mill itself looks "recently overrun", which Ivan chose over abandoned and eerie, and then wanted messier. *Ruled out:* more enemies while the engine is built, because their number is right.
*Changed at 16:41:* Ivan asked for about 55 seconds, for a dial that does not count evenly, and for more enemies when somebody lights the engine with only a few left, so that it cannot be outsmarted. Claude set "a few" at half a shift, and never sends a full one, because that would bring a second boss (PR 281). At 17:37 Ivan called it good, and asked for the lights to come on room by room (PR 299).

**D67. Small jobs never run out, and have no timer.** 2026-12-28 20:27, picked by Ivan; the form was Claude's. Built in PR 116.
The 16 errands end. Three small jobs hang at a time, and fresh ones come after a trip of 90 seconds. A job that is begun stays, because losing four of five rats would feel like a timer. *Ruled out:* swapping at the board, because a player could then pick only the easiest.

**D68. One card for an item, beside the panel.** 2026-12-28 20:39, asked for by Ivan; the form was Claude's. Built in PR 118.
It takes in the older comparison, so there are not two panes. Beside the square it covered the neighbouring pockets, so it stands beside the whole panel. Touch and controller keep the description at the bottom, which they had already.

**D69. Five features taken from a comparison with Escape from Tarkov.** 2026-12-28 20:27, Ivan.
Claude listed 29 features that game has and this one lacks. *Ivan's picks:* small jobs (D67), boobytraps, powder barrels, switches that open things, and clothes for the dodo. *For later:* a supply crate, night trips, walking from map to map, and a rack for guns and trophies. *Turned down:* a Company uniform as a disguise. The rest were left blank, which is not a yes. All five are in.
*Clothes ([PR 120](https://github.com/imperialfox/return-of-the-dodo/pull/120)):* looks only, with no weight or armour, so nobody has to choose between looking good and doing well. *Ruled out:* cloth over the feathers, because they poke through.
*Barrels, traps and engines ([PR 121](https://github.com/imperialfox/return-of-the-dodo/pull/121)):* barrels that explode are red, because the brown ones must stay harmless. A trap spares whoever laid it, and friends unless they can hurt each other. Each island has one engine that opens one thing. *Ruled out:* a key for the new strongroom, because three rooms work that way and noise is a different price.

**D70. The Nest starts as bare earth and grows.** 2026-12-28 21:08 to 21:14, Ivan. Built in PR 126.
Ivan wanted it cosier, with better light and dodo prints by the hatch. *Talked over and dropped the same evening:* brick and cobble, because it felt like a room in a castle; higher walls; and windows. It became an island hut of timber, palm and thatch, and then Ivan asked to begin with dirt, as real dodos nested, and to upgrade from there. The improvement that already existed is what changes the room, so what a player has built counts and saves need nothing new.
*30 December, 20:01:* Ivan and Claude agreed that the inside has too much orange. Proposals for its colours and shape stand on a page of their own. Nothing is approved, and the game is unchanged.

**D71. Shooting is to feel livelier, without changing the aim.** 2026-12-28 21:06 to 21:17, Ivan; the form was Claude's. Built in PR 127, in three parts.
Each gun gets a flame, light, rumble and spent cases of its own, and swings as the dodo runs. The swing is for looks only: Ivan was offered less accuracy on the run and did not ask for it. Then came more of Ivan's wishes: a tiny step back from strong guns, bullet holes, reload noises, enemies thrown back when killed, and sniper shots through a row. Ivan said two or three, "or 2.5", so two take the full hit and the third takes half. Bodies move in the rules and not only in the picture, because what they carried must lie where they do. The reload noises are made by the game, because Ivan's recordings hold shots only.

**D72. Hits draw blood.** 2026-12-28 21:26, Ivan; the limits were Claude's. Built in PR 129.
This replaces an earlier choice of stuffing over gore. Ivan asked for pools that spread slowly and that go away in horde mode. On trips they stay, which was Claude's choice. *Ruled out:* trails from the wounded, because they would help track enemies and so change the game.

**D74. Small movements that are nice in the hands.** 2026-12-28 21:51 to 21:52, Ivan; the details were Claude's. Built in PR 136.
Ivan makes certain movements just for fidgeting, and asked what else would do that. Claude offered five and Ivan said yes to them. Only the burst out of a roll changes a rule. *Ruled out:* Shift as the key for the twirl, because five taps open a Windows dialogue; and a stack of messages for kills, because a crowd would fill the screen.

**D75. Enemies have a backbone.** 2026-12-28 23:24, Ivan; the form was Claude's. Built in PR 142.
Ivan asked for a spine in the body of every enemy. Claude read that as bodies that bend, not a spine to be seen, and told Ivan so. The picture bends the whole model along its length. *Ruled out:* bones for every point, which need more data in every model for no gain at play distance; and bodies cut into pieces, which show their joints. Where shots land is unchanged.

**D76. Reloading is done by the wings, in time with the noises.** 2026-12-28 16:48, asked for by Ivan; the movements were Claude's. Built in PR 146.
Each round is seen going in when it is heard. The dodo turns its head aside, which also keeps the beak from hiding the gun. *Ruled out:* a magazine dropped on the ground, which Ivan did not want; and holding the gun before the chest, which the beak covers from above. How long a reload takes is unchanged.

**D77. The enemies are redesigned, half way between Ivan's sheet and what they are now.** 2026-12-28 23:59 to 2026-12-29 06:50, Ivan; the other eight designs were Claude's. Built in PR 158.
Ivan sent a sheet of rough designs and asked for the monkey first, in three versions: close to the sheet, half way, and today's monkey improved. Claude recommended the first, because it stands out most from the play camera. Ivan chose the half way one, with a natural face that is neither too angry nor too happy, and asked for the other eight in the same way, then two rounds of checking and improving. The new monkeys have about five times the detail of today's, so speed was to be measured before they went in. It was measured only in a test browser, where forty enemies took about two thirds longer to draw, and not on a Mac or an iPhone.

**D79. The island gets better light, and becomes denser and more alive.** 2026-12-29 06:54, Ivan; the details were Claude's. Built in PRs 155 and 157.
The list was kept from a call the evening before: richer ground, denser plants, better trees, water and building materials, wildlife, and more that moves in the wind. Real dirt textures were on it. Ivan changed that at 06:55: the dirt stays true to the game's art direction, and must still look better than now. The light and the rest are separate pieces of work, with the drawing code divided between them, and the rest landed in parts, ground and plants first. At 07:39 Ivan asked for light and detail to go on improving within the art direction, without the game slowing down (D82). Things along walls stay low, so that nothing looks like cover that is not.

**D81. A command line, with cheats in the test room only.** 2026-12-29 06:58 to 07:09, Ivan; the form was Claude's. Built in PRs 159 and 167.
Ivan asked for a line to type in, as Minecraft has, and for a better test room, and saw the lists before anything was built. Commands that cheat work only in the test room "for now", with the real game as an option for later. The rules check this themselves, so a slip in the typing line cannot reach a real save. Everything can also be picked from a list, because typing on a phone or with a controller is slow. 36 extra silly commands were left out. Commands for playing together came later (D109). *Ruled out:* a separate console outside the game's own panels; and new fields in the save.

**D82. Players choose how much is drawn, and new looks may not quietly slow the game.** 2026-12-29 07:37 to 07:39, Ivan; the contents were Claude's. Built in PR 163.
Ivan asked for levels from Saver, smooth on a phone without heating it, up to Max. Recent looks had added 28 to 46 % to a picture before anybody saw it, so every change to the looks is now timed against the version before. Going past that check needs a stated reason. Trees, cane and bushes are drawn at every level, because they hide things and the rules know them.
*At 10:56* Ivan met lag in horde mode. It was not the game: Claude was running speed tests on the same Mac. Since then nothing is timed there while Ivan plays.

**D83. Enemies show wear by rules laid over one model.** 2026-12-29, Ivan; the numbers were Claude's. Built in PR 161.
Ivan wanted wear that never means redrawing an enemy when something changes, and added hats that can be shot off, and rain that soaks only those out in it. It was tried on the Clerk first. Ivan said it looked real good, which was read as a yes to the other eight. *Ruled out:* four versions of each enemy, which would be 36 models to redo at every change. All of it is for looks.

**D84. How dark, how close and how far is the player's choice.** 2026-12-29 07:42 to 07:46, Ivan; the limits were Claude's. Built in PRs 157 and 162.
Ivan wanted a smaller circle of light round the dodo, a slider for the dark beyond it, and zoom to go closer and quite a bit further, tastefully. Only the picture changes: enemies are noticed at the same distance as before, and whoever cannot be seen stays hidden at any setting.

**D85. Enemies can be placed by ear, and the controller is felt properly.** 2026-12-29 09:10, Ivan; the choices were Claude's. Built in PRs 169 and 170.
Up the screen counts as in front, because the player looks at the screen and not through the dodo's eyes. Trackers never murmur, since quiet is how they work. Other players get no louder steps, to stay fair. For the rumble, a browser plays one effect at a time and a new one cuts off the last, so everything felt is mixed first. The slider became four choices, because with a controller the slider could not be reached. *Ruled out:* a constant hum for weather or engines, which tires the hands.

**D90. The map comes in three styles, the ship's scanner first.** 2026-12-29 09:47 to 10:05, Ivan; the drawings were Claude's. Built in PR 191.
Ivan felt the map needed care and asked to see styles before anything was built. Claude showed four and recommended the painted island. Ivan kept three as choices, with the scanner as the usual one, because a dodo that has travelled back in time would have such a thing. *Dropped:* the explorer's chart. *Ruled out:* shipping the maps as pictures, which would go out of date when the island changes.

**D91. Four areas in all, and the next two are the Wrecked Ship and the Mangrove Swamp.** 2026-12-29 10:19, Ivan.
More than four would be a lot to fill. The ship is to be hard and has to be earned. Both are named at the hatch and cannot be entered. That is how Claude read "placeholder", and Ivan was told. *Set aside:* a harbour town and a volcanic crater. Rough plans for both were shown to Ivan first. At 15:46 Ivan picked two wrecks on one reef for the ship, and a village on stilts for the swamp.
The ship was built in PR 275. Claude chose how it is earned: beating the Cartographer gives the only chart of the reef. *Ruled out:* a price or a number of trips home, because neither is something one did. It has no boss yet, and leaves the third launch of the story alone. Ivan's verdict at 17:15: it looks right, and the walk there is dull. The swamp was built in PR 293. It is open from the first day, its boards are loud and its water is quiet. For the walk, the Battery now fires at the causeway, two stretches are gone, and there are crates to rest behind (PR 318). *Ruled out:* more staff there, since open water has no cover; and a gun whose shots call the staff, which halved how often robots got home.
*29 and 30 December:* the gun at the wreck can be silenced, by something the player has to work out, and lost wages lie in its reach (PR 339). Claude kept them under fire, so that the reward and the puzzle belong together. For the swamp Ivan asked for a puzzle, was given ten ideas and joined two: wheels that control the water, and a map drawn wrongly (PR 371). Only one channel can be dry at a time, so one has to think before turning anything. What is wrong with the map is not told here. Ivan then asked how it works and wanted nothing changed.

**D93. Enemies get better at hunting, without a new system.** 2026-12-29 10:06 to 10:10, Ivan; the selection was Claude's. Built in PR 199.
Ivan brought a long plan for finding paths and asked whether it had merit. Claude advised taking about a third: searching properly, getting unstuck, ground that matters, and coming from the side. Ivan agreed. *Ruled out:* rebuilding the whole system, which is meant for far bigger maps. Enemies out of sight still do not cheat. Robots got home about as often as before.

**D94. Guns look close to real old ones.** 2026-12-29 10:42 to 11:28, Ivan; the models were Claude's. Built in PR 213.
Done like the enemies: one gun first, in three versions. Ivan wanted the old Company in them, with brass, wood and engraving, first chose the half way version and a minute later the one closest to life, for all six. Barrels are a touch thicker than real ones, which would vanish from the play camera. *For later:* modern variants.

**D95. The dodo is brought up to the enemies.** 2026-12-29 11:17 to 12:11, Ivan. Built in PRs 212, 223 and 244.
Next to the redrawn enemies the hero looked plain. Ivan asked for three passes and to approve the first, then for other colours and a cuter lean, and mixed the usual look on a page: Vanilla, with bigger eyes and a baby face. A menu at the looking-glass changes it, with only eight colours for now. Ivan said yes to it at 13:01, and to the second and third pass at 15:12. It changes looks, never how easy the dodo is to hit.

**D96. Rounds and health move into one tidy row.** 2026-12-29 11:19 to 11:49, Ivan; the drawings were Claude's. Built in PRs 206 and 215.
Ivan wanted the rounds in the first two places of the hotbar, in place of the gun panel. For health Ivan looked at five designs and then seven mixtures, and asked for a switch between three, with the tail feather as the usual one. At 13:12 Ivan asked for it to take the colours chosen for the dodo.

**D97. A page in the game says what is new, called the Ship's Log.** 2026-12-29 11:18 to 11:20, Ivan. Built in PR 205.
Ivan picked the name from three. *Ruled out:* opening it by itself, which would stand between the player and the game; and making it from this log, which is written for whoever builds the game.

**D98. Photo mode, medals, and a page to make the game easier to play.** 2026-12-29 09:19, agreed by Ivan as a phase (D87); the form was Claude's. Built in PR 219.
Medals and the settings page extend what was there (D62) and start no second system, and medals still pay nothing. Sounds can be shown in words, but only those the player could have heard. The slower pace is off on shared trips and in horde mode. The camera stays close to the dodo, so that photographs are no way to scout.

**D99. Sneaking becomes a way to play.** 2026-12-29 12:27 to 12:30, Ivan; the rules were Claude's. Built in PRs 227 and 232.
From a list of ideas in the manner of the Hitman games Ivan picked disguises, a better sign of being noticed, places to hide and distractions, then darkness with lanterns to blow out, and ground that makes noise. Until then being seen usually meant a fight. Hiding is all or nothing, so that it can be trusted. A coat from a dead clerk or auditor fools clerks, macaques and Bailiffs, but not auditors, Trackers or bosses. It lasts for the trip and is no item, so it cannot be hoarded or sold. *Not picked:* hiding bodies, and walking with a flock.
After trying it a part at a time (D108), Ivan wrote that enemies could not be seen from far enough to plan anything, that the coat gave no sign of working, that a barrel was searched too easily and that the dark helped too little. PR 280 answers all four. Ivan still found the view too close. A check asked for on a call at 18:13 then showed how little creeping hides one: by day, hardly at all. PR 305 mends that: a clerk ahead is now sure of a creeping dodo at about 6 metres and no longer at 10. The same PR found that throwing a pebble at a lantern had led the clerk straight to the dodo.
*29 and 30 December:* a clerk who finds nothing at a noise stays on edge for ten seconds, as Ivan described it (PR 344). It holds for any noise, because a clerk cannot tell a pebble from another. In tall cane nobody sees a dodo from further than 2 to 6 metres, depending on how it moves, and the edges of the picture darken to say so (PR 368). Ivan says the cane feels right.

**D100. Ivan can colour the picture, on top of the game's own colours.** 2026-12-29 11:47 to 12:33, Ivan; the form was Claude's. Built in PR 226.
A panel with steps in a row, sliders and a line to compare, as in film grading. It starts with the look Ivan made on a mock-up. Film grain shows from the High level up, with a switch. On Ivan's Mac all of it took 0.6 % of a picture's time.

**D101. The dodo reacts to walls.** 2026-12-29 12:37, Ivan; the details were Claude's. Built in PRs 225 and 235.
It bumps, pushes, slides and leans. Ivan first placed this among the small details and then moved it forward. All of it is looks, sound and rumble. *Ruled out:* enemies hearing a bump, which would punish a slip of the thumb. Peeking came after sneaking: aim past the end of a wall and the head goes out. It has no button of its own, because phone and controller have none to spare. To shoot, the dodo steps out, or firing from full cover would be free.

**D86. The difficulty keeps its three levels, with tweaks on top.** 2026-12-29 09:18, Ivan; the choice of tweaks was Claude's. Built in PR 171.
Enemy health, damage taken, how soon enemies notice and how well they aim can each be set from half to one and a half. They sit where the level is chosen. Whoever starts a shared trip decides for all. Horde mode leaves them out, so that its records can be compared.

**D88. A save moves between devices by QR code or a typed one.** 2026-12-29 09:17, Ivan; the form was Claude's. Built in PR 174.
Ivan asked for a QR code with a code to type below it. A whole save is too long for either, so it travels through the private page's own storage, for a day at most, and the codes only point the way. Nothing is replaced until the player chooses. *Ruled out:* a camera inside the game, which needs a new permission.

**D89. New players learn by a short guided first trip.** 2026-12-29 09:18, Ivan; the lesson was Claude's. Built in PR 177.
Ivan asked for help in the way Escape from Tarkov and Escape from Duckov give it. Both open with a short mission that teaches by doing, and then introduce the base. The words, places and tone here are the game's own. Losing on that trip costs nothing, and it is never forced on an existing save.

**D73. One page for playing alone and together.** 2026-12-28, asked by Ivan. In place since 20:28.
The separate page for two stays as it was and gets no more updates, and what was earned there stays there. The main page holds the gun recordings, so a friend must get a copy without them.

**D103. Only fast things blur.** 2026-12-29 13:12 to 13:40, Ivan; the method was Claude's. Built in PR 243.
Ivan asked for motion blur and to see examples first, and of three kinds chose the one where only fast things smear, kept light. The camera's own movement never blurs. Enemies only half seen are left out, so that a smear gives nobody away.

**D105. The game explains less, and its first trips are quieter.** 2026-12-29 14:37 and 15:47, Ivan; the numbers were Claude's. Built in PRs 253, 266 and 285.
Ivan described a scale from much hand-holding to none, and wants the game about two thirds of the way to none. The island should give the hints, and tips come when asked for, or after dying the same way twice. The first guided trip (D89) shrinks to six controls. Nothing on screen says that the first three trips are easier. The ways out are now found and not given: signposts point to them, and the map shows one only once it has been seen. On Gentle all of them are there from the start.

**D106. Low cover can be relied on, and the answer to it is somebody walking round.** 2026-12-29 14:37, picked by Ivan from the review (D104); the form was Claude's. Built in PR 256.
A shot used to have a 40 % chance of passing over a low wall, so cover was a gamble. A rule that can be seen is one to plan with. Staff who come round it can be heard and stopped. Different staff at one post give a fight parts to solve, instead of more of the same.

**D107. Going home crosses the island.** 2026-12-29 14:37, picked by Ivan from the review (D104); the form was Claude's. Built in PR 258.
Ivan wants players led through the whole map, the way IKEA does it, with the exit a little hard to find. So the way out nearest to the start is shut, and the loud ones bring staff. It changes the prices in D6. All stay open on Gentle and on the first three trips, because the first version took back what the quieter start had given new players. *Ruled out:* ways out that close as time passes, which nobody asked for.

**D109. Friends get commands and games, and no cheats.** 2026-12-29, from the list Ivan approved for D81; the rules were Claude's. Built in PRs 240 and 246.
Every command is checked again by each player's own copy of the rules, so a changed copy cannot give itself anything. A game makes the trip count for nobody, and going down in one costs a few seconds and never the trip: a game of tag should not end the evening. *Left out:* teams of two, which need a server.

**D110. Rupees found on a trip stay with the remains.** 2026-12-29 15:46, Ivan; the details were Claude's. Built in PR 277.
There is one try to fetch them, as for everything else. Until then rupees were the one thing dying could not take. What was saved before the trip is safe, a fare is paid out of the found rupees first, and the first three trips are spared. This changes D7.

**D111. A trip builds up, and no two are quite the same.** 2026-12-29 14:37, picked by Ivan from the review (D104); the form was Claude's. Built in PR 269 and the first half of PR 290.
Robots spent about a minute on a trip, and nothing changed before the eighth. Now a search party comes at three minutes and a stronger one at five, the cyclone lands at nine minutes instead of thirteen, and before that the wind uncovers two strongboxes. A line names their places and the map does not, because Ivan wants less hand-holding. The storm should push people out and not end the trip. From the fourth trip on some patrols and crates move and one road is closed. Ivan tried that and asked for more change, so cut cane, camps, carts and boats followed in the second half of PR 290. A first version of those made trips harder, and was undone.

**D112. Bosses are tuned by playing them, one round at a time.** 2026-12-29 15:46 to 18:03, Ivan; the numbers were mostly Claude's. Built in PRs 263, 268, 278, 279 and 296.
The Factor holds the certificate and had no trick to learn, unlike the other two bosses. He now fires into a wedge that can be stepped out of, and his armour does not count while he loads. Ivan then asked for about three times his health. *Ruled out:* counting hits double while he loads, which would take back much of what Ivan had asked for. The Cartographer was beaten before his first rocket, so his health went from 300 to 560, 850 and 1020. In the last round Ivan asked for fewer rockets more often once he is hurt, and for a ring that sometimes creeps after the dodo and can still be avoided. *In PR 301,* for all bosses, as Ivan asked, a bigger health bar, a hard rumble at first sight, and a swing up close that can daze.
*29 December, 23:19:* Ivan found the swing too weak and wanted all bosses doubled. Asked what that covers, Ivan chose everything, health too (PRs 345 and 348). Horde mode keeps its own boss health, because it was tuned separately.

**D113. What things do matters more than how many there are.** 2026-12-29 16:19 to 17:44, Ivan; the comparison was Claude's. Built in PR 288.
Ivan asked what could be learned from the items and creatures of Escape from Duckov. It has about 1,250 items and this game had 63, but the lack was felt in treasure: five kinds, the same everywhere. Ivan picked treasures that belong to a place, things with two uses, recipe pages, and short strong tonics. *For later:* lucky charms. *No answer:* a shelf to show treasures on. *Advised against:* sheer number. For creatures the lesson was that one body can wear many outfits, and Ivan said yes to clerks dressed and armed for each place (PR 306). Ideas are taken, and nothing is copied, as the brief demands.
*29 December, 23:27:* Ivan found the ship clerks' shotgun too harsh, and said nothing against the carbine, so only the shotgun got gentler (PR 353). On 30 December Ivan called it fair.

**D114. Moving should be a pleasure in itself.** 2026-12-29 17:00 to 17:05, Ivan by voice; the details were Claude's. Built in PRs 287 and 297.
Ivan said yes to dust, a squash on landing and a camera that looks ahead without jerking, then to a pack whose weight shows, a kick into the sprint and panting. Only what was missing was built, and it changes looks and sound, not rules. The camera follows ground really covered. *Ruled out:* following the keys, which jerks at every change of mind. *In PR 308:* ground that feels and sounds different, with sand 5 % slower. It was to be 7 %, until Ivan called the sandy walk to the wreck dull. *In PR 317:* a small push, a flinch and feathers when hit, and no more solid white flash, which had hidden the dodo. Horde mode has no push, because even a third of it made the crowd harder. At 18:50 Ivan liked the full pack and asked that walking with one drain a very little stamina. Claude stops that at half the bar.
*From 29 December, 23:32:* a dodo left standing tries to fly, fails and looks round embarrassed. That is Ivan's idea, with a line of speech that Ivan took out again after hearing it (PRs 354 and 379). Under a heavy pack stamina now comes back while walking, and what the pack takes shows as a dark end of the bar, to be paid on stopping. That too is as Ivan described it.

**D115. One button rolls and vaults.** 2026-12-29 16:59 to 17:02, Ivan by voice; the limits were Claude's. Built in PR 291.
Ivan wanted a vault over low cover as in Escape from Tarkov, on the button that rolls, at a cost of about a tenth of the pace. A roll into something low only ever bumped into it, so nothing useful is lost. The dodo can be hit on the way, or it would be a better roll. *Ruled out:* walls and windows, vaulting with a full load, and enemies who vault too, since going over is an answer to being surrounded.

**D116. Dodos can talk with their bodies.** 2026-12-29 17:05 to 17:08, Ivan by voice; the form was Claude's. Built in PR 292.
The idea comes from the game Peak: a wave, pointing, playing dead, a flight that fails, and more, some of which go wrong now and then. A quick press waves, and holding it opens a wheel. *Ruled out:* a key for each, because there are not enough; and real pushing when two dodos bump, because friends could block a doorway. *In PR 303:* a high five and a hug that the other has to accept, and dragging a friend who is down, slowly and still able to shoot. *Dropped:* pulling a friend up a ledge, because the island has none.
At 18:46, after trying them, Ivan asked for emotes that go on while moving and end only with a roll, that are funnier, and that mix when picked quickly, such as a bow held until the dodo lies dead (PR 321). *Ruled out:* a drawn animation for each pair, because there are over a hundred.

**D117. Looting takes fewer presses and less arithmetic.** 2026-12-29 17:09, Ivan by voice; the details were Claude's. Built in PR 295.
Several of the ideas Ivan agreed to were there already, so only the rest was built: sorting by type or value in turn, prices on squares with the best find in gold, and holding a button to take everything. One sort button and not two, because two do not fit on a phone. On a controller the trigger for taking only valuables also fired the gun. Ivan pointed that out, and PR 314 moves it to the button that searches.

**D118. A fallen enemy leaves something of its own.** 2026-12-29 17:10 to 17:44, Ivan. Built in PR 294.
Every body left the same round sack, which looked to Ivan like a coconut. Ivan wanted one for each enemy, drawn first, with only the best thing inside shown. Of three ways for it to lie there Ivan picked shut, and open once searched, which Claude had recommended because it shows which ones have been gone through. *Not picked:* always shut, and spilled open from the start.

**D119. Wood breaks, and cover that can be relied on does not.** 2026-12-29 17:14, Ivan by voice; the selection was Claude's. Built in PR 298.
Ivan asked how games handle damage to the world, and did not want anything on the scale of a big studio's game. Holes and dust on walls were there since D71. Crates, barrels and fences now have three looks, swapped as they take damage. *Ruled out:* real destruction, which costs too much to draw and to keep the same for friends. Sandbags and stone never break (D106), and in horde mode wood only splinters, so that its difficulty stays. Ivan then asked to hear and feel it as well, which came in PR 312.

**D120. Guns and reloading are to feel physical.** 2026-12-29 18:10 to 18:13, Ivan by voice. Built in PRs 309, 311 and 324.
Ivan said yes to reloads in beats with a sound for each, the body and the camera moving along, empties left on the ground, and less time when a round is still loaded. *Ruled out by Ivan:* a timed press that speeds a reload up. Also yes to a tiny pause on a hit, a hollow click when rounds run low, guns with weight, and a whizz when a shot just misses. The pause is only drawn, because stopping the game would stutter in a crowd and put friends out of step. Signs of low health are to be cosmetic only.
*From 29 December, 23:22:* Ivan wanted a magazine to fall even when it is half full, and to stay for a while. Rounds left in it are not lost, which was Claude's choice, because the wish was about how it looks and feels (PR 346). A near miss got a whoosh (PR 351).

**D121. Buildings tell who lived there.** 2026-12-29 18:32 and 18:56, Ivan. Built in PRs 320 and 328.
In the review Ivan had called the island too hollow. Ivan now linked some asset packs as loose reference for layout and objects, with the condition that the game keeps its own art direction. Nothing was downloaded or copied from them. The clutter never looks like something to search or to hide behind, so that it misleads nobody. Tall grass was to become much denser without costing speed. The first thick cane was up to 31 % slower on GitHub's machine and was held back. *Ruled out:* thinning it again, or accepting the cost, because Ivan had asked for both. All plants got a quicker way to be drawn instead.

**D122. Short writing is read by walking up to it.** 2026-12-29 14:37, picked by Ivan from the review (D104); the wording and the form are Claude's, and Ivan has been asked about the voice. Built in PR 319.
The best writing was on pages and not in play. Notes, notices and stakes show two lines as the dodo comes near, and staff who have noticed nothing mutter. They hint at who built the houses, which Ivan had wondered about. *Ruled out:* a button to read, which would stop play and compete with crates and doors; advice about the controls; and anything from the third launch, which is parked. All of it stays away in a fight, in horde mode and with friends.

**D123. A crowd behaves like a mass, and is no harder for it.** 2026-12-29 10:38, Ivan, placed low on the list; the details were Claude's. Built in PR 322.
A crowd that queues in a file reads as a line. Now a heavy blow is handed back through the rows, and whoever is stuck behind comes round the emptier side. Stumbles, tufts and pecks are drawn only, and never on somebody about to strike, because that has to be read at a glance. 2,000 scripted nights ended as late with it as without.

**D124. Friends share a night in the mill, with a purse each.** 2026-12-29 20:44, Claude's timing, from the review; Ivan had marked it for later (D104). Built in PR 329.
That a dodo who goes down loses its extra health is Ivan's rule. The rest is Claude's. Each extra dodo makes a shift 70 % bigger, because in the first version friends lasted longer than was fair. Whoever is not helped up in 30 seconds sits out until the shift ends. *Ruled out:* one shared purse, which one player could empty; sitting out the whole night, which is too long to watch; and hurting friends, because the rooms are too narrow.

**D125. A job that needs two is a grand piano.** 2026-12-29 21:32, Claude, from the review; Ivan had marked it for later (D104). Built in PR 331.
Two carry it to a way out while it plays, and cannot shoot meanwhile. One alone can drag it, slowly and out of tune. The tune tells everybody how well the two are doing. It is the review's heavy crate in a sillier form. *Left out to keep it small:* two levers to pull at once, and roles at the bell.
*30 December:* Ivan found the carrying fun, but thought the end of the trip a poor reason for it. From several ideas Ivan chose the Nest as its home (PR 372). Everybody on the trip gets one, and a second piano pays 350 rupees as before. *Not picked:* a party that only lets the band in, and the piano as bait.

**D126. The story is grown on a page of its own.** 2026-12-29 19:14 to 19:26, Ivan. *No change to the game.*
Ivan first thought of a page that shows the story as two timelines, what happened and what the player does, with each character at home, and then of a tree of questions whose answers make it grow. It exists as a private page. A branch should end in something a player can find, or nobody will ever see it; that was Claude's addition. *Not taken up:* a ready-made tool for writing story bibles, because most of it is meant for films. D50 still holds. Asked at 19:14, Ivan also confirmed that the island is made up, and only inspired by Mauritius.

**D131. Places are joined by paths, and stay as they were left.** 2026-12-30 01:19, asked for by Ivan; the rules were Claude's, made overnight. Built in PR 358.
The coast leads to the highlands and to the swamp, and the swamp to the ship. One clock runs through the whole trip. *Ruled out:* one big island, because only one place is ever played or drawn and that keeps it fast; a fresh copy at each visit, which would refill the crates; and a clock for each place, which would take away the cyclone's pressure. The maps stay the size they are.

**D132. Guns are tuned by Ivan's own hand, in an area made for it.** 2026-12-29 22:54, Ivan; the starting numbers were Claude's. Built in PRs 357 and 366.
Ivan wanted quicker barrels, a crosshair that opens less towards the top of the picture, tighter shots and thinner bullets, with sliders to set them. Enemies' bullets stay as thick as before, so that they can be seen coming. How a gun looks can be changed for the whole game at once. How it fires cannot, because friends must share the same rules. A shot that flies only as far as it is aimed, as in Escape from Duckov, is in the tuning area alone until Ivan has tuned it. Ivan calls the barrels good, and has not tried the shots yet.

**D133. The horde is a tight crowd to be led, in a mill with room to lead it.** 2026-12-30 15:33 to 17:32, Ivan; the numbers were Claude's. Built in PRs 401 and 405.
Ivan asked for staff who squeeze past one another, and for places to lead them round in circles, as in Call of Duty's zombies. Then for a tunnel, so that one way is dangerous and the other longer, and for rooms that are not squares, with corners and machinery to get caught on. The old mill had three square rooms. Pictures of a map from that game were for inspiration only. Ivan saw a draft and chose to build it. Prices, lights and where things stand are Claude's.
*Verdicts:* at 19:37 Ivan called the tighter crowd well done, hard but fair, because it asks for a plan. At 19:47 Ivan took back the part about difficulty: far too many enemies shoot from a distance, and shifts after 12 are practically impossible. A change that keeps shooters away until shift 12 was begun and stopped by the pause. By robots it barely changes how long one lasts. At 23:53 Ivan had got past shift 20. At 01:53 on 31 December, after playing the bigger mill, Ivan called the building practically perfect, and said its large open room is balanced by enemies who can shoot across it. That speaks against taking the shooters out.

**D134. Crowds are drawn more lightly, and then may grow.** 2026-12-30 15:30 to 15:35, Ivan; the numbers were Claude's. Built in PRs 389, 394 and 396.
Ivan picked simpler models for the back of a crowd from two pictures side by side, and asked for higher limits. The test room holds 500. Horde mode stops at 48, because a robot that only walks was surrounded by 80 every time in the old mill. Shared nights stay at 40.

**D135. The Dodomiser turns enemies into tiny dodos.** 2026-12-31 01:32 to 02:12, Ivan. *Idea only. Nothing of it is in the game, and there is no go to build it.*
A silly weapon for horde mode, to be built at the workbench from parts that are hidden with hardly a hint. What Ivan settled: the dodos are cute and mostly quiet, follow sloppily, and go up in feathers when shot, hit or run through. They no longer count as enemies and have a counter of their own. The gun can be used all the time, but overheats and then only coughs up feathers. Bosses never turn. The flock lasts from shift to shift and is shared with friends. Now and then one is golden, and is sold at the end of a shift to a buyer of whom only a gloved hand is seen. If the gun is never built, nothing mentions it. Several of the details began as Claude's suggestions.
*Its look:* of four models, a gramophone, a teapot, a carved dodo's head and an egg whisk, Claude recommended the dodo's head and Ivan chose the gramophone. Ivan first pictured a wave coming out of it, and at 02:12 turned that down for a whip: a string that is drawn to the enemies it points at and passes from one to the next. That chaining had been meant for the gun's upgrade, which now needs another idea.

**D136. What horde mode should get next.** 2026-12-30 23:53 to 2026-12-31 01:23, Ivan. *Notes only, not started, at Ivan's word.*
Written down after getting past shift 20, by moving carefully, sprinting only when pinned, timing rolls, using eggs and getting the power on early. Ivan wants to see which bonuses are active, and to tell them apart at the wall. Bandages are too slow to be of use in a crowd, so perhaps armour or something quick. Eggs could show in three dimensions what they do. The one that clears the room deserves a better effect and 800 rupees. After shift 20 there is nothing left to work for, so more guns on the walls and a second, big upgrade at the Rum Still. Upgrades should be seen and heard. And a macaque might jump on the dodo's back, to be shaken off by tapping a button.

**D137. The pause menu goes round the edges.** 2026-12-30 21:29 to 21:48, Ivan. *Built in PR 409, not merged.*
Ivan found the menu cluttered, with up to fifteen buttons of equal weight. From eight drawings Ivan chose the one that keeps the dodo in sight between named groups. What cannot be done in a place is greyed and not taken away, so that buttons keep their places.

**D138. No invisible walls.** 2026-12-30 13:37 to 18:22, Ivan; the plan is Claude's. *A plan only, waiting for a go.*
Ivan wants the edges of the world to make sense. Every edge was looked over, and a plan drawn for tangles of plants and roads that lead somewhere, with a lagoon and loops in its second version. A level of an old adventure game served as a lesson in shape, and nothing is copied from it. *Ruled out:* messages that tell one to turn back, harm at the edge, swimming, bigger maps, and fences.

## Open questions
- **Is the voice of the new writing right?** Ivan has been asked. The walk to the wreck is set aside, with its details fine for now (D91).
- **Does horde mode still need fewer shooters?** Ivan asked for it, then got past shift 20, then liked what they do in the bigger mill (D133). The half-finished change waits for an answer.
- **Why does the game freeze with hundreds of enemies?** On Ivan's Mac, 500 brought some 40 freezes of up to 2 seconds. Sound is the likely cause and not proven. The fix waits for the pause to end.
- **Is dev mode's building easier now?** PR 407 guesses at what Ivan found fiddly.
- **Which mouse cursor?** Thirty are drawn, and Ivan has not picked. Nothing is in the game.
- **Is horde mode fair for two to four people?** Its numbers come from scripted players.
- **How does it run on an iPhone?** The main mobile target. On 30 December Ivan called it extremely smooth, at about 52 pictures a second on Automatic, and good to read. What holds it below 60 is the last step of the picture, and a crowd in the new mill has not been measured on it. On the Mac Ivan's recordings show a steady 60 ([PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md)).
- **Is it too hard?** Scripted bots win about 2 raids in 12, which says little about people. Ivan has been asked and has not said yet.
- **What does it sound like?** Ivan has asked for a thinner shift bell and a tick for hits. Nobody has reported on the rest, including how the recorded guns and music sit with it.
- **Which branch does GitHub show first?** Still an old working branch, not `main`. Only Ivan can change it, and has been asked.
- **Are enemy throws, gun parts and the Chief Bailiff fair?** All pass tests. No person has reported on any of them.
- **How often should keys drop?** Needs people playing.
- **What do people ask the wiki?** Its search was taught with questions Claude thought of. Real ones will differ.
- **Do the colours work for people who see them differently?** There are settings for it since PR 96, held apart by a test. Nobody has tried them.
- **Are the highlands, the Tracker and the ship fair?** Nobody has reported on the first two. At the ship only the walk has been called dull. The Cartographer is on his third round after Ivan found him too easy (D112).
- **How does the public copy do with real friends?** It is online (D130). No friend is recorded as having played there yet.
- **Is the jitter between players gone?** Ivan saw it on a Mac and an iPhone. The fix is merged and on the page, and has not been reported on.
- **What took control away on Ivan's Mac?** Several causes were found and mended. None is proven to be the one.
- **Do borrowed gear, insurance and the trader's better prices make the game too easy?** Robots use none of them. No person has reported.
- **Is the zoom right?** Its speed and limits have not been reported on.
- **Which other game modes, if any?** Horde mode is built, alone and with friends (D66, D124), and duels and party games between friends (D109). Escorting the hen is an idea, and not approved to build.
- **Is horde mode the right difficulty, late in the night?** Ivan's words went from fair to practically impossible and then past shift 20, all in one evening and mostly in the old mill (D133). The shifts in the bigger mill have not been judged one by one.
- **What runs while Ivan sleeps?** Asked at 23:29. Claude offered a plan with hourly checks and a morning summary, and it waits for a yes.
- **Is a trip too hard now?** On 30 December robots got home from 43 trips in 100 on the coast, 36 in the highlands, 17 at the ship and 47 in the swamp, on Fair. Bosses have become tougher since the evening before. No person has reported on the whole.
- **Should a perfectly timed roll be rewarded?** Today it only gives a sign, and a medal the first time.
- **Does sneaking work well enough?** Ivan can now sneak away and says hiding in tall cane feels right (D99). Putting out lanterns still needed tuning when last tried, and clerks who stay on edge have not been judged.
- **Do the new sounds sound right?** Splintering wood, near misses and footsteps do, says Ivan. The puzzle and the piano have not been judged by ear.
- **How does the story go on?** The third launch waits (D50).
- **How do the new looks run on an iPhone, and in a crowd on the Mac?** Not measured. Ivan has a speed test page to run on both.
- **Where might more sounds come from?** Ivan asked at 09:59 to keep one tool in mind that makes sounds on their own Mac. Nothing is decided.
- **Does the turned camera feel right, and run well under thick trees?** Not reported on yet.
- **Do shots between two players land as they look?** Better by measurement, not reported on from real devices.
