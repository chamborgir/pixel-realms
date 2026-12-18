// Equipment: 6 slots x 7 tiers x 5 items = 210 items. Every copy a player owns is its own "instance" that can be
// equipped by ONE hero at a time. All stats are percentages of the hero, so gear scales with level and stars.
//   save.inv   = [{ uid, id, lvl, spent, paid }]  every item copy the player owns (lvl 1-50, spent = gold put into levels, paid = what it was bought with)
//   save.equip = { heroId: { slotId: uid } }     what each hero wears
//   save.found = { itemId: 1 }                   items ever found (the Item Index)
//   save.uidN  = next uid
// Pure functions that return a new save (or null), like economy.js.
import { CFG } from "./config.js";
import { RARITY, TIERS } from "./data.js";
import { levelCost } from "./economy.js";

export const STATS = {
    atk: "ATK",
    hp: "HP",
    def: "DEF",
    crit: "CRIT",
    spd: "SPD",
};
export const STAT_ORDER = ["atk", "hp", "def", "crit", "spd"];
export const SLOTS = [
    { id: "weapon", type: "Sword", label: "WEAPON" },
    { id: "helmet", type: "Helmet", label: "HELMET" },
    { id: "armor", type: "Armor", label: "ARMOR" },
    { id: "boots", type: "Boots", label: "BOOTS" },
    { id: "ring", type: "Ring", label: "RING" },
    { id: "pendant", type: "Pendant", label: "PENDANT" },
];
export const SLOT_IDS = SLOTS.map((s) => s.id);

// the 5 items of every tier differ by name and by stat mix. [stat, % at tier C], multiplied by the tier (C x1 ... SSSR+ x7)
const MIX = {
    weapon: [
        [["atk", 4]],
        [
            ["atk", 3],
            ["crit", 1.5],
        ],
        [
            ["atk", 3],
            ["spd", 2],
        ],
        [
            ["atk", 3],
            ["hp", 2],
        ],
        [
            ["atk", 2],
            ["crit", 3],
        ],
    ],
    helmet: [
        [["hp", 4]],
        [
            ["hp", 3],
            ["def", 1],
        ],
        [
            ["hp", 3],
            ["atk", 1.5],
        ],
        [
            ["def", 2],
            ["hp", 2],
        ],
        [
            ["hp", 2.5],
            ["crit", 1.5],
        ],
    ],
    armor: [
        [
            ["def", 2],
            ["hp", 2],
        ],
        [["hp", 5]],
        [
            ["def", 2.5],
            ["atk", 1],
        ],
        [
            ["hp", 3],
            ["def", 1.5],
        ],
        [["def", 3]],
    ],
    boots: [
        [["spd", 3]],
        [
            ["spd", 2],
            ["def", 1],
        ],
        [
            ["spd", 2],
            ["hp", 2],
        ],
        [
            ["spd", 2],
            ["atk", 1.5],
        ],
        [
            ["def", 2],
            ["hp", 2],
        ],
    ],
    ring: [
        [["atk", 3]],
        [["crit", 3]],
        [
            ["atk", 2],
            ["crit", 2],
        ],
        [
            ["atk", 2],
            ["spd", 2],
        ],
        [
            ["atk", 2],
            ["hp", 2],
        ],
    ],
    pendant: [
        [
            ["hp", 3],
            ["atk", 1.5],
        ],
        [["hp", 4]],
        [["atk", 3]],
        [
            ["hp", 2],
            ["def", 1.5],
        ],
        [
            ["atk", 2],
            ["crit", 2],
        ],
    ],
};
const PREFIX = {
    C: ["Rusty", "Worn", "Crude", "Plain", "Old"],
    UC: ["Sturdy", "Iron", "Hardened", "Polished", "Fine"],
    R: ["Steel", "Knight's", "Hunter's", "Silver", "Tempered"],
    SR: ["Mystic", "Shadow", "Storm", "Crimson", "Jade"],
    SSR: ["Dragon", "Phoenix", "Celestial", "Golden", "Thunder"],
    SSSR: ["Demon", "Void", "Abyssal", "Eclipse", "Inferno"],
    "SSSR+": ["Mythic", "Eternal", "Cosmic", "Primordial", "Divine"],
};
const NOUN = {
    weapon: ["Sword", "Blade", "Saber", "Katana", "Edge"],
    helmet: ["Cap", "Helm", "Hood", "Crown", "Visor"],
    armor: ["Vest", "Mail", "Plate", "Robe", "Cuirass"],
    boots: ["Shoes", "Boots", "Greaves", "Sandals", "Treads"],
    ring: ["Band", "Ring", "Loop", "Signet", "Seal"],
    pendant: ["Charm", "Pendant", "Amulet", "Locket", "Talisman"],
};

const round1 = (v) => Math.round(v * 10) / 10;
export const ITEMS = [];
for (const slot of SLOT_IDS) {
    TIERS.forEach((tier, ti) => {
        for (let i = 0; i < 5; i++) {
            const stats = {};
            for (const [k, base] of MIX[slot][i])
                stats[k] = round1(
                    base * RARITY[tier].mult * CFG.ITEM_STAT_MULT,
                );
            ITEMS.push({
                id: `${slot}_${ti}_${i}`,
                slot,
                rarity: tier,
                name: `${PREFIX[tier][i]} ${NOUN[slot][i]}`,
                stats,
            });
        }
    });
}
export const ITEM_BY_ID = Object.fromEntries(ITEMS.map((it) => [it.id, it]));
export const itemById = (id) => ITEM_BY_ID[id];
export const slotOf = (id) => SLOTS.find((s) => s.id === id);

// ---------- levels ----------
export const ITEM_MAX_LEVEL = Math.max(1, Math.floor(CFG.ITEM_MAX_LEVEL));
/** How good an item's bonuses are in total (a plain 4% ATK item = 4). DEF / CRIT / SPD count more than HP. Shop prices and level costs follow it. */
export function itemWorth(item) {
    const norm = RARITY[item.rarity].mult * CFG.ITEM_STAT_MULT;
    return Object.entries(item.stats).reduce(
        (a, [k, v]) => a + (v / norm) * (Number(CFG.ITEM_STAT_VALUE[k]) || 1),
        0,
    );
}
/** Gold for the next level of an item (a hero level x ITEM_LEVEL_COST_MULT, scaled by what the item gives), null at the max level. */
export function itemLevelCost(item, lvl) {
    if (lvl >= ITEM_MAX_LEVEL) return null;
    return Math.max(
        1,
        Math.round(
            levelCost(lvl) * CFG.ITEM_LEVEL_COST_MULT * (itemWorth(item) / 4),
        ),
    );
}
export const levelMult = (lvl) => 1 + CFG.ITEM_LEVEL_BONUS * (lvl - 1);
/** The bonus an item gives at a level: { atk: 4, crit: 1.5 } in percent. */
export function itemStats(item, lvl = 1) {
    return Object.fromEntries(
        Object.entries(item.stats).map(([k, v]) => [
            k,
            round1(v * levelMult(lvl)),
        ]),
    );
}
/** Base value of an item that was found (not bought): gold, x the item's tier. */
export const sellPrice = (item) =>
    Math.round(CFG.ITEM_SELL_GOLD * RARITY[item.rarity].mult);

// ---------- inventory ----------
export const getInst = (save, uid) =>
    (save.inv || []).find((x) => x.uid === uid) || null;
export function equippedBy(save, uid) {
    for (const [heroId, slots] of Object.entries(save.equip || {}))
        if (Object.values(slots).includes(uid)) return heroId;
    return null;
}
export const equippedUid = (save, heroId, slot) =>
    (save.equip && save.equip[heroId] && save.equip[heroId][slot]) || null;

/** Give the player a new copy of an item. paid = { cur: 'gold' | 'gems', amount } when it was bought (selling gives half of it back). */
export function addItem(save, itemId, paid = null) {
    if (!ITEM_BY_ID[itemId]) return save;
    const uid = save.uidN || 1;
    return {
        ...save,
        uidN: uid + 1,
        inv: [...(save.inv || []), { uid, id: itemId, lvl: 1, spent: 0, paid }],
        found: { ...(save.found || {}), [itemId]: 1 },
    };
}

/** Put an item copy on a hero. A copy worn by another hero is taken off that hero first. Returns the new save, or null. */
export function equipItem(save, heroId, uid) {
    const inst = getInst(save, uid),
        item = inst && ITEM_BY_ID[inst.id];
    if (!item || !save.owned[heroId]) return null;
    const equip = {};
    for (const [h, slots] of Object.entries(save.equip || {}))
        equip[h] = Object.fromEntries(
            Object.entries(slots).filter(([, u]) => u !== uid),
        );
    equip[heroId] = { ...(equip[heroId] || {}), [item.slot]: uid };
    return { ...save, equip };
}
export function unequipSlot(save, heroId, slot) {
    const cur = save.equip && save.equip[heroId];
    if (!cur || !cur[slot]) return null;
    const { [slot]: _gone, ...rest } = cur;
    return { ...save, equip: { ...save.equip, [heroId]: rest } };
}

/** Spend gold to raise an item copy one level (max ITEM_MAX_LEVEL). Duplicates are NOT used up. Returns the new save, or null. */
export function levelUpItem(save, uid) {
    const inst = getInst(save, uid),
        item = inst && ITEM_BY_ID[inst.id];
    const cost = item && itemLevelCost(item, inst.lvl);
    if (!cost || save.gold < cost) return null;
    return {
        ...save,
        gold: save.gold - cost,
        inv: save.inv.map((x) =>
            x.uid === uid
                ? { ...x, lvl: x.lvl + 1, spent: (x.spent || 0) + cost }
                : x,
        ),
    };
}

/** What selling a copy gives back: ITEM_SELL_PCT of what it was bought with (gems stay gems) plus the same share of the gold put into its levels.
 *  A copy that was found (not bought) is worth its base value in gold. */
export function sellValue(inst) {
    const item = ITEM_BY_ID[inst.id],
        out = {
            gold: Math.round((inst.spent || 0) * CFG.ITEM_SELL_PCT),
            gems: 0,
        };
    if (inst.paid)
        out[inst.paid.cur] += Math.round(inst.paid.amount * CFG.ITEM_SELL_PCT);
    else if (item) out.gold += sellPrice(item);
    return out;
}

/** Sell an item copy that nobody wears. */
export function sellItem(save, uid) {
    const inst = getInst(save, uid),
        item = inst && ITEM_BY_ID[inst.id];
    if (!item || equippedBy(save, uid)) return null;
    const v = sellValue(inst);
    return {
        ...save,
        gold: save.gold + v.gold,
        gems: save.gems + v.gems,
        inv: save.inv.filter((x) => x.uid !== uid),
    };
}

// ---------- hero bonus ----------
/** Total gear bonus of a hero as fractions: { atk: 0.35, hp: 0.2, def: 0.1, crit: 0.05, spd: 0.04 } (capped). */
export function gearBonus(save, heroId) {
    const sum = { atk: 0, hp: 0, def: 0, crit: 0, spd: 0 };
    const worn = (save.equip && save.equip[heroId]) || {};
    for (const uid of Object.values(worn)) {
        const inst = getInst(save, uid),
            item = inst && ITEM_BY_ID[inst.id];
        if (!item) continue;
        for (const [k, v] of Object.entries(itemStats(item, inst.lvl)))
            sum[k] += v;
    }
    return {
        atk: sum.atk / 100,
        hp: sum.hp / 100,
        def: Math.min(CFG.ITEM_CAP_DEF, sum.def) / 100,
        crit: Math.min(CFG.ITEM_CAP_CRIT, sum.crit) / 100,
        spd: Math.min(CFG.ITEM_CAP_SPD, sum.spd) / 100,
    };
}
/** save.owned with every hero's gear bonus attached (heroStats reads prog.gear). Use this wherever stats or power are shown. */
export const gearedOwned = (save) => {
    const rb = (save.rebirth || 0) * CFG.REBIRTH_POWER_BONUS; // every rebirth adds a little ATK / HP to all heroes (counts as gear in the stats and in the team power)
    return Object.fromEntries(
        Object.entries(save.owned).map(([id, h]) => {
            const g = gearBonus(save, id);
            return [
                id,
                { ...h, gear: { ...g, atk: g.atk + rb, hp: g.hp + rb } },
            ];
        }),
    );
};

// ---------- drops ----------
/** Roll the item a wave drops. The deeper the wave, the better the tiers that can drop. */
export function rollItem(wave, rng = Math.random) {
    const cap = Math.min(
        TIERS.length - 1,
        1 + Math.floor((wave - 1) / Math.max(1, CFG.ITEM_TIER_WAVES)),
    );
    const w = CFG.ITEM_DROP_WEIGHTS;
    const tiers = TIERS.slice(0, cap + 1);
    let r = rng() * tiers.reduce((a, t) => a + (Number(w[t]) || 0), 0);
    let tier = tiers[0];
    for (const t of tiers) {
        if ((r -= Number(w[t]) || 0) < 0) {
            tier = t;
            break;
        }
    }
    const slot = SLOT_IDS[Math.floor(rng() * SLOT_IDS.length)];
    return `${slot}_${TIERS.indexOf(tier)}_${Math.floor(rng() * 5)}`;
}
/** A random item with the tier odds of ITEM_ODDS (used by boss drops and the shop). */
export function rollByOdds(rng = Math.random, odds = CFG.ITEM_ODDS) {
    let r = rng() * TIERS.reduce((a, t) => a + (Number(odds[t]) || 0), 0);
    let tier = TIERS[0];
    for (const t of TIERS) {
        if ((r -= Number(odds[t]) || 0) < 0) {
            tier = t;
            break;
        }
    }
    return `${SLOT_IDS[Math.floor(rng() * SLOT_IDS.length)]}_${TIERS.indexOf(tier)}_${Math.floor(rng() * 5)}`;
}
/** The item ids a cleared wave drops: a boss wave drops ITEM_DROP_BOSS items with the ITEM_ODDS tiers, a normal wave may drop one (tiers grow with the wave). */
export function waveDrops(wave, boss, rng = Math.random) {
    if (boss)
        return Array.from(
            { length: Math.max(0, Math.floor(CFG.ITEM_DROP_BOSS)) },
            () => (rng() < CFG.ITEM_DROP_BOSS_CHANCE ? rollByOdds(rng) : null),
        ).filter(Boolean);
    return rng() < CFG.ITEM_DROP_WAVE ? [rollItem(wave, rng)] : [];
}

/** Repair the equipment part of a loaded save (unknown items, copies worn twice, wrong slot...). */
export function normalizeGear(s) {
    const inv = (Array.isArray(s.inv) ? s.inv : [])
        .filter((x) => x && ITEM_BY_ID[x.id] && Number.isFinite(x.uid))
        .map((x) => ({
            uid: x.uid,
            id: x.id,
            // saves from the star system: every old star becomes about 7 levels
            lvl: Math.min(
                ITEM_MAX_LEVEL,
                Math.max(
                    1,
                    Math.floor(
                        Number.isFinite(x.lvl)
                            ? x.lvl
                            : 1 + ((x.stars || 1) - 1) * 7.5,
                    ),
                ),
            ),
            spent:
                Number.isFinite(x.spent) && x.spent > 0
                    ? Math.floor(x.spent)
                    : 0,
            paid:
                x.paid &&
                (x.paid.cur === "gold" || x.paid.cur === "gems") &&
                x.paid.amount > 0
                    ? { cur: x.paid.cur, amount: Math.floor(x.paid.amount) }
                    : null,
        }));
    const seenUid = new Set(),
        clean = [];
    for (const x of inv) {
        if (!seenUid.has(x.uid)) {
            seenUid.add(x.uid);
            clean.push(x);
        }
    }
    const taken = new Set(),
        equip = {};
    for (const [h, slots] of Object.entries(s.equip || {})) {
        if (!s.owned[h]) continue;
        for (const [slot, uid] of Object.entries(slots || {})) {
            const it = clean.find((x) => x.uid === uid);
            if (!it || ITEM_BY_ID[it.id].slot !== slot || taken.has(uid))
                continue;
            taken.add(uid);
            equip[h] = { ...(equip[h] || {}), [slot]: uid };
        }
    }
    const found = { ...(s.found || {}) };
    for (const x of clean) found[x.id] = 1;
    s.inv = clean;
    s.equip = equip;
    s.found = found;
    s.uidN = Math.max(
        Math.floor(s.uidN) || 1,
        ...clean.map((x) => x.uid + 1),
        1,
    );
    return s;
}
