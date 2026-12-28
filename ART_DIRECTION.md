# Art direction

**Warm island, small bird, long shadows.** Chunky toy-like forms with crafted surfaces, seen from high up. Funny in shape, serious in light.

1. **Silhouette first.** The dodo is a blue-grey teardrop with a white tuft and a big yellow beak. Clerks are thin and green, macaques low and quick, bailiffs wide, the Factor tall. Each must read at 40 pixels.
2. **Ground says where you can go.** Laterite red is road, green is cover-poor open land, pale is sand, striped gold is cane that hides you, black basalt is the edge of the world.
3. **Light tells the story.** The Nest is lamplight on dark. Outside is low sun, a cool shadow, and a storm that takes the colour away.
4. **What you cannot see is dark, not hidden.** You keep the ground and lose the people.
5. **Interface:** ink green panels, cream text, gold for choice, leaf for good, red for harm. Lilita One for titles and numbers, Barlow Semi Condensed for reading.

## Pipeline
Every model is written as shapes in Blood (`game/art`) and built at load; colour and roughness are per vertex, texture detail comes from generated noise in the shader. Item icons are photographs of the item models. Sounds are synthesised in `web/audio.js`.

| Third-party asset | Licence | Where |
|---|---|---|
| Lilita One | SIL OFL 1.1 | `web/fonts` |
| Barlow Semi Condensed | SIL OFL 1.1 | `web/fonts` |

There are no others.

## Still wanted
Tree crowns are too dark in the middle. The Nest is slightly too orange. Muzzle flashes are timid. The dodo's gun is hard to see from play distance.
