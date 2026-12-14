// scripts/gacha-test.mjs
// 200k pulls: checks the 7 rates, both pity limits and the "10-pull has an SR or better" rule.
// Stand-in heroes fill any tier that has no hero yet, so this works before the roster is complete.
import { HEROES, TIERS } from "../src/game/data.js";
import { summon, PITY_SSR, PITY_SSSR } from "../src/game/economy.js";
for (const t of TIERS)
    if (!HEROES.some((h) => h.rarity === t))
        HEROES.push({ ...HEROES[0], id: `fake-${t}`, rarity: t });
const idx = (r) => TIERS.indexOf(r);
let save = { gems: 9e9, gold: 0, pity: 0, pity2: 0, owned: {} };
const c = Object.fromEntries(TIERS.map((t) => [t, 0]));
let sinceSSR = 0,
    sinceSSSR = 0,
    worstSSR = 0,
    worstSSSR = 0,
    noSR10 = 0;
for (let i = 0; i < 20000; i++) {
    const r = summon(save, 10);
    save = r.save;
    if (!r.results.some((x) => idx(x.rarity) >= 3)) noSR10++;
    for (const x of r.results) {
        c[x.rarity]++;
        sinceSSR = idx(x.rarity) >= 4 ? 0 : sinceSSR + 1;
        sinceSSSR = idx(x.rarity) >= 5 ? 0 : sinceSSSR + 1;
        worstSSR = Math.max(worstSSR, sinceSSR + 1);
        worstSSSR = Math.max(worstSSSR, sinceSSSR + 1);
    }
}
const t = 200000;
console.log(
    Object.fromEntries(
        TIERS.map((k) => [k, ((c[k] / t) * 100).toFixed(2) + "%"]),
    ),
);
console.log({
    longestWithoutSSR: worstSSR,
    limitSSR: PITY_SSR,
    longestWithoutSSSR: worstSSSR,
    limitSSSR: PITY_SSSR,
    tenPullsWithoutSR: noSR10,
});
console.log(
    worstSSR <= PITY_SSR && worstSSSR <= PITY_SSSR && noSR10 === 0
        ? "OK"
        : "FAIL",
);
