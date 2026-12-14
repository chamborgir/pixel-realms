// Cached sprite lookup. All sprites are 32x32, one image per pose.
import { drawHero } from "./heroArt.js";
import { drawEnemy } from "./enemyArt.js";

const cache = new Map();

export function heroSprite(hero, pose = "idle0") {
    const k = `h:${hero.id}:${pose}`;
    if (!cache.has(k)) cache.set(k, drawHero(hero, pose));
    return cache.get(k);
}

export function enemySprite(key, def, pose = "idle0") {
    const k = `e:${key}:${pose}`;
    if (!cache.has(k)) cache.set(k, drawEnemy(def, pose));
    return cache.get(k);
}
