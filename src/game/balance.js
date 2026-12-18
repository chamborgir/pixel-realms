// Automatic balance. Everything here is a rule, not a list, so new heroes and new enemies fit in without any hand tuning:
//  - hero stats already come from RARITY x role (statsFor in data.js); this file also pulls hand-made special skills and attack
//    speeds back into the band of their kind, so a new hero can never be far stronger than the others of its tier
//  - enemies get a role by body type (tanky slime, fast wolf...); the roles are normalised per world, so the AVERAGE enemy of a
//    world always has exactly the stats of enemyStats(wave): adding a new enemy or body type never makes a world easier or harder
//  - run `node scripts/balance-report.mjs` after adding heroes or enemies: it lists anything that sticks out

// damage multiplier band of each special skill kind (the tier multiplier RARITY.ult is applied on top, in the engine)
export const ULT_BAND = {
    aoe: [4.5, 7],
    single: [9, 15],
    heal: [2, 3.5], // first special (bar 1)
    aoe2: [9, 13],
    single2: [18, 26],
    heal2: [4, 7], // second special (bar 2, SSSR and above)
};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// TEAM BUFF specials: a buff skill gives the whole team a bonus for a few seconds and does no damage itself. pct = the bonus (0.2 = +20%).
// The bonus grows with the hero's tier (tierIdx 0 = C ... 6 = SSSR+) inside the band of its stat; a buff of the same stat never stacks, the stronger one wins.
export const BUFF_BAND = {
    atk: [0.12, 0.3],
    def: [0.1, 0.25],
    spd: [0.12, 0.3],
    crit: [0.1, 0.25],
};
export const BUFF_DUR = [6000, 8400]; // ms
export const BUFF_LABEL = {
    atk: "ATK",
    def: "DEF",
    spd: "SPEED",
    crit: "CRIT",
};
export function buffValues(stat, tierIdx) {
    const [lo, hi] = BUFF_BAND[stat] || BUFF_BAND.atk,
        k = clamp(tierIdx, 0, 6) / 6;
    return {
        pct: Math.round((lo + (hi - lo) * k) * 100) / 100,
        dur: Math.round(BUFF_DUR[0] + (BUFF_DUR[1] - BUFF_DUR[0]) * k),
    };
}
export function balanceUlt(def, second = false, tierIdx = 3) {
    if (def && def.type === "buff") {
        // stat, bonus and length are always inside the bands, whatever the hero says
        const stat = BUFF_BAND[def.stat] ? def.stat : "atk",
            [lo, hi] = BUFF_BAND[stat];
        const base = buffValues(stat, tierIdx);
        return {
            ...def,
            stat,
            pct: clamp(
                Number.isFinite(Number(def.pct)) ? Number(def.pct) : base.pct,
                lo,
                hi,
            ),
            dur: clamp(
                Number.isFinite(Number(def.dur)) ? Number(def.dur) : base.dur,
                BUFF_DUR[0],
                BUFF_DUR[1],
            ),
        };
    }
    if (!def || !def.type || !ULT_BAND[def.type + (second ? "2" : "")])
        return def;
    const [lo, hi] = ULT_BAND[def.type + (second ? "2" : "")];
    const mult = Number.isFinite(Number(def.mult))
        ? clamp(Number(def.mult), lo, hi)
        : (lo + hi) / 2; // a missing multiplier gets the middle of the band
    return { ...def, mult };
}

// attack interval (ms) of each hero role; a hand-set speed may differ by at most 15%
export const ROLE_SPD = { tank: 1150, bal: 1000, fury: 880 };
export function balanceSpd(spd, role) {
    const base = ROLE_SPD[role] || ROLE_SPD.bal;
    return Number.isFinite(Number(spd))
        ? Math.round(clamp(Number(spd), base * 0.85, base * 1.15))
        : base;
}

// enemy roles by body type: hp / atk factors. A body type that is not listed here is a plain 1 / 1 enemy.
// An enemy (or boss) can also set its own hp / atk factor in data.js, e.g. { name: 'Stone Giant', grid: 'giant', hp: 1.2 }.
export const GRID_ROLE = {
    slime: { hp: 1.3, atk: 0.8 },
    oni: { hp: 1, atk: 1.1 },
    giant: { hp: 1.5, atk: 1 },
    samurai: { hp: 1, atk: 1.05 },
    wolf: { hp: 0.8, atk: 1.25 },
    wisp: { hp: 0.7, atk: 1.15 },
};
const rawFoe = (d) => {
    const r = GRID_ROLE[d.grid] || { hp: 1, atk: 1 };
    return {
        hp: r.hp * (Number(d.hp) || 1),
        atk: r.atk * (Number(d.atk) || 1),
    };
};
const mean = (xs) => xs.reduce((a, x) => a + x, 0) / Math.max(1, xs.length);

/** hp / atk factors of one regular enemy: its role divided by the average role of the enemies that can appear in the same world */
export function foeMods(enemies, key, world) {
    const pool = Object.keys(enemies).filter((k) =>
        enemies[k].worlds.includes(world),
    );
    const list = pool.length ? pool : Object.keys(enemies);
    const mh = mean(list.map((k) => rawFoe(enemies[k]).hp)),
        ma = mean(list.map((k) => rawFoe(enemies[k]).atk));
    const me = rawFoe(enemies[key]);
    return { hp: me.hp / mh, atk: me.atk / ma };
}
/** hp / atk factors of a boss, from its body type, but only half as strong (a boss is a fixed 12x HP fight already), normalised over all bosses */
export function bossMods(bosses, idx) {
    const soft = (d) => {
        const r = rawFoe(d);
        return { hp: 1 + (r.hp - 1) * 0.5, atk: 1 + (r.atk - 1) * 0.5 };
    };
    const all = bosses.map(soft),
        me = soft(bosses[idx]);
    return {
        hp: me.hp / mean(all.map((x) => x.hp)),
        atk: me.atk / mean(all.map((x) => x.atk)),
    };
}
