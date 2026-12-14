// scripts/balance.mjs
// Power = hp/10 + atk*3. Checks the 7 tiers: at equal level + stars a higher tier always beats a lower one
// (for every role), and prints how each tier's range looks at level 1, level 50 and level 50 with 5 stars.
import { TIERS, RARITY, statsFor } from "../src/game/data.js";
import { MAX_LEVEL, MAX_STARS } from "../src/game/economy.js";
const ROLES = ["tank", "bal", "fury"];
const pw = (t, role, lvl, stars) => {
    const s = statsFor(t, role),
        m =
            (1 + RARITY[t].lvl * (lvl - 1)) *
            (1 + RARITY[t].star * (stars - 1));
    return Math.round((s.hp * m) / 10 + s.atk * m * 3);
};
const range = (t, l, s) => {
    const v = ROLES.map((r) => pw(t, r, l, s));
    return `${Math.min(...v)}-${Math.max(...v)}`;
};
console.log("tier   lvl1 1*      lvl50 1*        lvl50 5*");
for (const t of TIERS)
    console.log(
        t.padEnd(6),
        range(t, 1, 1).padStart(10),
        range(t, MAX_LEVEL, 1).padStart(13),
        range(t, MAX_LEVEL, MAX_STARS).padStart(15),
    );
let bad = 0;
for (let l = 1; l <= MAX_LEVEL; l++)
    for (let st = 1; st <= MAX_STARS; st++)
        for (let i = 0; i < TIERS.length - 1; i++) {
            const maxLo = Math.max(...ROLES.map((r) => pw(TIERS[i], r, l, st))),
                minHi = Math.min(
                    ...ROLES.map((r) => pw(TIERS[i + 1], r, l, st)),
                );
            if (maxLo >= minHi) bad++;
        }
console.log(
    bad === 0
        ? "OK: at equal level and stars, every higher tier beats every lower one"
        : `FAIL: ${bad} overlaps`,
);
for (let i = 0; i < TIERS.length - 1; i++)
    console.log(
        `${TIERS[i]} 5* / ${TIERS[i + 1]} 1* at level 1: ${(pw(TIERS[i], "bal", 1, 5) / pw(TIERS[i + 1], "bal", 1, 1)).toFixed(2)}`,
    );
