// Monster index memory: save.seen = { [enemy key]: true } for every enemy and boss the player has met.
import { ENEMIES, BOSSES, worldOf } from "./data.js";
import { BOSS_EVERY } from "./engine.js";

/** the same object when nothing is new (so React does not re-render and nothing is saved again), otherwise a copy with the new keys */
export function addSeen(seen, keys) {
    const cur = seen && typeof seen === "object" ? seen : {};
    const fresh = (keys || []).filter((k) => k && !cur[k]);
    return fresh.length
        ? { ...cur, ...Object.fromEntries(fresh.map((k) => [k, true])) }
        : cur;
}

/** an old save has no list yet: count everything of the worlds (and bosses) the player has already reached */
export function backfillSeen(bestWave) {
    const keys = [];
    for (let w = 1; w <= bestWave; w++) {
        const world = worldOf(w);
        for (const k of Object.keys(ENEMIES))
            if (ENEMIES[k].worlds.includes(world) && w % BOSS_EVERY !== 0)
                keys.push(k);
        if (w % BOSS_EVERY === 0) keys.push(`boss${world % BOSSES.length}`);
    }
    return addSeen({}, keys);
}
