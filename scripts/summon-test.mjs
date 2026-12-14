// Every pull must add exactly ONE card/new hero/gold payout; gems must drop by the right cost.
import { summon, COST } from "../src/game/economy.js";
const ids = [
    "brann",
    "gen",
    "pip",
    "kaze",
    "vela",
    "nova",
    "hotaru",
    "rook",
    "sol",
];
let save = {
    gems: 1e9,
    gold: 0,
    pity: 0,
    pulls: 0,
    owned: Object.fromEntries(
        ids.map((id) => [id, { lvl: 1, stars: 1, cards: 0 }]),
    ),
};
const total = (s) =>
    Object.values(s.owned).reduce(
        (a, h) => a + (h.cards || 0) + (h.stars - 1) * 3,
        0,
    ) + Object.keys(s.owned).length; // a new hero counts as 1
let bad = 0;
for (let i = 0; i < 2000; i++) {
    const n = i % 2 ? 10 : 1,
        before = total(save),
        g = save.gems;
    const r = summon(save, n);
    if (
        r.results.length !== n ||
        g - r.save.gems !== COST[n] ||
        total(r.save) - before !== n
    )
        bad++;
    save = r.save;
}
console.log(
    bad === 0 ? "OK: each pull = exactly 1 card" : `FAIL: ${bad} bad summons`,
);

// Star up: one click = exactly one star and CARDS_PER_STAR cards, never more.
import { starUp, CARDS_PER_STAR } from "../src/game/economy.js";
let st = { owned: { kaze: { lvl: 1, stars: 1, cards: 8 } } };
const s1 = starUp(st, "kaze");
const s2 = starUp(s1, "kaze");
const s3 = starUp(s2, "kaze");
console.log(
    s1.owned.kaze.stars === 2 &&
        s1.owned.kaze.cards === 8 - CARDS_PER_STAR &&
        s2.owned.kaze.stars === 3 &&
        s2.owned.kaze.cards === 8 - 2 * CARDS_PER_STAR &&
        s3 === null
        ? "OK: star up spends one star worth of cards per click"
        : "FAIL: star up",
);
