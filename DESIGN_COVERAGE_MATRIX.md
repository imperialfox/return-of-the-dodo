# Coverage of the research dossier

Source: `research/Escape_From_Duckov_Visual_Study_Expanded.html`, read in full. Its screenshots are linked from other sites. Three could be opened (a daytime camp, a night storm, the warehouse screen) and were used for comparison only, never as assets. The rest were missing or on sites not reachable from here.

What the three showed that this game lacked, since added: tracers bright enough to read at a glance, calmer ground with less grain, colour that changes completely in a storm, and numbers floating off hits.

**Tested** means exercised in Chromium by a script or in a simulation test, as named. **Built** means present and seen running, without a test of its own. Neither means a person has judged it.

| Finding in the dossier | What this game does | Status | Evidence |
|---|---|---|---|
| Leaving is a decision the player owns | Three exits, each with its own price | Tested | Pirogue and culvert in browser; the cart untested there |
| Stakes are legible before leaving | The hatch lists kit, warnings and remains in a panel of its own beside Go up | Built | Screens reviewed |
| Death starts a second kind of mission | Remains, one trip to recover | Tested | Sim test; `saves.cjs` |
| A small safe slot softens loss | The gizzard, one slot to three | Tested | Sim test |
| No death spiral | Charity pistol, culvert is free | Tested | Sim test |
| Weight trades against movement | Four bands; overload allowed, noisy and slow | Tested | Sim test |
| Fixed map, varied encounters | Fixed island, seeded enemies, loot and hour | Tested | Sim tests |
| Locked rooms and keys | Three buildings, three keys that work once, better loot, marked on the map when you hold the key | Tested | `doors_tests.blood`, `tests/doors.cjs` on three devices; how often keys drop is untuned |
| Time pressure from weather | Search parties at 3 and 5 minutes, wind turns at 6, full cyclone at 9 | Tested | `rising_tests.blood`, `tests/coast.cjs cyclone` |
| Enemies as readable states | Idle, wary, investigate, search, combat, dazed, running away; the wounded break for cover or run for help | Tested in part | Sim tests, except breaking for cover |
| Tells before danger | Meter, "!", laser, snort and wind-up | Tested in part | Boar and clerk in sim tests |
| Alerts spread, tracking is not perfect | Calls to neighbours, last known place only; a search that checks cane, rooms and corners and is shared out; one or two go round to the dodo's side | Tested in part | Sim tests, 3,840 robot raids; no person has played against it yet |
| Crowds push, bunch at doors and ripple from blasts | Weight and closeness decide the push; small squash with spring back | Tested in part | Sim tests, 120 scripted horde nights before and after; no person has judged it yet |
| Senses: sight, sound, cover | Cone, noise by action and surface, cane hides | Tested | Sim tests |
| Limited sight, sound as second channel | Darkened world, noise rings, sound placed round the head, walls that muffle, a tread for each kind, murmurs, three echoes | Tested | `tests/ears.cjs` measures each ear, `hear_tests.blood`; rings and dark reviewed; not yet judged by ear |
| Learnable recoil on the reticle | Kick, drift and settle per gun | Tested | Sim test |
| Guns with distinct jobs | Five, three calibres | Built | Pistol only in browser |
| Ammunition grades and armour | Hard rounds, classes, wear | Tested | Sim test |
| Repair as an economy | Trader mends for a fee | Tested | Sim test |
| Precise aim rewards | A steady shot through the middle does 1.75 times the damage | Built | |
| Melee and stealth | Peck, decisive from behind | Tested | Sim test |
| Hiding places, lanterns, pebbles and bait, noisy ground | Hide, make a noise, or make it dark | Tested | Sim tests, `tests/sneak.cjs` |
| Boss with a way to read him | The Factor: a wedge to leave, a gun to wait for, a purse to knock down, a drawer that ends hiding | Tested | `factor_tests.blood`, `tests/factor.cjs`, `tests/coast.cjs boss`; fairness needs people |
| A third boss who asks for something else again | The Cartographer: a roof, a hit at the right moment, or nerve | Tested | `tests/cartographer.cjs`, `cartographer_tests.blood`; fairness needs people |
| A second boss who asks for something else | The Chief Bailiff: use the ground, not only bullets | Tested | `tests/chief.cjs`, `chief_tests.blood`; fairness needs people |
| Enemies that belong to a place | The Tracker hunts by scent, in the highlands only | Tested | `tests/tracker.cjs`, `tracker_tests.blood`; fairness needs people |
| Weather that changes how a raid is played | Clear, showers, mist, wind, with a forecast | Tested | `weather_tests.blood`, `tests/weather.cjs`; rain, frogs and far thunder measured for loudness, not heard by anyone |
| Lighting and shadow (left open by the dossier) | Shadows soft with height, sunbeams and daylight in rooms, lamps held in by walls, a sun that moves during a trip | Tested | `game/art/scene_tests.blood`, `tests/spots.cjs`, pictures of 15 places looked over; not judged by a person, speed not measured on a real card |
| Base upgrades open options | Four lines, two steps each | Tested | Sim test |
| Quests teach the game | Fourteen errands in order | Tested in part | First claimed in browser |
| Work that never runs out | Three small jobs at a time, from 24, on a second page of the errand board; fresh ones after each trip, no clock | Tested | Rules, and mouse, touch and controller in a browser; rewards not yet judged by a person |
| The story: mend the ship, go back for the others | Opening, wreck in the Nest, two makeshift parts, first launch, a hen who packs bandages; then the Chief Bailiff's Pendulum, another gearbox, second launch, a family of three who forage | Both launches tested with mouse, touch and controller (`tests/ship.cjs`) | The second launch has not been played by a person. The third and the last are not built |
| Items show why to keep them | "Wanted for" and "Needed to" notes | Built | |
| Useful friction, not busywork | Search takes time; hold to take all or only the valuables, store all, sort by type or value, a price and weight on each square, the best find and the first to leave marked | Tested | Browser, `tests/loot.cjs` on three devices |
| Status always readable | Health, wind, load, clock, rounds, bleeding; health also in the heading of pockets and map, which do not stop the raid | Tested | Browser screens, `design.cjs` pictures |
| Safe place feels different | Lamplit Nest with its own music, which grows from a scrape in the earth to an island hut as it is improved | Built (`tests/home.cjs`) | Music unheard; level 2 only adds to the hut until there is a grander stage |
| Difficulty as a contract | Three levels, chosen each trip, and four tweaks on top | Built | Untuned |
| Strong silhouettes, clear ground | See ART_DIRECTION.md | Built | Screens reviewed |
| A hero who reads at once whatever it wears | The dodo's plumage, eyes, scarf, springs and gun, rules 11 to 14 | Built | Seen at play distance in five sets of gear, still, walking, running, turning, aiming, firing, dead and in all four rolls, and four in one raid |
| Responsive controls and feedback | Fixed step, held presses, shake, hit marks | Tested in part | Feel needs people |
| Controller support | Every screen and action | Tested | Simulated controller |
| Phone play | Twin thumbs, large buttons, safe areas | Tested in part | Not on a phone |
| Many regions | Two: the coast and the highlands, chosen at the hatch | Tested | `highlands_tests.blood`, `tests/highlands.cjs`; balance not judged by a person |
| Walking between regions | Three links between the four places, on one trip and one clock; places are kept as they were left | Tested | `paths_tests.blood`, `tests/paths.cjs` on three devices; whether long trips are worth it needs people |
| Attachments and customisation | Seven gun parts in three places, seen on the gun; the Limelight is a rare find and undoes the dark while lit | Tested | `tests/parts.cjs` on three devices; balance untuned |
| Throwables | Powder, chilli cloud, burning rum, each drawn where it acts, and a powder tin that sticks; enemies throw too | Tested | `tests/throw.cjs` on three devices, the sticky one with a mouse and in simulation tests; enemy throws in simulation tests only |
| Achievements | Proof of life: 30 on three pages, a medal for each, no rewards, older saves credited | Tested | `proofs_tests.blood`, `tests/proofs.cjs` on three devices; not judged by a person |
| Clothes | Seven outfits, four sold and three earned by proofs, looks only | Tested | `clothes_tests.blood`, `tests/glass.cjs` on three devices; not judged by a person |
| Melee weapons | Five things to hit people with, in a place of their own, on the Peck key | Tested | `melee_tests.blood`, `tests/melee.cjs` on three devices, robots; not judged by a person |
| Food and drink | Tea and coconuts for wind, meals for slow health, and a light penalty for neither | Tested | `food_tests.blood`, `tests/food.cjs` on three devices, robots; not judged by a person |
| Recorded gunfire | One recording per gun by default, with a switch to the game's own in Settings | Tested | `tests/guns.cjs`; levels measured, not judged by ear |
| Recorded music | El Choclo as the theme, Tchaikovsky elsewhere, by default, with a switch to the game's own in Settings and credits under How to play | Tested | `tests/music.cjs`; levels and joins measured, not judged by ear or in Safari |
| Music that follows the danger | Draws back with a slow drum as a noticed enemy nears, a fight piece that comes forward, and a settling over seconds; never gives away what the player could not see or hear | Tested | `game/app/dread_tests.blood`, `tests/music.cjs`; levels measured, not judged by ear |
| A wiki, in the game and on GitHub | 13 pages from one source, a search that takes everyday words and typing slips, its own button on every device | Tested | `tests/wiki.cjs` on three devices, `wiki_tests.blood`; no real phone keyboard tried |
| Hotbar | Nine places: two for guns only, seven for things to use or throw, arranged by the player | Tested | `tests/bar.cjs` on three devices, `bar_tests.blood`; no real controller or phone tried |
| Things to fidget with | A twirl while standing still, a burst out of a roll, kills in a row, rupees that spin into the pocket, pick-ups that sound like what they are | Tested | `tests/fidget.cjs` on three devices, `burst_tests.blood`, `fidget_tests.blood`; robots saw no change in balance; the sounds have not been judged by ear, nor a real controller or phone tried |
| Moving through cover, not only round it | Vaulting over low things with the button that rolls | Tested | `over_tests.blood`, `tests/over.cjs` on three devices; feel and balance not yet judged by a person |
| Something to find and play with that nobody mentions | A row of barriers in the wood on the coast. After ten clean vaults in a row a faint count appears, and a silly thing done there gives easy legs. Left out of the wiki on purpose | Tested | `hurdles_tests.blood`, `tests/hurdles.cjs` on three devices; not yet played by a person |
| A dodo that feels walls | Bump, push, slide and lean, with a thud for each of five materials and a nudge in the controller | Built | `walls_tests.blood`, `tests/walls.cjs`, and seen up close and at play distance; the sounds have not been judged by ear, nor a real controller tried |
| Peeking round a corner | Aim at the end of a wall: head out, picture over, noticed at 40 % of the speed, a shot steps out first | Built | `peep_tests.blood`, `tests/walls.cjs`, and seen up close and at play distance; balance not tried by a person |
| Rebinding | 31 keys and 15 controller buttons, changed from Settings | Tested | `tests/keys.cjs mouse`, `pad`; no real controller tried |
| Reports of what went wrong | A button and a key, and by itself after a crash: the last half minute with a note, played back exactly in the same build. Owner's copy only | Tested | `tests/tape.cjs` on three devices, `reel_tests.blood`; not yet seen from the real page |
| Watching trips again | The last twelve, whole, with jumps; also from a file. Owner's copy only | Tested | `tests/shelf.cjs` on three devices |
| Kept moments | Eight, and one more for where you went back from. Owner's copy only | Tested | `tests/shelf.cjs` |
| A record of balance | How each trip ended, where, with what, and what it was worth, in the page's database and added up in the game | Tested | `tests/shelf.cjs`; no real trips in it yet |
| Powder barrels | Red barrels on both islands that go off when shot, burnt or blasted, one lighting the next | Tested | `kegs_tests.blood`, `tests/traps.cjs` on three devices; how many and where not judged by a person |
| Boobytraps | A rope and a tin, jar or bottle, from the hand or the pockets, taken up again if unused | Tested | `kegs_tests.blood` (staff, friends, PvP), `tests/traps.cjs` on three devices |
| Engines | The mill's opens a strongroom, the sawmill's fills a fourth way out; loud, one per island | Tested | `kegs_tests.blood`, `tests/traps.cjs`, `tests/highlands.cjs` on three devices |
| First-time help | Offered to a new dodo: one quiet trip that teaches six controls, one thing at a time. The others are named once, when first needed, and a death is explained when asked or after the same one twice. Can be skipped, and taken again without touching the real game | Tested | `first_tests.blood`, `advice_tests.blood`, `tests/ropes.cjs` on three devices; not judged by a new player |
| Horde mode | Ten shifts or endless in a mill of its own: gates, guns, an engine, teas, a bench, eggs, a new enemy | Tested | `horde_tests.blood`, `tests/horde.cjs` on three devices, a scripted player that lasts 4 to 7 shifts; not judged by a person |
| Horde mode with friends | Up to four in one night: own purses, shared gates and engine, bigger shifts, down, out for the shift and back | Tested in part | `nightcrew_tests.blood`, `tests/nightcrew.cjs` with two players, `tests/lobby.cjs` for the way in; scripted players alone, two, three and four. Nobody has played it between two homes, nor on a phone |
| Test room shortcuts | Every named place, both bosses, weather, light, slow and stopped time | Tested | `tests/lab.cjs` on three devices, `lab_tests.blood` |
| Live readout | Frame rate, longest wait, device, what is held, press to picture, a friend's delay | Tested | `tests/tape.cjs`; the friend's delay waits for co-op to provide it |
| Photo mode | From the pause menu or `/photo`: the world waits, the camera goes round the dodo, four ways to look, four lights, three borders | Tested | `photo_tests.blood`, `tests/photo.cjs` on three devices; not tried on a real iPhone or controller |
| Light motion blur, fast things only | A smear behind the dodo in a roll or a run, a charging boar, a thrown coconut; the island stays sharp. High and up, with a switch under Graphics | Tested | `trail_tests.blood`, `tests/graphics.cjs`; compared with the example Ivan picked; not timed on an iPhone |
| Short writing during trips | 44 notes, notices and stakes in four places, two lines each that take turns by trip, and staff who talk to themselves; never in a fight, in horde mode or with friends | Tested | `scraps_tests.blood` in `game/art` and `game/app`, `tests/scraps.cjs` on three devices; the wording is waiting for Ivan's opinion |
| A job for two: the grand piano | One on each of the four islands on shared trips only; two carry it, a shot drops it, it plays Swan Lake and staff come; brought home it stands in the Nest and is played a note a press, two at once; 350 rupees for whoever has one | Tested | `heavy_tests.blood`, `encore_tests.blood`, `tests/encore.cjs`, `friends_tests.blood`, `tests/piano.cjs` on three devices with a stand-in friend; not yet tried by two people |

## Where it departs on purpose
Overload slows rather than stops. The loud exit rings a bell. The safe slot is small and grows. The hero has a beak and uses it.
