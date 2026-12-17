// Gacha + progression rules. Pure functions: easy to test and easy to move to a server later.
import { HEROES, RARITY, TIERS } from "./data.js";
import { heroStats } from "./engine.js";
import { CFG } from "./config.js";

// ---- banners: three ways to pull ----
// slots = the odds of every normal pull, guarantee = the odds of the guaranteed pull (weights, they need not add up to 100).
// Each banner counts its own pulls: every 10th pull is the guaranteed pull and draws from the guarantee table only,
// the other nine draw from slots. So a x10 from a fresh counter holds exactly one guaranteed pull, its last hero.
export const BANNERS = {
    normal: {
        name: "NORMAL",
        color: "#7fd3ff",
        cost: { 1: CFG.COST_NORMAL_1, 10: CFG.COST_NORMAL_10 },
        min: "SR",
        slots: CFG.ODDS_NORMAL_SLOTS,
        guarantee: CFG.ODDS_NORMAL_GUARANTEE,
    },
    ultra: {
        name: "ULTRA",
        color: "#ffd23f",
        cost: { 1: CFG.COST_ULTRA_1, 10: CFG.COST_ULTRA_10 },
        min: "SSR",
        slots: CFG.ODDS_ULTRA_SLOTS,
        guarantee: CFG.ODDS_ULTRA_GUARANTEE,
    },
    super: {
        name: "SUPER",
        color: "#ff4d6d",
        cost: { 1: CFG.COST_SUPER_1, 10: CFG.COST_SUPER_10 },
        min: "SSSR",
        slots: CFG.ODDS_SUPER_SLOTS,
        guarantee: CFG.ODDS_SUPER_GUARANTEE,
    },
};
export const BANNER_IDS = Object.keys(BANNERS);
export const GUARANTEE_EVERY = CFG.GUARANTEE_EVERY;
export const FREE_PULLS = CFG.FREE_PULLS; // every new player starts with this many free NORMAL pulls instead of starter heroes
// SOLO_GUARANTEE: the guaranteed pull is the ONLY hero of the banner's tier (or better) in a x10. Pulls 1-9 only draw from
// the tiers of `slots` that are below the banner's `min` tier, and the global pity only upgrades the guaranteed pull.
export const SOLO_GUARANTEE = true;
export const effectiveSlots = (id) => {
    const bn = BANNERS[id],
        cap = TIERS.indexOf(bn.min);
    if (!SOLO_GUARANTEE) return bn.slots;
    const low = Object.fromEntries(
        Object.entries(bn.slots).filter(([t]) => TIERS.indexOf(t) < cap),
    );
    return Object.keys(low).length ? low : bn.slots;
};
export const COST = BANNERS.normal.cost; // normal banner (kept for older code)
// Pity: every 50th pull without an SSR (or better) is a guaranteed SSR or better,
// and every 200th pull without an SSSR (or better) is a guaranteed SSSR or SSSR+.
export const PITY_SSR = CFG.PITY_SSR,
    PITY_SSSR = CFG.PITY_SSSR;
export const PITY_MAX = PITY_SSR;
// star upgrades: STAR_CARDS / STAR_GOLD hold one entry per upgrade (1>2 stars, 2>3, ...). Max stars = entries + 1.
const list = (v, d) =>
    Array.isArray(v) &&
    v.length &&
    v.every((x) => Number.isFinite(Number(x)) && Number(x) >= 0)
        ? v.map(Number)
        : d;
export const STAR_CARDS = list(CFG.STAR_CARDS, [3, 5, 10, 15, 20]);
export const STAR_GOLD = list(CFG.STAR_GOLD, [500, 2000, 8000, 30000, 100000]);
export const MAX_STARS = STAR_CARDS.length + 1;
export const MAX_LEVEL = CFG.MAX_LEVEL;
const TIER_COST = (rarity) =>
    1 + (RARITY[rarity].mult - 1) * CFG.STAR_GOLD_TIER; // C = 1x ... SSSR+ = 7x of the gold list
/** What the next star of a hero costs: { cards, gold }, or null when it already has the most stars. */
export function starCost(rarity, stars) {
    if (stars >= MAX_STARS) return null;
    const i = Math.max(0, stars - 1);
    return {
        cards: STAR_CARDS[i],
        gold: Math.round(
            (STAR_GOLD[Math.min(i, STAR_GOLD.length - 1)] || 0) *
                TIER_COST(rarity),
        ),
    };
}
const DUP_GOLD = Object.fromEntries(
    TIERS.map((t) => [t, Math.round(RARITY[t].dup * CFG.DUP_GOLD_MULT)]),
); // duplicate of a 5-star hero turns into gold

/** Spend duplicate cards AND gold to raise a hero's star level. Returns the new save, or null. */
export function starUp(save, id) {
    const h = save.owned[id],
        hero = HEROES.find((x) => x.id === id);
    const c = h && hero && starCost(hero.rarity, h.stars);
    if (!c || (h.cards || 0) < c.cards || save.gold < c.gold) return null;
    return {
        ...save,
        gold: save.gold - c.gold,
        owned: {
            ...save.owned,
            [id]: { ...h, stars: h.stars + 1, cards: h.cards - c.cards },
        },
    };
}

/** One number to rank heroes by (used on the Profile screen). */
export const heroPower = (id, prog) => {
    const st = heroStats(id, prog);
    return Math.round(st.hp / 10 + st.atk * 3);
};

export const levelCost = (lvl) =>
    Math.round(CFG.LEVEL_COST_BASE * Math.pow(CFG.LEVEL_COST_GROWTH, lvl - 1));

// Heroes of a tier. If a tier has no heroes yet (roster still being filled in) fall back to the next tier down.
function pool(rarity) {
    for (let i = TIERS.indexOf(rarity); i >= 0; i--) {
        const list = HEROES.filter((h) => h.rarity === TIERS[i]);
        if (list.length) return list;
    }
    return HEROES;
}

// pick a tier from a table of weights { tier: weight }
const pickTier = (rng, table) => {
    const tiers = Object.keys(table);
    const total = tiers.reduce((a, t) => a + table[t], 0);
    let r = rng() * total;
    for (const t of tiers) {
        if ((r -= table[t]) < 0) return t;
    }
    return tiers[tiers.length - 1];
};
const baseRates = (tiers) =>
    Object.fromEntries(tiers.map((t) => [t, RARITY[t].rate]));

// gp = pulls since this banner's last guaranteed pull (0-9). The 10th pull uses the guarantee odds; the global pity
// (SSR+ every 50, SSSR+ every 200) can only ever raise a result.
function rollRarity(banner, gp, pity, pity2, rng) {
    const bn = BANNERS[banner];
    const last = gp + 1 >= GUARANTEE_EVERY;
    let rarity = last
        ? pickTier(rng, bn.guarantee)
        : pickTier(rng, effectiveSlots(banner));
    if (SOLO_GUARANTEE && !last) return rarity; // pity waits for the guaranteed pull, so a x10 never holds a second high-tier hero
    if (pity2 + 1 >= PITY_SSSR && TIERS.indexOf(rarity) < 5)
        rarity = pickTier(rng, baseRates(["SSSR", "SSSR+"]));
    else if (pity + 1 >= PITY_SSR && TIERS.indexOf(rarity) < 4)
        rarity = pickTier(rng, baseRates(["SSR", "SSSR", "SSSR+"]));
    return rarity;
}

/**
 * Pull `count` (1 or 10) heroes from a banner ('normal' | 'super' | 'ultra'). Returns { results, save } or null if the
 * player can't afford it. Every 10th pull of a banner is its one guaranteed pull.
 */
export function summon(
    save,
    count,
    banner = "normal",
    rng = Math.random,
    free = false,
) {
    const bn = BANNERS[banner];
    if (
        free &&
        (banner !== "normal" || !(count >= 1) || (save.freePulls || 0) < count)
    )
        return null; // free pulls: NORMAL banner only
    const cost = free ? 0 : bn && bn.cost[count];
    if (free ? false : !cost || save.gems < cost) return null;
    let gp = (save.gpity && save.gpity[banner]) || 0;
    let pity = save.pity || 0,
        pity2 = save.pity2 || 0;
    let gold = 0;
    const owned = { ...save.owned };
    const results = [];

    for (let i = 0; i < count; i++) {
        let rarity = rollRarity(banner, gp, pity, pity2, rng);

        const list = pool(rarity);
        const hero = list[Math.floor(rng() * list.length)];
        rarity = hero.rarity; // the hero we actually got (pools can fall back while the roster is incomplete)
        gp = (gp + 1) % GUARANTEE_EVERY; // strictly every 10th pull, whatever the other pulls were
        pity = TIERS.indexOf(rarity) >= 4 ? 0 : pity + 1;
        pity2 = TIERS.indexOf(rarity) >= 5 ? 0 : pity2 + 1;
        const cur = owned[hero.id];
        let kind = "new";
        if (!cur) owned[hero.id] = { lvl: 1, stars: 1, cards: 0 };
        else if (cur.stars < MAX_STARS) {
            owned[hero.id] = { ...cur, cards: (cur.cards || 0) + 1 };
            kind = "card";
        } // duplicate -> card
        else {
            kind = "gold";
            gold += DUP_GOLD[rarity];
        } // already 5 stars -> gold instead
        const nx = starCost(rarity, owned[hero.id].stars);
        results.push({
            id: hero.id,
            rarity,
            banner,
            free,
            kind,
            cards: owned[hero.id].cards || 0,
            need: nx ? nx.cards : 0,
            gold: kind === "gold" ? DUP_GOLD[rarity] : 0,
        });
    }

    return {
        results,
        save: {
            ...save,
            gems: save.gems - cost,
            freePulls: free ? save.freePulls - count : save.freePulls || 0,
            gold: save.gold + gold,
            pity,
            pity2,
            owned,
            pulls: (save.pulls || 0) + count,
            gpity: { ...(save.gpity || {}), [banner]: gp },
        },
    };
}
