// Equipment: 6 slots x 7 tiers x 5 items = 210 items. Every copy a player owns is its own "instance" that can be
// equipped by ONE hero at a time. All stats are percentages of the hero, so gear scales with level and stars.
//   save.inv   = [{ uid, id, stars }]            every item copy the player owns
//   save.equip = { heroId: { slotId: uid } }     what each hero wears
//   save.found = { itemId: 1 }                   items ever found (the Item Index)
//   save.uidN  = next uid
// Pure functions that return a new save (or null), like economy.js.
import { CFG } from "./config.js";
import { RARITY, TIERS } from "./data.js";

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

// ---------- stars ----------
const list = (v, d) =>
    Array.isArray(v) &&
    v.length &&
    v.every((x) => Number.isFinite(Number(x)) && Number(x) >= 0)
        ? v.map(Number)
        : d;
export const ITEM_STAR_COPIES = list(CFG.ITEM_STAR_COPIES, [2, 3, 4, 5]);
const ITEM_STAR_GOLD = list(CFG.ITEM_STAR_GOLD, [300, 1500, 6000, 20000]);
export const ITEM_MAX_STARS = ITEM_STAR_COPIES.length + 1;
/** What the next star of an item costs: { copies, gold } (copies = spare, unequipped copies of the SAME item), null at max stars. */
export function itemStarCost(rarity, stars) {
    if (stars >= ITEM_MAX_STARS) return null;
    const i = Math.max(0, stars - 1);
    return {
        copies: ITEM_STAR_COPIES[i],
        gold: Math.round(
            (ITEM_STAR_GOLD[Math.min(i, ITEM_STAR_GOLD.length - 1)] || 0) *
                RARITY[rarity].mult,
        ),
    };
}
export const starMult = (stars) => 1 + CFG.ITEM_STAR_BONUS * (stars - 1);
/** The bonus an item gives at a star level: { atk: 4, crit: 1.5 } in percent. */
export function itemStats(item, stars = 1) {
    return Object.fromEntries(
        Object.entries(item.stats).map(([k, v]) => [
            k,
            round1(v * starMult(stars)),
        ]),
    );
}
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

/** Give the player a new copy of an item. */
export function addItem(save, itemId) {
    if (!ITEM_BY_ID[itemId]) return save;
    const uid = save.uidN || 1;
    return {
        ...save,
        uidN: uid + 1,
        inv: [...(save.inv || []), { uid, id: itemId, stars: 1 }],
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

/** Spend spare copies + gold to add a star to an item copy. Returns the new save, or null. */
export function starUpItem(save, uid) {
    const inst = getInst(save, uid),
        item = inst && ITEM_BY_ID[inst.id];
    const c = item && itemStarCost(item.rarity, inst.stars);
    if (!c || save.gold < c.gold) return null;
    const spare = (save.inv || []).filter(
        (x) => x.id === inst.id && x.uid !== uid && !equippedBy(save, x.uid),
    );
    if (spare.length < c.copies) return null;
    const eat = new Set(spare.slice(0, c.copies).map((x) => x.uid)); // the lowest-star spare copies go first
    return {
        ...save,
        gold: save.gold - c.gold,
        inv: save.inv
            .filter((x) => !eat.has(x.uid))
            .map((x) => (x.uid === uid ? { ...x, stars: x.stars + 1 } : x)),
    };
}
export const spareCopies = (save, inst) =>
    (save.inv || []).filter(
        (x) =>
            x.id === inst.id && x.uid !== inst.uid && !equippedBy(save, x.uid),
    ).length;

/** Sell an item copy that nobody wears. */
export function sellItem(save, uid) {
    const inst = getInst(save, uid),
        item = inst && ITEM_BY_ID[inst.id];
    if (!item || equippedBy(save, uid)) return null;
    return {
        ...save,
        gold: save.gold + sellPrice(item),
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
        for (const [k, v] of Object.entries(itemStats(item, inst.stars)))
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
export const gearedOwned = (save) =>
    Object.fromEntries(
        Object.entries(save.owned).map(([id, h]) => [
            id,
            { ...h, gear: gearBonus(save, id) },
        ]),
    );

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
/** The item ids a cleared wave drops (a boss wave always drops ITEM_DROP_BOSS items). */
export function waveDrops(wave, boss, rng = Math.random) {
    const n = boss
        ? Math.max(0, Math.floor(CFG.ITEM_DROP_BOSS))
        : rng() < CFG.ITEM_DROP_WAVE
          ? 1
          : 0;
    return Array.from({ length: n }, () => rollItem(wave, rng));
}

/** Repair the equipment part of a loaded save (unknown items, copies worn twice, wrong slot...). */
export function normalizeGear(s) {
    const inv = (Array.isArray(s.inv) ? s.inv : [])
        .filter((x) => x && ITEM_BY_ID[x.id] && Number.isFinite(x.uid))
        .map((x) => ({
            uid: x.uid,
            id: x.id,
            stars: Math.min(
                ITEM_MAX_STARS,
                Math.max(1, Math.floor(x.stars) || 1),
            ),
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
