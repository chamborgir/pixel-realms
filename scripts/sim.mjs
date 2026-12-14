import {
    createBattle,
    step,
    drainEvents,
    refreshStats,
    castUlt,
} from "../src/game/engine.js";
const owned = {
    gen: { lvl: 1, stars: 1 },
    brann: { lvl: 1, stars: 1 },
    pip: { lvl: 1, stars: 1 },
    kaze: { lvl: 1, stars: 1 },
};
const b = createBattle({
    team: ["brann", "kaze", "gen", "pip"],
    owned,
    wave: 1,
    auto: true,
});
let gold = 0,
    gems = 0,
    ults = 0,
    fails = 0,
    bossClears = 0,
    t = 0;
const cost = (l) => Math.round(50 * Math.pow(1.25, l - 1));
while (t < 30 * 60 * 1000) {
    // 30 min of game time
    step(b, 50);
    t += 50;
    for (const e of drainEvents(b)) {
        if (e.type === "kill") gold += e.gold;
        if (e.type === "waveClear") {
            gems += e.gems;
            if (e.boss) bossClears++;
        }
        if (e.type === "waveFail") fails++;
        if (e.type === "ult") ults++;
    }
    // auto-level cheapest hero to mimic a player spending gold
    let id = Object.keys(owned).sort((a, c) => owned[a].lvl - owned[c].lvl)[0];
    while (gold >= cost(owned[id].lvl)) {
        gold -= cost(owned[id].lvl);
        owned[id].lvl++;
        refreshStats(b, owned);
    }
}
console.log({
    wave: b.wave,
    gems,
    ults,
    fails,
    bossClears,
    lvls: Object.fromEntries(Object.entries(owned).map(([k, v]) => [k, v.lvl])),
});
