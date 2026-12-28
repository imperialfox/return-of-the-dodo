# Saves

One line of text: `DODO <version> <checksum> <json>`. Made, checked and understood only in `game/sim/save.blood`; the browser just stores it.

- **When.** On every meaningful change in the Nest, every 8 s in a raid, and at once when the page is hidden or closed.
- **Where.** IndexedDB, two slots written in turn, each with a counter. If IndexedDB is missing, local storage; if that is missing too, memory only.
- **Loading.** Newest first. A save must pass the checksum, decode, and hold possible values (sizes, ids, positions) before anything is replaced. If the newest fails, the other is used and the player is told. If both fail, a new game starts and the damaged text is kept under `damaged`.
- **Raids** resume where they stopped, paused.
- **Copies.** The nest panel saves the same text as a file and loads it back.
- **Settings** are separate, so a new game keeps them.
- **The test room** is never saved. The real game is set aside whole while it is open, and that is what gets written if the page is hidden or closed.

## Changing the format
Raise `SAVE_VERSION`, and convert older versions in `load_text` before decoding. Version 1 is in players' browsers from 2026-12-28. There is no conversion code yet because there has been no change.

## Limits
The checksum catches damage and casual edits, not a determined cheat. Browsers may clear storage for sites that are not visited; Safari does so after a while. If saving fails, the player is told once.
