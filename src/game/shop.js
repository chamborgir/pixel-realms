// Item shop: 6 random items, a new stock every SHOP_MINUTES (kept as a timestamp in the save, so it keeps counting while the
// game is closed), a manual refresh for gems, and a pity: every SHOP_PITY manual refreshes without a SSSR+ item the next
// stock holds one. Items cost gold (low tiers) or gems (high tiers). Pure functions, like economy.js.
//   save.shop = { at, ids: [itemId x6], sold: [bool x6], pity, n }
//   at = when this stock appeared (ms since 1970), n = manual refreshes made in this stock (raises the refresh price)
import { CFG } from "./config.js";
import { TIERS } from "./data.js";
import { ITEM_BY_ID, ITEMS, rollByOdds, addItem, itemWorth } from "./items.js";

export const SHOP_SIZE = Math.max(1, Math.floor(CFG.SHOP_SIZE));
export const SHOP_MS = Math.max(0.1, CFG.SHOP_MINUTES) * 60000;
const TOP = TIERS[TIERS.length - 1];

/** gold or gems, and how many, for an item: the tier sets the currency and base price, and the item's own bonuses scale it
 *  (a plain 4% ATK item costs the base price, DEF and CRIT are worth more than HP, so armor with big DEF beats boots with a little SPD) */
export function priceOf(item) {
    const [cur, base] = CFG.ITEM_PRICE[item.rarity] || ["gold", 1000];
    return {
        cur: cur === "gems" ? "gems" : "gold",
        amount: Math.max(1, Math.round((Number(base) * itemWorth(item)) / 4)),
    };
}

/** milliseconds until the stock refreshes by itself (0 or less = it is due now) */
export const msLeft = (save, now = Date.now()) =>
    save.shop ? save.shop.at + SHOP_MS - now : 0;
export const needsRefresh = (save, now = Date.now()) =>
    !save.shop || msLeft(save, now) <= 0;

/** what a manual refresh costs: a share of your gems (min 500, max 2,500), +25% for every refresh you already did in this same stock */
/** what a manual refresh costs: 500 + 12.5% of the gems above 1,000 (max 2,500), +25% for every refresh you already did in this same stock.
 *  Every number falls back to a default, so a missing config line can never turn the price into NaN. */
const pick = (v, d) =>
    Number.isFinite(Number(v)) && v !== null && v !== undefined && v !== ""
        ? Number(v)
        : d;
export function refreshCost(save) {
    const gems = Math.max(0, Math.floor(pick(save.gems, 0)));
    const step = Math.max(1, Math.floor(pick(CFG.SHOP_REFRESH_ROUND, 50)));
    const lo = Math.max(1, Math.floor(pick(CFG.SHOP_REFRESH_MIN, 500)));
    const hi = Math.max(lo, Math.floor(pick(CFG.SHOP_REFRESH_MAX, 2500)));
    const start = pick(CFG.SHOP_REFRESH_START, 1000),
        grow = pick(CFG.SHOP_REFRESH_GROW, 0.125),
        more = pick(CFG.SHOP_REFRESH_STEP, 0.25);
    const base = Math.min(
        hi,
        Math.max(
            lo,
            Math.floor((lo + Math.max(0, gems - start) * grow) / step) * step,
        ),
    );
    const done = pick(save.shop && save.shop.n, 0); // manual refreshes already made in the current stock
    return Math.max(lo, Math.floor((base * (1 + more * done)) / step) * step);
}

export const refreshesToPity = (save) =>
    Math.max(0, CFG.SHOP_PITY - ((save.shop && save.shop.pity) || 0));

// pity only counts MANUAL refreshes: the free refresh when the timer runs out never moves it
function makeStock(pity, rng, manual) {
    const ids = [];
    for (let tries = 0; ids.length < SHOP_SIZE && tries < 200; tries++) {
        const id = rollByOdds(rng);
        if (!ids.includes(id)) ids.push(id);
    }
    if (!manual) return { ids, pity };
    const next = pity + 1;
    const hasTop = ids.some((id) => ITEM_BY_ID[id].rarity === TOP);
    if (!hasTop && next >= CFG.SHOP_PITY) {
        // pity: this stock holds a SSSR+ item
        const tops = ITEMS.filter((i) => i.rarity === TOP);
        ids[Math.floor(rng() * ids.length)] =
            tops[Math.floor(rng() * tops.length)].id;
        return { ids, pity: 0 };
    }
    return { ids, pity: hasTop ? 0 : next };
}

/** Put a new stock on the shelf. Auto (the timer ran out) is free; manual costs gems. Returns the new save, or null. */
export function refreshShop(
    save,
    now = Date.now(),
    manual = false,
    rng = Math.random,
) {
    let gems = save.gems;
    if (manual) {
        const c = refreshCost(save);
        if (save.gems < c) return null;
        gems -= c;
    }
    const { ids, pity } = makeStock(
        (save.shop && save.shop.pity) || 0,
        rng,
        manual,
    );
    const n = manual ? ((save.shop && save.shop.n) || 0) + 1 : 0; // goes up with every manual refresh, resets with a new timed stock
    return {
        ...save,
        gems,
        shop: { at: now, ids, sold: ids.map(() => false), pity, n },
    };
}

/** Buy the item in a shop slot: pay gold or gems and add the item to the bag. Returns the new save, or null. */
export function buyShopItem(save, idx) {
    const sh = save.shop,
        item = sh && ITEM_BY_ID[sh.ids[idx]];
    if (!item || sh.sold[idx]) return null;
    const { cur, amount } = priceOf(item);
    if (save[cur] < amount) return null;
    const bought = addItem({ ...save, [cur]: save[cur] - amount }, item.id, {
        cur,
        amount,
    }); // remembers the price: selling gives half of it back
    return {
        ...bought,
        shop: { ...sh, sold: sh.sold.map((x, i) => (i === idx ? true : x)) },
    };
}

/** Repair a loaded shop (unknown ids, wrong sizes). null = the shop will roll a fresh stock when it is opened. */
export function normalizeShop(sh) {
    if (
        !sh ||
        !Array.isArray(sh.ids) ||
        !Number.isFinite(sh.at) ||
        sh.ids.length !== SHOP_SIZE ||
        !sh.ids.every((id) => ITEM_BY_ID[id])
    )
        return null;
    return {
        at: sh.at,
        ids: sh.ids,
        sold: sh.ids.map((_, i) => !!(sh.sold && sh.sold[i])),
        pity: Math.max(0, Math.floor(sh.pity) || 0),
        n: Math.max(0, Math.floor(sh.n) || 0),
    };
}
