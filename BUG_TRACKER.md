# Bugs

## Open
| # | What | Severity | Notes |
|---|---|---|---|
| 1 | No verification on Safari or an iPhone | High | Not a known fault, but nothing may be claimed until checked |
| 3 | Difficulty untuned for people | Medium | Waiting on play reports |
| 6 | A shared night in the mill is lost if every page shuts, and only one player's best is kept, from nights alone | Low | Chosen for now: nobody could carry on with it alone |
| 5 | Exit markers can sit under toasts on small screens | Low | |

## Fixed
| What | Cause |
|---|---|
| With the right line muted in the Words tab, a rope trap could be laid with no rope, against a wall or a fifth time, and a muted note, mutter or piece of advice showed as an empty card | Whether a trap may be laid was answered with the words that say why not, and no words meant yes. A reason is now a reason even when its line is muted. Nothing is muted yet, so nobody has met this |
| In dev mode's builder, a change to one of the swamp's outermost mangroves, or a path or a round of staff carried near the edge of the map, was gone at the next visit | What comes back from storage may lie at most 70 metres out, but the swamp's trees stand up to 79 metres out, and carrying something could push its corners further still. The limit is 100 now, corners are kept within it, and parts of a stamp that would lie off the map are not laid |
| With "As it was" on, something could be taken in hand in the builder and then not be put down | Nothing goes down on the map as it was, and choosing a new thing did not go back to the draft |
| Whoever fell on a shared trip and watched the others could be left watching a dodo that only stood there, because its player had gone home | A dodo whose player has left counts as still on the trip, for when they come back. Only those with somebody there are watched now, and with none left the last page comes back by itself |
| What a dodo lost when it fell in a drained channel of the swamp lay under deep water on its next trip, and a piano left in one stayed there when the water came back | Lost things that would lie in water are put on the bank. The returning water puts a piano ashore, as it does people and staff |
| In photo mode, dev mode and with the loose camera, the edges of the picture stayed dark while the dodo stood in tall cane or aimed, and red while it bled | The edges go by the dodo, wherever the camera is. A camera that has left it now has none; they are back as they were with the dodo's own view |
| An enemy (or a robot player) that ended up in certain nooks, such as beside the Signal Station, behind the goat track or in the Treasure Hold, found no way out of it | Routes are found over squares of a metre. In a tight spot one square can be open with all its sides shut, though a body fits through at a slant. A search that ends within eight squares now goes on, up to three times, from the squares near by that can be walked to in a straight line. Every other route stays as it was |
| A body with nothing left on it, lying in front of a chest, was offered again instead of the chest | Whichever is nearest was offered, empty or not. What has been searched to the last and is empty now comes after any other container in reach, and can still be opened when it is alone |
| Dev mode over the command line, and then the slash: shutting either only ever opened the other | Each remembers what it was opened over, and the two could remember each other. Asked for a second time, the one that is already underneath now comes back instead |
| Anybody who stood exactly level with the camera, far behind the dodo, had a place on the screen that was not a number | Finding that place divides by the depth, which is nothing there. A depth of next to nothing now counts as a hair in front. Found by random play on a controller at 120 pictures a second (seed 10813, `SEED=239`) |
| A bandage chosen from the pockets or the hotbar could be put on with both wings under the piano | Whatever needs a wing drops the piano, but only the buttons were looked at, and a choice from the pockets comes another way. Mending itself now drops it, and nobody takes hold while mending |
| Horde mode with friends: a dodo that was out until the end of the shift could still use its bandages, drop things, tie a boobytrap and hand things to friends | What is asked for from the pockets was refused only to a dodo on the ground, and one that is out counts as neither down nor on its feet. Both are now asked about in one place, `Sim.idles`. Counting it as down was ruled out: then friends would be offered to help it up |
| Horde mode with friends: leaving the mill, or being sent home, while out of a shift went on showing the others instead of the last page | The camera follows a friend while a dodo is out, and was given back only if the dodo was still in the night. Now it always is, and the last page offers to watch the others |
| Horde mode with friends, with cheats allowed: healing a dodo that was out gave it health and left it lying, and reviving did nothing | The same: neither knew of being out. Reviving now brings it back, and healing leaves it alone |
| Playing together: die, watch the others, and when they were done the advice nobody had asked for lay over what was lost, as if the same death had happened twice | The last page counted the end of the trip each time it opened, and it opens again after watching. The end is counted once a trip now, and the page comes back at once, without its slow opening |
| Games between friends: after the gun game, or with `guns own`, nobody had their own guns back | Handing out a gun for a game overwrote the one that was carried, and nothing kept it. The two guns everybody came with are now kept with the game, and come back when it ends or is asked for |
| Games between friends: whoever was down when a duel between two others began stayed down for all of it | The old game would have had them up again in a moment, and the new one only looked after those who play in it. Everybody on the ground gets up now |
| Games between friends: whoever lost the connection while down never got up again | The seconds until they are back went on being counted, but the moment itself was missed because they were not there. It waits for them now |
| Games between friends: `pvp off` between two games was forgotten by the end of the next one | What held before a game was remembered from the game before it, not from just before this one |
| Horde mode: changing guns right after a shot gave the shot the other gun's rum, or none | What a distilled gun does to whoever is hit was asked of the gun in hand when the shot landed. The shot carries it now |
| Test room: sent somewhere else, or put into an enemy, while hiding, the dodo stayed hidden there until it walked | Being hidden is kept with the dodo and not with the place, and only walking, acting or being hurt ended it. Now being put somewhere ends it too, and brings back a head that was round a corner |
| Staff could still walk on the spot for 4 seconds and more, at the mill above all: 24 times in 3,840 robot raids | Nothing noticed that a walk led nowhere, so two in a doorway, or one against a corner, kept at it. Now whoever has not moved 40 cm in about a second steps aside, looks for another way that avoids the spot, and after four tries gives up on the place. 3 times in the same raids since |
| Rolling out of the way of a shot at the last moment kicked and whooshed, but did not earn "Previous engagement" | There are two ways to dodge: a hit lands on a dodo that is rolling, or the shot crosses the spot the dodo has just left. Only the first told the list of proofs. Both now go through one place |
| A settings file with a value this build does not know could stop the game on "Make it easier" | The five new choices were not checked when settings are read, as all the others are. Nobody has met this: it needs an edited file, or a save moved from a newer build |
| Horde mode: a shotgun blast that hit up close could end your streak of hits, and so could a hit during double entry | A pellet that flies past lands well after the ones that hit: up to 0.44 s for the shotgun, where only 0.3 s was allowed, and longer than the 0.06 s allowed for the second of two shots. It then counted as a miss. Shots fired together now know it: one hit lets the rest off, and only a blast that meets nobody at all is a miss |
| Buying something in "The first trip again" changed what the trader's "Same again" button buys in the real game | What was bought last is kept with the settings, not in the save, and the lesson sets only the save aside. It gave back two of the lists kept there and missed this one. The lesson now neither reads nor writes it |
| On a controller, and in a phone's knock, every gun kicked like the next one along: the pistol like the quick gun, the carbine like the bolt rifle, the revolver like the pistol | The new rumble read its table with the number in the shot event, which counts guns from 1, as if it counted from 0. Its tests used the same wrong count, so they agreed with it. Now one function turns the event's number into a row, and a test fires every gun through the rules |
| The Saver graphics level drew 45 pictures a second on a 90 Hz screen such as the Steam Deck OLED's, 48 to 50 on 75 and 100 Hz, and 72 on 144 Hz | It passed over any picture that came less than 13 ms after the last, which gives 60 only when the screen shows 60 or 120. Now it keeps the time the next one is due. Drawing every picture on screens under 120 Hz was ruled out: Saver is there to keep a device cool |
| On a phone, the map's engine marks covered "The Sawmill" and the end of "Belle Misère Mill", and the words by the arrow to a way out ran in under the list of them | Marks go under the names, and the engine's was drawn after them. Now it is drawn first and the name stands beside it. With the map open the arrow stays and its words go, because the list says the same |
| Reloading with only a round or two of another kind in the pockets emptied the gun to put them in | A reload takes the other kind when there is no more of what is loaded, and never asked how much of it there was. Now it is refused, with a word, unless it leaves more in the gun than before. Changing kind on purpose still works, since that is a choice. Mixing kinds in one magazine was ruled out: the rules keep one kind to a gun |
| Two shells were seen and heard going in when the pockets held one | The picture and the sound counted the room in the gun, not the rounds there were to fill it. Both now ask the rules how many will go in |
| The Limelight's green line hung in the air beside a gun being reloaded | The line was drawn from where the gun points when it is ready, and reloading now tips the gun away. It goes out for a reload, as it did for a dodge, a bandage or a change of gun |
| Bullet holes in a locked door or a bought gate hung in the air once it was open | A shot asks what it hit by looking for the piece of building there, and a doorway is one of those pieces, so the door standing in it was taken for wall. A doorway no longer counts, so a door throws off splinters and keeps no hole. Taking holes away when a door opens was ruled out: blood already leaves doors alone, and the two should follow one rule |
| The wiki said the Limelight can be found on trips | Its table takes every part for something found about the island. Only the bench in the old mill has this one, and now it says so |
| The robots reported a dodo stuck by Belle Misère Mill, 6 times in 3,840 raids (only in the robots) | Nobody was stuck. It ran out to look, turned round, and 1.7 seconds later was back where it began, and that was the only moment the robots measured. Now any half metre gained starts the count again |
| On the worst pretend connection, two shared screens ran into the waiting limit (only in the test) | That line goes dead for 4 of every 18 seconds, counted from when the page opened. The page now takes a little longer to load, which moved the dead time into the seconds that are measured. The version before does the same when started at the same moment. The test now starts just after a cut |
| A shared trip in which a friend had a boobytrap out could not be loaded again after closing the page | Every trap on the island was saved with its owner, and a save may only hold the traps of the one dodo in it, so the whole save was refused as impossible and an older one used. Now only one's own traps are saved. Letting the others in was ruled out: whoever goes back to a trip from a save goes back alone |
| A boobytrap could be taken up through a window | It asked only whether something tall was in between, the check that let drawers be searched through walls. It now asks `World.reaches`, like everything else picked up |
| Blood on a locked door stayed hanging in the air once the door was opened | A door stands in the line of the wall, so it was painted like one. Doors are now left clean, because remembering which marks to take away is more work than the marks are worth |
| A controller left on the table rattled while the mouse was firing, even with the rumble at nought | The page shook any controller that was plugged in, and the rumble setting only counts while one is in use. Now only the one in use shakes |
| One random shared raid in fifty ended with a player missing (only in the test) | The random hands had found their way into horde mode, which is newer than the test. Its last page has buttons of its own, and the test waited there for the usual ones. It now knows them. The game did nothing wrong |
| The job to find twelve things in one trip could be done with one tin, taken out of a crate and put back | Every move out of a container counted as a find, even from one square of the crate to another. Now putting a thing back takes the find away again, and a pile the dodo put down itself never counts |
| Dying on the tenth shift of horde mode was written down as finishing it | The record held the furthest shift reached, and reaching the last one is not seeing it out. With an end it now holds the shifts finished. A ten already written down stays, because it cannot be told which it was |
| From outside a building you could search a drawer on the other side of the wall or window (seen by Ivan) | The check for a wall in between passed over anything lower than 1.2 m, which is every window sill, and forgave the last 44 cm, so that a tall locker does not stand in its own way. That is more than a wall. Stations and locked doors were not checked at all. Now the line to the thing must not cross a wall, a window or a shut door, also for things on the ground, piles you add to and friends you help up. The route finder shared the check, and sent animals and robots to the wrong side of a wall |
| In a storm the corners of a wide picture stayed nearly dry | Rain is made afresh in every picture, in a patch around what the camera shows. The patch still lay along the compass, and the lean of the camera was added to it as if it were, after the camera was turned. Both are now taken across and down the picture |
| From the western cliffs of the highlands, the turned view showed an empty dark corner | It looks further out than the old one, past the last square of the valley floor. The outermost squares are now drawn far out. `tests/edge.cjs` stands all round both places and looks for it |
| A roll began and ended with a jump, and stuttered on screens faster than 60 pictures a second | The walk and the crouch were switched off and on in one picture, and the roll and the melee swing were read from the last tick, not from the moment being drawn. Now both ease over, and the time since the tick is counted in |
| Insurance paid for was forgotten when the page reloaded during a trip | Loading a trip first goes home to put the dodo's things together, and going home ends the cover. The saved state is now put back with the trip |
| The stash could not be scrolled, so rows below the first few were out of reach | Searching the stash sends the view back to the top when what is found fits on one page. The pockets are drawn beside it by the same code, always fit, and did so in every picture. Now only the stash does that to its own view |
| The dodo shook very fast while running (seen by Ivan) | Running needed more than 1 wind, and one tick of walking gives that back. Out of wind with the key still held, it changed between a run and a walk about 45 times a second, and the body leans forward in a run. Now a run starts at 20 wind and ends at 1 |
| With a worn controller stick and a small dead zone, aiming stayed dead after the pockets or the map were shut | A right stick that is pushed when a panel shuts is ignored until it comes back to nothing, and a worn one never does. Now near the middle is enough |
| Trips recorded before there was food could no longer be watched | A recording holds the dodo as it stood, and only saves were given the numbers food needs. Now both are |
| In company, a search that was shut could open again for a picture, and stay open while the raid waited for somebody | Shutting it is an order that waits for the next tick, and until then the page saw a container open and opened the panel for it |
| A made-up order in a shared raid could drop things from the stash at home | The rule for dropping did not ask where from |
| Coming back to a shared raid whose other players had all finished could hang the whole page (found by random parties, never seen in play) | While the raid is told again from the start nobody was left whose turn it had to wait for, so it ran on without end. Now it stands still until the first turn of whoever comes back |
| A shared raid of three or four could stand still for good when several dropped out and came back within seconds of each other (found by random parties, never seen in play) | Whoever comes back starts two seconds after the furthest anybody has got, so the turns of one can be many seconds ahead of another's in the relay's one order. The page stopped reading the post at 200 turns ahead, and the turn everyone was waiting for lay further down. Now it reads on when the raid has not moved since the last picture |
| A trip gone back to after it had ended was written down as an ordinary one, so the balance record counted it twice | Going back was noted on the recording under way, and there is none once the trip is over |
| A game whose dodo had a broken position could freeze instead of saying so (found by the recording test, never seen in play) | The look for water along a line, new in PR 57, counted its way to wherever it was told; now it gives up past any real distance |
| Two of the staff who met in a doorway pushed at each other, sometimes for good | Animals are kept apart along the line between them, and head on there was no way round. Now they squeeze past, each to the same hand |
| A Tracker that saw the dodo across the river ran at the bank until it lost sight of it | In plain sight it ran straight at the dodo without asking for a route. The same for gunners out of range, who now go round, or stand and shoot if near enough |
| A controller could go unheard while it was in use | The page listened to the first one listed. A Mac can list one twice, and an old one can stay on the list; now the one last touched is heard |
| A raid ran on when the controller in use went to sleep or lost its link | Nothing noticed; now the raid is saved and stops, as when the page is hidden |
| A key held while the game was left did nothing on return until pressed again | All keys are let go when the focus leaves, and a repeat was not taken as a key that is down |
| The dodo and the staff were caught beside the jetty and the bridges, pushing without moving | A strip of water a few centimetres wide where a sloping bank meets straight planks. Now a step of up to 0.3 m carries over it |
| Staff walked on the spot at the jetty, the ford, wall ends and a strongbox | The straight-line check looked for water once a metre and for walls only along both sides; the route finder did not know about water between two cells or a post on their corner, and allowed gaps narrower than the animals |
| Bailiffs charged at a dodo across the river and dazed themselves on the bank | Seeing was enough to charge; now there has to be ground all the way |
| On the playable page the keys could go dead for good, alone or in company, while the mouse still worked. Seen by Ivan on a Mac | The page shows the game in a frame. A click in it was claimed by the game, which also stopped the browser from moving the keyboard there, so once the page outside had the keys no click brought them back |
| A mouse button let go over another page or a system menu stayed down | Only the release was listened for; now the next move of the mouse shows it |
| A controller with a stick that never quite centres took the mouse and keys away | Any reading from it counted as use; now it has to change |
| Pressing again while helping a friend up started over | Every press began the count anew |
| A dodo that was down was still offered what it had been standing beside | Nothing looks round for a dodo on the ground |
| A third player was told they were in charge, with a button that did nothing | Not being on the list of two counted as being first |
| Looking for company again right after coming home from a shared raid never connected | The end of the last raid overwrote the new note, then took it down |
| Closing Play together at once could leave the player on the others' list | The dodo was still being packed, and was put up afterwards |
| In mist, auditors could shoot from up to 21 m, where the dodo cannot see them | Only the dodo's sight stopped at 12 m; theirs was just cut by a share |
| Chilli turned the Chief Bailiff's stamp into a charge, and the red ring vanished | A sneeze cleared the number that says which of the two he is about to do |
| On Gentle, every enemy showed a health bar a fifth empty before it was touched; on Harsh, first hits did not show. Half health and lost nerve came early or late to match | Health was compared with the ordinary amount, not with what that difficulty gives |
| The Chief's two bailiffs could appear out of thin air in front of the dodo | Any open ground nearby would do |
| Rain and wind changed what the staff heard but not what the dodo heard | The rings and loudness used plain distance |
| A well placed shot shortened the Chief Bailiff's warning, so he charged sooner | The shot also cleared his count of charges, which sets how long he warns |
| In a raid carried over from before the locked rooms, a clerk or dropped loot could be walled up | Only the dodo was looked for when the rooms were built round an old raid |
| "Locked. Needs the Shed key" flashed up as the door opened, and "Ring for the pirogue" as the bell rang | What is in reach was worked out before acting and drawn after |
| The map in a raid marked a locked door whose key was in the stash at home | It counted every key owned, not the ones brought |
| Shelf boards and cabinet lids hung in the air behind the furniture, in every building with shelves | Each board was placed from the last thing standing on the shelf below |
| On a phone map, the museum's name ran into the Culvert's | Both were written in the same gap; door names now sit beside their marks |
| Damaged settings stopped the game every time Settings opened | Stored choices were not checked, only the lists of keys |
| The game could stop dead on leaving through the hatch, on screens faster than 60 Hz | The hatch was still marked as in reach on the island, where it does not exist, and a picture was drawn before the next tick looked again |
| Clearing the test room beside something dropped could stop the game | The same |
| With Fire or Throw put on a face button, closing a menu with that button fired or threw | The button was still down when play began |
| Picking up the other device while a row waited for a key left its buttons dead | The row kept waiting for the first device |
| How the dodo died could run past the edges of the last page | The cause and what to do next shared one line, whatever the cause's length |
| Place names floated over the Take all button while searching | Messages already read were carried into the pockets |
| An enemy that lost its nerve at long range ran towards the dodo, or barely moved | The end of its run was measured from the dodo, at most 15 m away |
| The map's arrow pointed away from where the dodo faced, and the stash's scroll arrows were swapped | The interface's triangle was drawn point down, while everything that uses it takes it to point up |
| Opening the bag, map or menu while winding up threw the tin at once | The control going dead read as letting go |
| A very short tap on the throw control did nothing on fast screens | A press between two ticks was never passed on |
| Pots could come to rest inside crates and other solid things, where a blast can reach nobody | Coming down on top of something was not handled |
| Warning rings were drawn over the health and wind bars | Drawing order |
| Touch: a very quick tap that opened a panel also pressed whatever appeared under it, such as Store pockets | The tap's start and end fell in one frame, which the new panel then read as its own |
| The chilli cloud and the burning rum did their work unseen; only the first burst showed, and a stray half cloud sat at the middle of the map | Their puffs and flames were drawn at the map's origin, because their place was given only as the end of a line |
| Touch: one tap could throw and search at once | The two buttons' areas overlapped |
| The raid went on behind the title screen, so a dodo could be shot before Carry on was pressed | Only Pause, Settings and Help stopped time |
| Quick clicks did nothing on fast screens | A click that came and went between two ticks was never passed on |
| Pecks, and a boar's bite, reached through walls | Reach ignored walls |
| Changing to a smaller bag with full pockets destroyed the old bag | Room for the bag itself was not counted |
| Splitting a stack in a half-searched container with a controller destroyed what was still hidden | Unsearched slots looked empty to the rules |
| Changing rounds with full pockets made rounds from nothing; reloading with another kind lost the old ones | Partly fitted stacks were not undone, or not checked |
| A dodo killed by the cyclone could still be counted as escaped, with everything lost | The exits were checked after death in the same tick |
| Old Cylindraspis's free pistol could be sold back to him for ever | No limit; he now refuses your last gun while you are poor |
| A ledger brought home in the gizzard did not count for its errand | Only pockets and stash were counted |
| Rupees dragged into a pocket or the gizzard could not be put in the purse | Only containers could be tapped for them |
| Loading a copy made in a raid left the Nest panel open while enemies moved | The panel outlived its world |
| Hiding the page with the bag or map open neither saved nor paused | Only the plain view did |
| Saving could stop for good after the page sat in the background | A dropped storage connection was never reopened. Known behaviour in Safari; simulated here, not seen on a phone |
| A game that had stopped with an error was run once more, and saved, on closing | The leave handler did not check |
| Walking keys were ignored while Ctrl was held to creep | All Ctrl combinations were left to the browser |
| A drag at the trader left the closed-hand pointer stuck | Drags started where nothing could take them |
| Health hidden while searching or reading the map, though the raid carries on | The bars were drawn behind the panel; the panel heading now has them |
| Health number unreadable below about half | Dark figures on the dark, empty part of the bar |
| "Your pockets are full" and other refusals never shown while searching in a raid | Messages were switched off with that panel open |
| First-trip messages lost or drawn through the help page | They aged and showed while help was open |
| "Misere" for Misère | Text was read a byte at a time, and the display face had no accents |
| Close, tabs, scroll arrows, settings and errand rows too small for a thumb | Sized for a mouse |
| Jagged edges on shadows, leaves and bright against dark | Multisampling averages before the film curve and was off at low quality; a last smoothing pass now runs at every level |
| No pointer in menus or the Nest | The page hid it everywhere, but only a raid draws a reticle |
| Place names covered the pirogue's countdown | Both drawn in the same spot |
| Rounds could not be changed by touch | No control for it; the gun card now does it |
| Gunfire hard to see at play distance | Tracers and flash too thin and dim |
| Touch: opening the bag shut it again at once | The same touch pressed the close button that appeared beneath it |
| Controller: closing a panel with B also dodged | One press was read twice |
| Containers searchable through walls | Reach ignored walls |
| Enemies noticed nothing until point blank | Threshold between wary and investigating too high |
| Sea covered the beach | Height curve wrong at the shoreline |
| Foliage rendered white | Rim light used on leaves facing away |
| Draw error on models without instances | Attribute buffer unbound at start |
