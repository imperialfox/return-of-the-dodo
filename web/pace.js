// Machines that begin at different moments would stay apart, and whoever is ahead has to guess most about the rest.
// So the one ahead runs a little slow until they are level. `ahead` is in ticks.
export const pace = (ahead) => (ahead > 20 ? 0.5 : ahead > 1.5 ? 1 - Math.min(0.1, ahead * 0.012) : 1);
/** Somebody silent for this long is not worth slowing down for: they are finished, asleep or cut off. */
export const FRESH = 700;
/** Take a new reading in gently, because the post is uneven. */
export const settle = (was, now) => (was === undefined || Math.abs(now - was) > 40 ? now : was + (now - was) * 0.1);
