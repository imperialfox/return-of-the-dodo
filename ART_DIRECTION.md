# Art direction

**Warm island, small bird, long shadows.** Chunky toy-like forms with crafted surfaces, seen from high up. Funny in shape, serious in light.

1. **Silhouette first.** The dodo is a storm-blue teardrop with a cream belly, a white fountain of a tail, a bright scarf and a big yellow beak with a dark hook. Clerks are thin and green, macaques low and quick, bailiffs wide, the Factor tall, the Chief Bailiff half as big again as a bailiff, in a top hat and a red sash with brass seals. Each must read at 40 pixels.
2. **Ground says where you can go.** Laterite red is road, green is cover-poor open land, pale is sand, striped gold is cane that hides you, black basalt is the edge of the world.
3. **Light tells the story.** The Nest is lamplight on dark. Outside is low sun, a cool shadow, and a cyclone that turns everything violet. A shower greys the sun and wets the ground, and mist takes the sun away and closes in, but neither goes violet: that colour means leave. Rain is seen landing: drops fall to a spot in the world and splash there, in a crown on earth, in rings on water, in beads on a roof, and never in the room the dodo is in.
4. **What you cannot see is dark, not hidden.** You keep the ground and lose the people.
5. **Interface:** ink green panels, cream text, gold for choice, leaf for good, red for harm. Lilita One for titles and numbers, Barlow Semi Condensed for reading.
6. **Health is never hidden while the raid is running.** Any panel that does not stop time (pockets, searching, the map) leaves the health corner, the clock and every warning on show (`App.live_hud`).
7. **One name for one thing.** What you carry is in your *pockets*; what adds pockets is a *bag*; things on the ground are *dropped goods*. Places keep their accents: Belle Misère.
8. **An area that does something is drawn over that area, for as long as it does it.** Chilli is a dull red haze, fire is bright gold, so the two never pass for each other.
9. **Keys look like keys.** On the raid screen, a prompt naming a key or a controller button uses the cream cap, never plain small text. Sentences in panels may name them in words.
10. **What goes together is washed together.** In every menu a gun and the rounds it takes share a faint wash behind the picture: yellow for light, red for shells, blue for heavy (`CAL_WASH` in `game/app/kit.blood`). The edge still tells how rare a thing is.
11. **The dodo is built for the camera.** What shows from above is the back, crown, beak and tail, so the shape, contrast and movement go there. Feathers are dark at the root and pale at the edge, so the coat reads as scallops from far off. Eyes sit high and tilt up. What a dodo wears must show from above too: a pot has a copper bottom, and each vest has its own shoulders.
12. **Each dodo's scarf is the colour of the name over it** (`DYES` in `game/art/poses.blood`, `COATS` in `game/app/party.blood`). A dodo playing alone wears the first, marigold.
13. **Loose things swing, and the gun never waits.** Tail and crest hang on springs driven by how the dodo moves, turns and shoots. The head comes round to the aim first and the body after it, in about a third of a second for a half turn, and the feet shuffle round under them. The gun, its flash and the body's place never lag, so nothing that swings can mislead an aim. All of it is drawing only (`game/art/gait.blood`): the rules and shared raids know nothing of it.
   - **The scarf is cloth**: two ends of seven points each, pulled by weight, wind and the dodo's own speed, that lie on the back and on whatever pack is worn.
   - **Feathers are not.** Their tips lift and shiver in the shader, more the faster the dodo goes. A true simulation of each would cost far more than it shows at this distance.
   - **A walk has moods**: a stroll waddles and now and then skips, a run leans in, creeping is low and careful, a heavy pack trudges, and no two steps are quite alike.
   - **A dodge looks like its direction**: a tucked somersault forwards, a high flip with wings out backwards, a barrel roll to either side. Distance, time and safety are the same for all.
14. **The dodo's gun is larger than life and carried to its right**, clear of the beak. Flash and tracer leave from the end of the barrel, and the round is on its true line within five metres.
15. **Every menu lets the world show through, and all by the same amounts** (Ivan's standard, from the pockets). The shares are constants in `game/app/kit.blood`: the chosen thing `PICKED` 74%, what a menu is about `MAIN` 66%, what stands by `LESSER` 52%; on a panel, a row or square with something in it `CARD` 72% and an empty one `BARE` 30%. Buttons stay solid, because they are for pressing, and gold still means chosen. A new screen gets all this from `App.sheet`, `Ui.pane` and `Ui.button`; it should not draw a background of its own.
16. **What does not stop the raid does not hide it.** The pockets, a search and the map are separate panes round the edge, nothing dims behind them, and the dodo stays in sight in the middle. The gizzard is apart, in gold. The counters in the Nest (trader, workbench, errands, hatch, ship: `game/app/stalls.blood`) are in pieces the same way, with whoever keeps them in sight between: heading top left, purse and cross top right, the thing chosen most solid, what is done or shut away thinnest. Things keep their places as more is unlocked. When a phone runs out of room the goods go on another page, never into smaller words or over the dodo. A menu that stops the raid is one sheet in the middle, with the world hushed by 30% (`HUSH`) and no more.
17. **Words on a panel are cream.** `DIM` is a softer cream for the lesser ones. True grey is lost where a bright beach shows through. The red and green of numbers stay for harm and good.
18. **A message never covers a control.** Under a sheet where there is room, otherwise over its heading, one at a time; at a counter, between the heading and the purse. The same message said again keeps its place and does not pile up.
19. **The camera looks across the corners.** It is turned 34 degrees from north (`TURN` in `game/art/scene.blood`) and tipped to 49 (`PITCH`), because a wall seen square on is a flat stripe, while a wall seen from its corner has a lit face and a shaded one. Buildings, rules and saves still go by the compass. The maps are turned the same way and carry an N. The Nest has no map, so its words name a thing you can see there, not a wall or a side.
20. **The light has a warm side and a cool side.** Warm sun, blue shade, a thin rim on living things so they stand off the ground, calmer ground under them, and only a breath of haze with distance: more of it washed the island grey. The edge of sight is soft.
21. **Nothing tall hides who matters.** Treetops, walls and roofs open round the dodo and round the three nearest animals it can already see, never round one it cannot. Indoors the treetops part wider.
22. **Plants make way.** Cane, grass, reeds, ferns and bushes lean aside for any dodo or visible animal walking through, and swing upright behind it (`game/art/part.blood`). A new soft plant needs one line in `give`. An animal the player cannot see never moves a leaf, because that would give it away.
23. **Clothes are cut to the dodo's shape and leave it a dodo.** The tail, the beak, the ends of the wings and the scarf always show, and the eyes are never under a brim. Each outfit is told from the others by its back and its hat, because that is what the camera sees. A helmet takes the place of the hat, a vest goes over the rest. Yellows and creams are kept dull in the model, or lamplight and morning sun burn them out (`game/art/clothes.blood`).

## Pipeline
Every model is written as shapes in Blood (`game/art`) and built at load; colour and roughness are per vertex, texture detail comes from generated noise in the shader. Item icons are photographs of the item models. Sounds are synthesised in `web/audio.js`. Gunfire can also be a recording for each of the six guns; Settings has the choice, and recordings are the default where a build has them. Music works the same way: El Choclo is the theme (title and Nest), Tchaikovsky's Symphony No. 5 is the quiet island, his Piano Concerto No. 1 a fight, Swan Lake the cyclone, and the little swans a safe return. The choice of piece is `App.tune` in `game/app/state.blood`.

| Third-party asset | Licence | Where |
|---|---|---|
| Lilita One | SIL OFL 1.1 | `web/fonts` |
| Barlow Semi Condensed | SIL OFL 1.1 | `web/fonts` |

There are no others in the repository. The gun recordings are bought and may not be passed on, so they are kept outside it (see AGENTS.md).

## Still wanted
The dodo's beak does not open.
