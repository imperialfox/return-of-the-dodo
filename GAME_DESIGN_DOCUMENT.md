# Game design

Get in, find things, get out. Die and you drop everything but what is in your gizzard.

## The loop
The Nest (sell, make, improve, take errands) → the hatch (loadout, difficulty) → Cane Coast or the Ebony Highlands (search, fight, avoid, decide) → one of the ways out, or not → the Nest.

The decision the game is built round: **one more building, or home now?** Weight, the clock, noise, health and an unclaimed errand all pull on it.

## The raid
- A trip builds (`game/sim/rising.blood`). A search party lands at three minutes and a stronger one, with a tracker, at five. The wind turns at six, uncovers two rich finds somewhere with a name at 7:20, and by nine the cyclone is ashore and takes 4 health a second from anyone outdoors: a push towards the way out, not the end of the trip.
- **Ways out.** Found, not given (Ivan, 2026-12-29: about two thirds of the way from Wolverine to Valheim): signposts point to them, and the map shows one once the dodo has seen it, all of them on Gentle (`game/sim/signs.blood`). Each asks a different price. The pirogue: ring a bell everyone hears and hold 22 seconds. The culvert: free, but only with 8 kg or less in the pockets. The smuggler's cart: 150 rupees and 10 seconds. The bell and the cart bring staff every time, even to an empty shore. The one nearest the start is shut from the fourth trip on (not on Gentle), so that every trip crosses the island (`game/sim/ways.blood`).
- **Sight.** You see a cone in front of you and a small circle round you. The rest is dark, and noises there show as rings.
- **Weight.** 26 kg. Light under 35 %, steady to 75 %, heavy to 100 %, overloaded beyond. Overload is allowed and miserable.
- **Death** costs the kit and leaves remains. You have one trip to fetch them; dying again loses them.

## Fighting
Six guns with separate jobs: pistol, revolver, burst submachine gun, shotgun, automatic carbine, bolt rifle. Three calibres, with plain and armour-piercing rounds for two of them. Armour classes soak, wear out and can be mended. Recoil moves the reticle itself. Low cover stops shots unless you hug it. Pecking an unaware enemy from behind is decisive. Dodging has a safe window.

### Gun parts
| Place | Part | Gives | Costs |
|---|---|---|---|
| Muzzle | Corn cob | 60 % less noise, almost no flash | 15 % of range |
| Muzzle | Market trumpet | 40 % less kick | 15 % more noise |
| Sight | Monocle | Twice as steady aimed, 15 % more range | A little slower to raise |
| Sight | Curtain ring | A third tighter from the hip | |
| Magazine | Biscuit tin | Half as many rounds again | 20 % slower reload |
| Magazine | Greased spring | 30 % faster reload | |

One part in each place, any part on any gun, changed at any time without tools. Parts stay on the gun when it is dropped, sold or lost. The bench makes the cob and the tin, the trader sells the ring, the rest are found. The Factor's gun always has two; an auditor's sometimes has a monocle.

The Limelight, first made for the mill, is a rare find on the island: good boxes, locked rooms, one auditor's rifle in ten. It is the best sight there is, so it costs what the island cares about: while its line is lit, the dark does not hide the dodo. The mill's sticky tins come over as a find of their own, the Lasting impression, about one thrown thing in four, never sold and never made.

### Things to throw
| What | Does | Best for |
|---|---|---|
| Short answer | Powder tin: 1.5 second fuse, then a blast 4.2 m wide each way that hurts everyone, you included | Groups behind cover |
| Chilli jar | A 3 m cloud for 7 seconds that nobody sees through; dazes boars | Leaving, or closing in |
| Burning question | Burning rum on the ground, 2.1 m for 6.5 seconds | Closing a doorway |

Holding shows the arc and the reach. Clerks and the Factor throw tins too, at where they last saw you, with a longer 2.3 second fuse, a closing red ring and a shouted warning. Clerks never do on Gentle.

### Food and drink
A bonus for eating, hardly a penalty for not (Ivan's choice, 2026-12-28: it must never feel like a chore). There is no gauge, only a word by the wind bar when there is something to say.

| What | Does |
|---|---|
| Flask of tea, green coconut | Easy wind for 120 or 60 s: running costs 8.5 a second instead of 13, resting gives 22 instead of 17, and 40 at once |
| Dholl puri, chilli cakes | 30 or 12 health back at 0.4 a second, not while bleeding |
| Peckish | After 6 minutes with neither (9 after the hen's breakfast) resting gives 14 instead of 17. Nothing worse ever follows |

It serves the raid in two ways: a flask is worth most before trouble, so it rewards planning, and the peckish word arrives two minutes before the wind turns, as a nudge towards the way out. Vanilla pods can be sold, or brewed into three flasks. The Tea House always has tea.

### Finds, tonics and pages

Fourteen treasures belong to one place each (`finds.blood`), so what is in a dodo's pockets says where it has been. They mostly take the place of a plainer treasure lying there, so a trip has more to find and about the same to sell. A few have a catch that changes how you walk home: thin glass breaks in a roll, sugar melts in the rain, a music box plays when you run. The gizzard is the answer to all three.

A tonic is short and strong, one at a time (`tonics.blood`). Recipe pages teach the workbench for good, even if the dodo does not come home. A green coconut leaves half a shell, which is a poor helmet and a small meal: things with two uses are worth more than two things.

## Melee weapons
A place of their own, so none costs a gun, and the Peck key, so nobody has to learn a new one. Each has one job:

| Weapon | Job |
|---|---|
| Machete | Quick, cheap, no surprises |
| Cutlass | Hits everyone in front. Found, never sold |
| Baseball bat | Knocks back, and returns tins and jars to their owners. Not rockets |
| Ship's oar | Slow and heavy. Makes room, and ends a bailiff's charge |
| Rum bottle | The hardest single hit, once. Near a fire, the rum catches |

The beak keeps its job: anyone near who has not noticed the dodo is still pecked, because that is quieter and does more. A swing costs wind, takes a moment to land and can be dodged out of, so charging a row of rifles stays a bad idea. Two to four lie about on each trip, with dice of their own, so older island seeds keep everything else in place.

## The Company
| Who | Role | Tell | Answer |
|---|---|---|---|
| Rat clerk | Ordinary guard, pistol | Notice meter, then "!" and a raised gun | Cover, or a peck |
| Rat auditor | Rifle at distance | A laser line for just over a second | Break the line |
| Macaque | Fast flanker, burst gun | Chatter | Hold a wall |
| Boar bailiff | Armoured charger | Snort and a wind-up | Dodge; it dazes itself on walls |
| The Factor | Boss, a shot as wide as a doorway, armour, paid help | Soft while he loads or pays | Cover or a step aside, then shoot while his gun is open |
| The Cartographer | Boss, calls rockets down on you, at once and again at each third of his health; fewer but far more often below half, and one in three leans after you | Flags in the air for a second, then red rings; later only the rings | A roof, a hard hit while he waves, or getting close |
| The Chief Bailiff | Boss, tusks and a plate | Soft while dazed, slow to turn | Stand in front of something solid, then step aside |
| The Tracker | Highlands only. Poor eyes, a good nose, teeth | Water, rain, chilli; stops short when hurt | Wade the river, or turn round and shoot it while it circles |

All three bosses swing at a dodo within 1.6 metres, 1.9 for the Chief Bailiff (`game/sim/swipe.blood`): 0.45 seconds of warning, 20 harm, a throw of about a metre and three quarters, a daze (2 seconds at half pace) four times in ten, and 2.6 seconds between two swings. It is there so that standing on a boss's toes is not the safest place in the fight. Not in horde mode. Their health bar is 170 wide against 46 for the staff, and a controller shakes at full strength the first time each sees the dodo in a raid.

The Factor fights from his desk in the mill (`game/sim/factor.blood`). His shot covers a wedge drawn on the ground; past two thirds of the raise he no longer turns, so a step aside works, and cover stops all of it. After two rounds he loads where he stands for 2.3 seconds without his armour. While he has clerks he holds up a purse for 1.3 seconds: a hit makes him drop 80 rupees, otherwise two clerks are quicker and cannot be staggered for 8 seconds. At half health he throws three tins at the dodo's cover and gets out of sight, and then fires both barrels in a row. From beyond 11 metres he goes back to his office and waits. In horde mode only the gun is his. Hiding does not end it: he and his staff search for 45 seconds instead of 15 and go through the rooms, and after 1.8 seconds without a sight of a dodo he believes to be in a room he throws two (Gentle) or three tins at the corners he cannot see, then walks in. He acts on what he saw, heard or was told, so slipping out quietly works.

The Chief Bailiff walks the yard outside the pay office about two raids in three. From a distance he charges up to three times running, the second and third with less warning. Hurting him does not cut a warning short. Running into something solid ends that and leaves him dazed for 2.6 seconds without his armour. Up close he rears up for about a second and stamps: a red ring shows how far it reaches, and a dodge or a few steps back avoids all of it. As he drops below half health he whistles once for two bailiffs. He never runs away. He leaves the paymaster's key, 180 or more rupees, two ducats, two rum tonics and a Company plate.

The Tracker, a mongoose, needs no sight of a dodo. Every step leaves a mark for 45 seconds, and a Tracker that crosses one follows it, from mark to fresher mark, a little faster than a walk and slower than a run. No mark is left in water or in heavy rain, and it will not follow across water, so the river is a way to be rid of it and the bridges are not. When it takes up a trail the dodo is told, and told what helps. Found, it circles, crouches for half a second with a chatter, and leaps where the dodo stood: a dodge beats it and a good hit spoils it. Its call brings clerks within 15 metres. It is there because the rest of the staff can be lost by standing still behind something, and the highlands should ask for another answer.

They patrol, notice, investigate sounds, call others, search the likely hiding places round where they last saw you, dividing them up, and then give up. Each kind likes other ground, and while one keeps the dodo busy another goes round (`game/sim/hunt.blood`). Packed together they push harder the closer they are, heavy ones move light ones, they queue at doors and spill through, squash a little and spring back, and a blast ripples through them. A shove runs back through a packed row, and in horde mode those behind spill round both sides (`game/sim/throng.blood`). Wounded ones break for cover. Below 40 % health with no colleague fighting beside them, clerks and macaques run three times in four and auditors half the time, dropping their change under a small white flag. They make for the nearest colleagues who have not joined in and bring them back; with nobody to run to, they hide, and in time go back to work. Catch one from behind and a peck is as good as on anyone unaware. Corner one and it fights. Bailiffs and the Factor never run. They do not know where you are unless they saw or heard you. Up close, each takes a shove in its own way: it stumbles, digs its heels in, squeaks, sheds a tuft or pecks back, and rarely one pops out at the top. That is looks only (`game/art/jostle.blood`) and never shows on somebody about to strike.

Low cover can be trusted: whoever is right behind something waist high is not hit over it, dodo or staff, and it can be shot out over (`game/sim/shelter.blood`). What stands low in the open is in nobody's way. The answer to cover is to go round it, and after a few seconds the staff do. Posts mix kinds of staff so that each does its own part: the auditor points out, the bailiff drives, the clerks go round. An alarm reaches everybody within 15 metres (`game/sim/mixes.blood`).

The dodo can go over what is low (`game/sim/over.blood`). There is no button for it: the one that rolls does it when something low is right ahead with room behind it, since a roll into a fence only ever bumped. It costs a tenth of the pace and half the wind of a roll, nothing protects the dodo on the way, and the staff have to go round.

## Growing
Four things to improve twice each (workbench, stash, gizzard, nest), sixteen recipes, twenty-four goods that open up as you escape, sixteen errands, and three small jobs at a time that never run out (worth 60 to 210 rupees, against up to 1500 for an errand). The main goal is the ship: mend the Second Clutch and go back for the other dodos, a few at a time. Built so far are two of her launches. The first, on a patched hull and a borrowed gearbox, brings home a hen who packs a bandage for every trip. The second takes another gearbox and the Pendulum, which the Chief Bailiff wears and which he is always there to be asked for until a dodo has it; it brings home a family of three who leave two kinds of material in the stash after every trip of a minute and a half or more (`game/sim/ship.blood`; the words are in `game/app/story.blood`). A dodo with nothing is given a pistol once.

## Difficulty
Chosen at the hatch each trip. Gentle: enemies do 0.6 of the damage, have 0.8 of the health, notice more slowly and clerks throw nothing; exits are marked. Fair. Harsh: 1.3 of the damage, 1.15 of the health, quicker and steadier enemies. Four tweaks go on top (enemy health, damage taken, noticing, aim), each 50 to 150 %, kept with the dodo. They follow whoever starts a shared raid, do not count in horde mode, and Harsh made easier earns no proof.

The first three trips are kinder on any difficulty: no staff within 30 metres of where the dodo comes up, and one find a short walk off, before anyone to fight. With friends the newest dodo decides. The guided first trip has its own arrangement (`game/sim/gentle.blood`).

## Horde mode
Shift after shift in an old mill, apart from the main game: its own dodo, its own purse, and nothing carried in or out. A night is ten shifts or endless. Kills pay rupees; rupees open gates, and with those open seven rooms make a ring to lead a crowd round. An engine starts the lights, four tea urns (health, reloads, speed, a second life) and a bench that fits parts, and opens an eighth room across the middle. A dark tunnel is the short way and an open yard the place to turn and fight; most rooms have a bay that leads nowhere, and the good things stand in those. Now and then somebody leaves an egg that lasts 18 seconds: one hit is enough, everything refilled, or everybody "Officially Extinct" under a large stamp. The numbers are at the top of `game/sim/horde.blood` the shape of the rooms in `game/sim/plan.blood` and what stands in them in `game/sim/mill.blood`; all are meant to be changed after playing. One to four dodos.

## Barrels, traps and engines
Three ways to make the island do some of the fighting.

- **Powder barrels** are painted red so nobody mistakes them for the brown ones. A hit gives 0.6 seconds of hiss before the bang, enough to run and enough to be sorry. They take sides with nobody: a clerk's stray shot lights one as well as yours.
- **Boobytraps** cost a rope and something to throw, and are laid in a second and a half. No new item: rope had only ever been used at the bench. They spare the dodo who laid them, and friends too unless friends may fight. Four at once.
- **Engines** trade noise for something no key buys. On the coast one opens a strongroom behind the mill, in the highlands one fills a flume that takes any load for nothing. Fourteen seconds of warming up is time for the staff to arrive.

## The test room
A separate room for trying things, opened from the title or the pause menu. Nothing there can kill the dodo or slow it, any item can be spawned or used, any enemy can be let in, and nothing leaves with you. Enemies, weapons and armour follow the ordinary rules, so what is seen there holds on the island. New rows in the item table appear in its menu by themselves.

## Locked rooms
Three small buildings with no windows and one door each: the vanilla shed east of Trou Rouille, the pay office behind the depot, and the Museum of the Late Dodo north of the Overseer's House. Walls and doors stop feet, eyes and shots until the door is open.

- Each has its own key, and the lock keeps it. A key is worth one visit, so finding one poses a question: go now, or swallow it and come back better armed?
- Keys can be sold for a little over half their value. What is inside is worth more, but has to be carried out.
- The trader sells the shed key after one escape. Some auditors carry the paymaster's and the Chief Bailiff always does, the Factor often has the curator's, and any of them can turn up in containers, better ones in better places.
- The first container in each room always holds what the room is known for (vanilla, rupees, a portrait), so a key is never wasted.
- The map marks a door once you hold its key.
- Doors lock again for the next raid, except where your remains lie inside.

## The hurdles in the wood

Beside the road north on the coast the Company left a row of seven barriers and sandbags. No sign, errand, map or wiki page mentions it: it is there to be found. The gaps differ, so vaulting along it takes timing. From the tenth clean vault in a row, so only on the way back, a small faint number comes up over the dodo, and it goes on up and down the row until it bumps into one, rolls, is hit, skips one or dawdles. Friends see each other's numbers. Running takes more wind than it gives back, so a long row needs pacing, or the silly thing a board beside it half gives away every other trip: a turn, two bobs and another turn give a minute of easy legs, there and nowhere else. It earns nothing but the number. Staff never keep their posts there.

## Weather
Every raid has one kind of weather, told truthfully at the hatch and shown beside the clock. It works on the staff and the dodo alike and gives way as the cyclone comes in.

| Weather | What it changes | How to use it |
|---|---|---|
| Clear | Nothing | |
| Showers | A minute and a half of rain, two minutes dry. Rain cuts how far sounds carry by up to a quarter, hides the dodo a little and shortens smoke and fire outdoors | Shoot and run while it pours |
| Mist | The staff see 40 % less far, and nobody, staff or dodo, sees anyone beyond 12 m | Go round, get close, forget long shots |
| Wind | Sounds carry half as far again to the east and half as far to the west | Come at them from the east |

The first raids are clear, showers, mist, clear and wind. After that it is clear on four days in ten and each other kind on two. The weather follows from the number of raids, so closing and opening the hatch does not change it and saves need no new field. Frogs call for a minute or so after a shower, and thunder rolls far off during showers and from 90 seconds before the wind turns; both are for show and change no rule.

## Proof of life
Thirty things an extinct dodo could not have done, on a list opened from the pause and from the bed. Twelve are about getting home, twelve about the staff and the Nest, and six about showing off. Each has a medal, shown when it is earned and kept on the list. They pay nothing: a reward would make a list of chores, and would upset the prices. Each asks for something the game already has and a player might never try, such as leaving by the narrow way, finishing a trip without a fight, or letting the Cartographer hit his own people. Rules and words: `game/sim/proofs.blood`.

## Clothes
Seven outfits at the looking-glass in the Nest: a jersey, a flowered shirt, an oilskin and a tweed for sale, and white tie, a flight suit and the Governor's coat earned with a proof. They change nothing but the look, weigh nothing and are never lost, so nobody has to choose between looking good and doing well. That also gives money something to do once the gear is paid for. Any of them can be tried on first. Rules and words: `game/sim/clothes.blood`.

## Not built yet
More regions. Balance has not been tuned with people: scripted bots win about 2 raids in 12, which says little about a person.

## Two places
The dodo chooses at the hatch. Both share every rule and the same three prices for leaving: noise, weight or money.

| | Cane Coast | Ebony Highlands |
|---|---|---|
| Ground | Open, roads meet in the middle | Cut in two by a river: two bridges and a ford |
| Staff | Clerks, macaques, boars, two bosses | More of them, more auditors, Trackers, one boss |
| Loot | Three locked rooms, the ledger | Better on average, one locked room, one top strongbox |
| Weather | The day's own | The same, and a cloud every three minutes that shortens everyone's sight |

A trip can go on from one place to the next on foot (`game/sim/paths.blood`): coast to highlands, coast to swamp, swamp to wreck. It takes 1.5 seconds in the path and no button. One clock covers the whole trip, so a second place is paid for in time, and what was left behind is kept as it was, so no crate is searched twice. Pursuers stay behind, which makes a path an escape, but not a way home. No way out is shut in a second place, because the walk there was the crossing that rule asks for. There are none on the guided first trip.

The highlands are open from the first day, and the hatch says they are rougher. A lock would have hidden them from a new player who only wants to look.
