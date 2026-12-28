# Bugs

## Open
| # | What | Severity | Notes |
|---|---|---|---|
| 1 | No verification on Safari or an iPhone | High | Not a known fault, but nothing may be claimed until checked |
| 3 | Difficulty untuned for people | Medium | Waiting on play reports |
| 5 | Exit markers can sit under toasts on small screens | Low | |

## Fixed
| What | Cause |
|---|---|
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
