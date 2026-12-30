# The public copy

The game for friends, with the relay that joins them, at one address on Ivan's own Cloudflare (free plan). Ivan's private page is separate and is not changed by anything here.

- **Releasing:** put the full id of a commit on `main` in `release.txt` and merge that. Cloudflare builds that commit and nothing else, so later merges do not reach friends by accident. Going back is the same with an older id. Release a version when Ivan says it is ready.
- **Why a commit is named:** Cloudflare starts a build after a merge of 20 commits or more whatever its settings say. Then it makes the same version again.
- **What is left out:** the gun recordings of the private page (not free to pass on). Friends hear the free ones in `guns/`, which follow `main` like the page for friends. Measuring of play needs the private page's database, so nothing is recorded here.
- **Settings on Cloudflare:** branch `main`, build watch path `site/release.txt`, builds for other branches off. The free plan has 3,000 build minutes a month.
- **What the build brings itself:** Cloudflare's machine has no clang and no wasm-ld, which Blood needs, so `build.sh` unpacks Ubuntu's own packages in the home folder, each checked by its SHA-256. A machine that has both uses its own.
- **For friends:** `friends/friends.html` is the page at `/friends`: joining by link, the controls, and what a Steam Deck needs. It is not part of the game, so a change to it goes out with the next build without a release.
- **Trying a change:** `HERE=1 sh site/build.sh`, `npm install` in `relay/`, `node tests/site.cjs`.

## Gunfire
Ivan picked these six by ear. All are CC0 (public domain): free for any use, with no credit needed. Each was trimmed, faded out and set as loud as the recording it stands in for.

| Gun | File | From |
|---|---|---|
| Ti-Kreol | `pistol.mp3` | [Single Pistol Gunshot 4.2](https://freesound.org/people/morganpurkis/sounds/391846/) by morganpurkis |
| Triplicate | `smg.mp3` | Carl Gustav M45 in [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney; more depth and a longer ring added |
| The Dissent | `shotgun.mp3` | [Shotgun Shot 03](https://freesound.org/people/MATRIXXX_/sounds/473846/) by LilMati |
| Overseer | `carbine.mp3` | [Single Gunshot 5.3](https://freesound.org/people/morganpurkis/sounds/391180/) by morganpurkis |
| Long Sunday | `rifle.mp3` | [Sniper Rifle](https://freesound.org/people/SuperPhat/sounds/514228/) by SuperPhat |
| Second Opinion | `revolver.mp3` | [Single Gunshot 4.2](https://freesound.org/people/morganpurkis/sounds/384687/) by morganpurkis |

## Music
The pieces in `music/` are from www.classicals.de under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/): free to share with credit, not for money. Played by Gregor Quendel; Swan Lake, Act II is a recording released by the European Archive. Changed: volume evened out, silence trimmed, cut into pieces by `scripts/cut-music.sh`. The credits in the game must stay.
