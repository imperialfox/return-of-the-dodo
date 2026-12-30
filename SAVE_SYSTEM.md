# Saves

One line of text: `DODO <version> <checksum> <json>`. Made, checked and understood only in `game/sim/save.blood`; the browser just stores it.

- **When.** On every meaningful change in the Nest, every 8 s in a raid, and at once when the page is hidden or closed.
- **Where.** IndexedDB, two slots written in turn, each with a counter. If IndexedDB is missing, local storage; if that is missing too, memory only.
- **Loading.** Newest first. A save must pass the checksum, decode, and hold possible values (sizes, ids, positions) before anything is replaced. If the newest fails, the other is used and the player is told. If both fail, a new game starts and the damaged text is kept under `damaged`.
- **Raids** resume where they stopped, paused.
- **Copies.** The nest panel saves the same text as a file and loads it back.
- **Moving to another device** (`game/app/ferry.blood`, `web/ferry.js`). Only on the owner's page, where there is a private database. The save goes there under a code of six letters and figures, squeezed to about 0.5 KB at home and 4 KB on a trip. Five are kept, for a day at most. The QR code (`game/app/qr.blood`) holds only the page's address, because a page inside claude.ai is handed nothing but a short name after the `#`, and a trip does not fit in a code a phone can read. So the game looks for something sent in the last half hour by another device and offers it. Nothing is replaced until the player has seen both and chosen, and what was there is first written to the shelf as "Before the move" (the last three stay). If that cannot be written, nothing changes. The address is in the document `ferry/home`, not in this repository; without it only the typed code shows.
- **Settings** are separate, so a new game keeps them. Settings from before keys could be chosen get the usual keys, settings from before gunfire could be chosen get the recordings, the same goes for music, settings from before the hotbar get the usual one, those from before the Ship's Log have its newest entry still to read (`log` counts the entries read), those from before a limit on pictures a second get none (`cap`, with `decked` for whether a Steam Deck has had its settings), those from before there were three health bars get the tail plume (`pulse`), and all keep everything else (`dodo_read` in `game/app/root.blood`). A new field needs the same care, or everyone's settings fall back to the defaults.
- **Horde mode** is never saved either, and sets the real game aside the same way. Only the furthest shift of each kind is kept, with the settings (`Settings.best`).
- **The test room** is never saved. The real game is set aside whole while it is open, and that is what gets written if the page is hidden or closed.
- **Something being tried out** (an address ending in `#try-rum-still` and the like, see `game/app/trial.blood`) sets the real game aside in the same way, and until it is back the host writes no save, night, trip or kept moment at all (`held` in `web/store.js`). The same dodo may be out on a trip in another tab, and the copy this page read when it opened must not be written over that. On leaving, what is stored is read again.

## Changing the format
Raise `SAVE_VERSION`, and convert older versions in `load_text` before decoding. Version 1 is in players' browsers from 2026-12-28. Version 2, the same day, gave every item a `fit` field for gun parts; version 1 text has it written in before decoding. Version 3, the same day, added `doors` to a raid: which locked rooms stand open. Older raids get their rooms filled, and none open except where the dodo, an animal or loot would be walled up inside. `tests/data/` holds two real saves from each older version, one at home and one mid-raid, and `tests/parts.cjs` loads them all. Keep them, and add a pair whenever the version goes up. Version 4, still the same day, added a second place to go: `place` in the profile, `map` in a raid and in remains, and two errands. Everything older belongs to the coast (map 0). New errands always go at the end of the table, and `more_errands` gives them to older dodos. The piano in the Nest (`grand`) is an optional field, like `known`: a save without it means no piano, so the version stays at 16.
 Version 5, the same day again, added the ship's three errands and no field: which parts are fitted, and whether she has flown, is read from how far those errands have been counted (`game/sim/ship.blood`). Their words, prices and rewards can change freely; their places in the table cannot.

Version 6, the same day, gave the dodo in a raid a stomach: `fed`, `meal` and `brisk`, written in after `latch`, the last thing a dodo had. Older raids start as if it had just eaten.

Version 7, the same day, keeps a list of proofs: `proofs` in the profile, one bit each, written in after `wiser`, and another in the raid's tally for what that trip has proven. An older dodo is given those its numbers and errands show, without a word (`Profile.owed`). The places in `PROOFS` (`game/sim/proofs.blood`) are fixed; new ones go at the end.

Version 8, the same day, gave the dodo a sixth place to wear things, for a melee weapon. It is the last in `worn`, so the first five keep their numbers; older dodos have it empty. Added wherever the list is five long, in saves and recordings alike.

Version 12, the same day, added the second launch's two errands and an item, the Pendulum, and no field. The last errand counts to two: one for the gearbox, two for the launch. Version 11 is Lost property: `aside` and `lent` in the profile (`before_loan`). `tests/data/save_v10_*` are from the build before it.

Version 13, the same day, added Madame Rale's small jobs: `chores` in the profile, written in before `jobs` (`before_chores`). It is empty, or three papers, each a row of `chore_table` and one more (0 for a bare nail) and a count. The rows keep their order; new ones go at the end. Somebody who had already come home once finds three waiting; a new dodo gets them after the first escape. `tests/data/save_v12_*` are from the build before it.

Version 14, the same day, added clothes: one number, `clothes` in the profile (`before_clothes`). Its lowest eight bits say which outfit is on, and the bits above them which were bought; earned ones are read from the proofs. The places in `OUTFITS` (`game/sim/clothes.blood`) are fixed; new ones go at the end. The step looks for the field and not at the version. It was built beside 13, so `tests/data/save_v12_*` are from before both.

Version 15, 2026-12-29, added tweaks on top of the difficulty: one number, `tweaks` in the profile, written in before `clothes` (`before_tweaks`). Three bits for each of four tweaks, 0 where nothing was changed (`game/sim/tweaks.blood`). Their places are fixed; new ones go at the end. `tests/data/save_v14_*` are from the build before it.

Barrels, traps and engines, the same day as 14, needed no version: a raid may carry a `rig` (which barrels have gone, the ropes that are laid, the engine's steam), and one without it is a raid from before, with every barrel standing, the engine cold and the strongroom filled and shut. If the dodo, an animal or loot stood where the strongroom is now, it is open. A rope with nonsense in it is refused with the rest of the save.

Walking between places, 2026-12-30, needed no version either: a raid may carry `left`, one entry for each place it has walked out of, with its staff, its crates, its doors, its rig, and what the dodo had seen and paid there. A raid without it has stayed in one place. At most three entries, none twice, and none for the place the raid is in, or the save is refused.

## Limits
The checksum catches damage and casual edits, not a determined cheat. Browsers may clear storage for sites that are not visited; Safari does so after a while. If saving fails, the player is told once.

## A night in horde mode

A night is written under the key `night`, apart from the two save slots, every 8 seconds and when the page is hidden. It is a still (`game/sim/reel.blood`), so it is checked and brought up to date by the same steps as a recording, and one this build cannot read is not offered. It is forgotten when the night ends. The player's own save never holds any of it.
