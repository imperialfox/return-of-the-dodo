# Technical architecture

## What Blood offers for the web (checked, not assumed)
Blood 0.0.25 compiles to `wasm32-unknown-unknown` with **no imports at all**. Its own `pkg/ui/web` is a host for 2D interfaces, not a 3D engine, and there is no WebGL binding. So the module owns everything that can be computed, and a thin host draws it.

```
devices ── input.js ──► f32/u32 arrays ──► dodo_frame ──► arrays ──► gl.js, audio.js
                                            │
                    game/app   screens, input meaning, sound cues
                    game/art   meshes, textures, animation, camera, particles
                    game/sim   rules, world, AI, items, economy, saves
```

| Part | Lines (approx.) | Job |
|---|---|---|
| `game/` Blood | 9,800 | Everything that decides, places, animates or lays out |
| `web/` JavaScript | 1,500 incl. shaders | Browser APIs |

## The boundary
State lives in one `App` value behind a `std.hot` handle. Slices cross as pointer and length in buffers the host allocates with `blood_alloc`. Exports: `dodo_new`, `dodo_frame`, `dodo_mesh`, `dodo_paint`, `dodo_font`, `dodo_read`, `dodo_write`, `dodo_say`, `dodo_floats`, `dodo_words`, `dodo_bytes`. `dodo_debug_warp` and readouts 9 and 10 exist for tests.

## Time
The simulation runs at a fixed 60 steps a second (`sim.TICK`), is seeded, and gives the same raid for the same seed and inputs. Drawing interpolates between steps. Presses are held until a step has seen them, so none are lost at low frame rates. A frame never tries to catch up more than 0.1 s.

## Drawing
- Every model, the terrain and the noise are generated in Blood at load. There are no image or model files.
- Blood emits instances (20 floats each) grouped into runs; the host issues one instanced draw per run.
- Passes: sun shadow (2048), world to a packed float buffer (R11F_G11F_B10F, no alpha; RGBA16F where that is missing) with 4x multisampling where offered, ambient occlusion, bloom, then a grade that also paints out what the dodo cannot see from a 256-direction sight map.
- Light: `lit` in `web/shaders.js` is the one place where anything is lit. At full quality a shadow first asks how far above the ground its caster is (the shadow map read as plain distances through a second sampler) and spreads its eight taps by that; open sun takes two, faces turned from the sun none, and lower quality steps keep the old four. Sunbeams are the second channel of the ambient occlusion pass, marched through the shadow map inside `uRoom` only. A lamp is twelve numbers, the last four the room that holds it in (`Scene.lamp`). A run marked 4 is drawn into the shadow map and nowhere else (`Scene.shadow_of`), which is how a lifted roof still shades.
- The world is drawn at up to 2.4 million pixels and scaled up; the interface is always at full resolution. `Host.pace` eases down an eight-rung quality ladder when frames come late: one small step for a few late ones, never past 86% of the width and height, and larger steps when the card is slow all the time. After four quiet seconds it tries one step sharper; a try that fails doubles the wait, up to two minutes. When even the plainest step buys nothing it gives the picture back and looks into it again after 30 seconds, then ever more rarely. Late frames our own code caused do not count as a few late ones. On a screen faster than 60 Hz it tries for 120, going no lower than half the pixels, and gives the picture back if that does not get there.
- `Scene.gather` ends each picture by putting all instances of one model together, so a crowd is as few draws as one animal.
- `Renderer.rehearse` draws one of every model, with every effect and with plain and smoothed edges, at 64 by 64 behind the loading screen. Browsers put off part of that work until something is first drawn, which would otherwise fall in the middle of a raid.
- `gauge.js` measures play and saves how fast it ran, and any loss of control, to the page's database, for the owner only. `dodo_floats(12)` tells it what the player asks of the dodo and what the dodo does. See PERFORMANCE_REPORT.md.
- `tape.js` keeps reports in the same database, collection `reports`, the newest 40. See "Recordings".
- If the browser takes the graphics context away, everything is rebuilt from Blood. This path has been written but not exercised.

## Interface
Immediate mode, in Blood. One "chosen control" is shared by pointer, thumb and controller, so every screen works with all three without separate layouts.

## Recordings
A raid is a pure function of where it stood and what was pressed, so a recording is a still of the whole raid (`game/sim/reel.blood`, JSON without the world, which the seed rebuilds) and one packed `Intent` a tick.

- `game/app/tape.blood` records raids for one and the test room, with a fresh still every 900 ticks and after anything that changes the raid outside a tick. A shared raid is not recorded: a report from one has the events and the note, and nothing a friend did.
- `game/app/watch.blood` plays one back. `dodo.replay(raid)` in the console starts it with the `raid` of a report. It holds to the last bit only in the build that made it, so a report carries the commit.
- `web/shelf.js` keeps whole trips, on this device only: the same words with a still a minute. Watching compares the raid with each still and starts from the still where they differ, so a recording from another build comes right again once a minute. Never let a `Still` lose or gain a field without expecting older recordings to be refused.
- What each trip came to (`Tale` in `game/app/shelf.blood`) also goes to the database, collection `trips`, one small document each. `back` counts returns to a kept moment, so leave those out when judging balance.
- After a trap the wasm memory is still there, so `dodo_last_tick` hands over the tape up to the tick that broke.
- A report is kept only if the page may write `reports/owner`, which only the page's owner may.

## Several dodos in one raid
The rules handle up to four, and copies of the game can share one raid.

- Rules are written about one dodo, `s.me`. The others wait in `s.seats`, and `s.sit(i)` swaps one in before a rule about them runs. Alone there are no seats, and a raid plays out exactly as it did before. See `game/sim/crew.blood`.
- `s.tick_all` takes one `Intent` per dodo. Every copy given the same seed, profiles and intents reaches the same raid, whichever dodo its screen follows (`s.home`). So go through seats by number, and never let a rule depend on who happens to be sitting.
- The exception is `Mob.shown`, which is about one screen. No rule may read it in a shared raid.
- Each animal is after one dodo at a time (`s.after`). Weather, difficulty with its tweaks (`Sim.host_tweaks`) and whether dodos can hurt each other (`Sim.pvp`, from their Settings) follow whoever started the raid. That last one is sent with the start, not read from each player's own Settings, or the copies would part.
- A sound cue is nine numbers (`Heard` in `game/app/ears.blood`): kind, loudness, left or right, two details, in front or behind, how much wall is between, how far, and the sort of room. Blood decides all of them; `Sound.ears` in `web/audio.js` only turns them into what each ear gets.
- What a player does from a panel in a raid is an `Order` (`game/sim/order.blood`), given with `App.tell`. Alone it is carried out at once. In company it travels with that tick's intent.
- A tick of one player's intent and orders is a `Turn`: three words and one more per order. Turns are all that is sent. Anything that comes from another copy is checked before use.
- `Party` (`game/sim/party.blood`) keeps the copies in step. Its `truth` moves on once everybody's turns are in; the screen shows a guess carried on from there, so your own dodo never waits. News makes the guess again. After a second without news the raid waits, unless that player is known to have left.
- The host side is eight calls in `web/bridge.js`: `profile`, `setOut`, `news`, `heard`, `left`, `back`, `release` and `shared`. `shared().mark` must be the same number everywhere at the same tick.
- A night in the mill together is a shared trip with another beginning. The one in charge sends one number, `f`: 1 if friends can hurt each other, plus twice the outing (0 the island, 1 ten shifts, 2 endless). `App.set_out` then sets the real game aside in `kept`, as for one player, and starts `Sim.night_crew` (`game/sim/nightcrew.blood`). What belongs to one dodo in a night (teas, the run of kills, what it has bought) is in `Seat.night` and is swapped in by `Sim.sit`. With one dodo none of this runs, and a night alone is the same to the last bit as before.
- What your own dodo did is heard at once, and so are its hits (`Event.hint`), whose certain twin is dropped when it comes. Everything else is heard when it is certain, so a guess that was wrong makes no noise.
- Other dodos are drawn as they really were a moment ago (`Party.past`), on a clock that runs evenly just behind the news (`Then`). Animals are still drawn where they are guessed to be.
- A shot or a peck at another dodo is judged against where the shooter saw it. Each `Turn` says how many ticks old that view was (`seen`), and the rules remember everybody's last 32 ticks (`Sim.past`, `Sim.seen_by`). Nothing older than 24 ticks, 0.4 seconds, counts. A roll beats the shot if it was in its safe part either then or now. `tests/duel.cjs` counts hits shown against hits that were real.
- In company the spread of a shot hangs on the tick and the dodo (`Sim.shot_luck`), not on the raid's one line of random numbers, which the shooter's copy cannot know yet.
- Two ways to carry it, with the same face to `web/main.js`. Without either, the game never mentions other players.
  - `web/post.js` uses the page's live room, for two people signed in and invited to a private page. Each player keeps one note there and rewrites it 30 times a second, with every turn the others have not confirmed, so a lost note costs nothing.
  - `web/wire.js` uses the relay in `relay/`, for up to four, at the address in the page's `relay` meta tag (empty: not used; `here`: the page's own address, as on the public copy in `site/`). People meet by a link that ends in a code.
- The relay (`relay/hall.js`, run by `relay/worker.js` on Cloudflare) knows nothing of the game. It puts every message in one order and keeps them until everybody has left. That order is what settles where somebody who dropped out stopped, and on which tick they are back.
- Coming back, after a reload or a phone's nap, is a fresh copy told the whole raid from the start (`Party.hold`, `back`, `release`). Over the live room there is no coming back.
- After six seconds of silence a player counts as gone. Their dodo stands there, staff ignore it, and it is no hope to a friend on the ground. Nobody waits for a player whose own trip is over.
- The machines' clocks are kept level by slowing whoever is ahead (`web/pace.js`). Otherwise one of them would guess everything and the other nothing.
- Things in the world that change in a raid are in `Rig` (`game/sim/kegs.blood`): barrels as one bit each, ropes, and the engine's steam. It goes into saves and recordings alike, and `World.take_away` and `set_kegs` keep the walls that feet, eyes and shots use in step with it.
- What players do to the trip and to each other from the command line is the deed `.Call`, and what they say is `.Word`, two letters to an order (`game/sim/house.blood`, `Sim.house`). `Sim.heed` checks every one of them again in every copy, so a changed copy of the game cannot turn cheats on by itself: only `Sim.keys`, the seat in charge, may, and only what they allowed goes for anybody else. None of it works where `house.lab` is off, and nothing turns that on yet: cheats stay in the test room, which cannot be shared so far. Where it is on, the first cheat makes the trip void for all still on it (`house.void`), and each page then puts back the profile it set out with (`chat.before`).
- Duels and party games are one `Match` (`game/sim/match.blood`, `Sim.house.game`), started by the seat in charge with `CALL_PLAY` and run by `Sim.match_tick` in every copy; `Match.print` is part of what the copies compare. Starting one makes the trip void, clears the staff, shuts the exits and stops the cyclone. In a game nobody dies: `Sim.falls_out` answers before `Sim.harm` ends a trip. `Sim.leashed` takes away what a player may not do just then, such as moving during the countdown. A new game is a `PLAY_` number, a tick function, a name in `game/app/games.blood` and a row in `HARMLESS`.
- Whoever has finished their own trip is waited for by nobody, so their words are no part of the truth: `Party.overhear` picks them out as they come in.
- Kicking, locking and handing over in the Nest go through the host side (`App.ask_page`, `act` in `web/post.js` and `web/wire.js`); the relay does them only for the first in line. Colour, vote and talk there travel with where a dodo stands (`App.badge`).
- An emote is the call `CALL_EMOTE`: a number in `sim.EMOTES`, which travels, so new ones go at the end. Alone it goes the same way with no seats, and in the Nest its number and a count go in `App.badge`, because each copy there has only its own dodo. Whether a silly one goes wrong is read off the tick, so every copy sees the same fall. Dodos bumping into each other (`game/art/prank.blood`) is drawing only: the rules let them pass through one another, so nobody can block a doorway and a prediction never has to be taken back. The second dodo of `#try-friends` is a `Guest` moved by `game/app/pal.blood`, and no rule knows of it.
- Emotes stack: one begun within `STACKS` ticks of the last goes on top of it (`Pose.then`), at most three deep, and `Pose.now` takes away what is over. The rules know only the numbers and the times. What a mixture looks like is `game/art/emote.blood`: those underneath are frozen at their best moment (`frozen`), the parts are added up (`with`), and `mixed_up` and `dance_with` hold the ones that are more than their sum. A new emote needs `shape_of`, a best moment, and nothing else to go with all the others.
- High five and hug are offers that last until two dodos near each other hold out the same one. On a trip `Sim.greet_tick` decides that in every copy; in the Nest and in `#try-friends`, where the others are in nobody's rules, `App.greet_guests` does it for the picture only. What becomes of an offer (`FIVED`, `HUGGED`) cannot be asked for.
- Dragging (`game/sim/drag.blood`) is a rule, as it moves another dodo: `CALL_DRAG` sets `house.drags`, `Sim.drag_tick` pulls after everybody has moved, and both are part of what the copies compare. The one who drags sees the friend where their own copy pulls them, not where the news last had them. `#try-drag` is a local trip with two seats and no second player.
- The piano (`game/sim/heavy.blood`, `Sim.house.piano`) is there only when a trip has more than one seat, so alone nothing about it runs. `deploy_crew` stands it in its place on each island (`PARLOURS`), `Sim.piano_tick` moves it after everybody has moved, and `Piano.print` is part of what the copies compare. An end is taken and put down with the ordinary button (`Focus.Piano`), so it needs no order of its own. It goes to the middle of its two carriers and they to its ends, a little each tick, which makes pulling opposite ways a draw. The picture (`game/art/piano.blood`) stands between the carriers as they are drawn. In `#try-piano` the second seat gets its wishes from `App.griff`. A new island needs a row in `PARLOURS`; a rules test checks that it can be reached and got to every way out but the narrow one.
- Brought home, it is `Profile.grand` (optional, so older saves load and the save version stays), bit 128 of what `Sim.looks` says about a Nest, and two more stations in `nest_for`. In a friend's Nest the friend's bit counts. Playing it is no rule: `game/app/encore.blood` keeps the place in the tune, and `App.badge` carries the last note and how many there have been, so every copy in the Nest sounds each once.
- When news proves a guess wrong, animals and your own dodo are drawn going on as they were and glide to the right place (`App.slide`, `lean`, `unlean`). Only the picture moves; the rules never see it.
- `web/rough.js` makes this machine's connection bad on purpose: late, losing messages, or cutting out. The switch is in the "Play together" panel on a private page.
- More dodos meet more staff and find more (`Sim.crowd`), and bosses take half as much again for each extra one.
- A dodo out of health in company goes down for 30 seconds, and a friend can help it up in 4. Alone nothing has changed.
- After a raid the party stays together (`App.company`). The shared Nest is a picture, not a shared simulation: every copy runs its own Nest with only its own player's things, so no rule has to guard anybody's stash. What travels is where each dodo stands and what it wears (`Sim.looks`, nine whole numbers, checked in `Guest.told`), in the same note or over the relay (`at`). `game/sim/company.blood` lays out a chest for each and `Scene.callers` draws the friends. The ninth number also carries how far the Nest is improved (`home_stage`), so everybody in a shared Nest sees the stage of the one in charge; a copy from before that sends 0, bare earth.
- In the "Play together" panel a player is ready (`open`); in the Nest they are only about (`stay`); `close` leaves. Everybody has to be ready before the one in charge can set out. Order of arrival gives the seat, the colour and the chest, and lasts until somebody leaves.
- A shared raid is saved as if played alone, so if there is nothing to come back to, a player goes on with it by themselves.

## Known compromises
- The save is a full JSON text of about 30 KB in a raid, written every 8 s. Fine now, worth revisiting if the world grows.
- Mesh building at load is on the main thread, in slices.
- Characters are posed from rigid parts, with no skinning.

## Places
A `World` has a map number: 0 Cane Coast, 1 the Nest, 2 the test room, 3 the Ebony Highlands, 4 the mill of horde mode. Rules ask `World.outdoors()`, `bank` (metres from water) and `lip` (metres from the drop) instead of the number. Names and lines that differ are in `game/sim/region.blood`.
`Profile.place` holds the choice made at the hatch. `deploy` reads it, so in a shared raid everybody goes where the first dodo chose.

Only one place is ever played. `game/sim/paths.blood` holds the paths between them (`PATHS`) and the crossing (`Sim.cross`), which writes the place that is left into `Sim.left` and builds or takes back the other. `Sim.seed` stays the trip's own; a new place is stocked from a number made of it. In a shared trip only the agreed copy crosses: the one that runs ahead (`Sim.ahead`) waits at the edge for the news.

To add another: a builder like `game/sim/highlands.blood`, a row in `REGIONS`, `is_region`, `place_of` and `world_of`, its pieces and two pictures in `furnish` (`web/bridge.js`), and zone numbers from 16 up in `errand_tick(.Visit)`.

## Rain
Rain is one instanced draw with nothing uploaded per drop (`rain` in `web/shaders.js`). A drop knows its number; from that and the time the vertex shader works out where it lands, looks up what is there in a 256 by 256 map made once per place (`cover` in `game/art/rain.blood`: height, building, water or roof), and draws a streak or a splash. `Scene.pour` sends twelve numbers a picture: how many drops, wind, the patch of ground and the building the dodo is in.
