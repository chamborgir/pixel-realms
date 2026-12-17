import { RARITY, heroById } from "../game/data.js";
import { itemIcon } from "../game/itemIcons.js";
import {
    SLOTS,
    STATS,
    STAT_ORDER,
    itemById,
    itemStats,
    itemStarCost,
    spareCopies,
    equippedBy,
    equippedUid,
    getInst,
    gearBonus,
    sellPrice,
    ITEM_MAX_STARS,
} from "../game/items.js";

const color = (it) =>
    RARITY[it.rarity].rainbow ? "rainbow" : RARITY[it.rarity].color;
export const rc = (it) => RARITY[it.rarity].color;
const fmt = (n) => Math.floor(n).toLocaleString();

export function Icon({ item, size = 44 }) {
    return (
        <img
            className="px ic-img"
            style={{ width: size, height: size }}
            src={itemIcon(item.slot, color(item))}
            alt=""
            draggable={false}
        />
    );
}
export const ItemStars = ({ n }) => (
    <span className="stars ic-stars">
        {"★".repeat(n)}
        <span>{"★".repeat(ITEM_MAX_STARS - n)}</span>
    </span>
);
export function StatLines({ stats }) {
    return (
        <div className="ic-stats">
            {STAT_ORDER.filter((k) => stats[k]).map((k) => (
                <span key={k} className={`st-${k}`}>
                    {STATS[k]} +{stats[k]}%
                </span>
            ))}
        </div>
    );
}

// one item copy (or an index entry) as a card. `wornBy` = hero id wearing it, `count` = copies owned (index)
export function ItemCard({ item, inst, wornBy, count, onClick, locked }) {
    if (locked)
        return (
            <div className="itc locked" style={{ "--r": "#4a4380" }}>
                <div className="itc-pic">
                    <span className="qm">?</span>
                    <em className="pill">{item.rarity}</em>
                </div>
                <div className="itc-n">???</div>
            </div>
        );
    const stars = inst ? inst.stars : 1;
    return (
        <button
            className={`itc ${wornBy ? "worn" : ""} ${RARITY[item.rarity].glow ? "glowing" : ""}`}
            style={{ "--r": rc(item) }}
            onClick={onClick}
        >
            <div className="itc-pic">
                <Icon item={item} />
                <em className="pill">{item.rarity}</em>
                {wornBy && (
                    <span className="badge">
                        {heroById(wornBy).alias.toUpperCase()}
                    </span>
                )}
                {count > 1 && <span className="cnt">x{count}</span>}
            </div>
            <div className="itc-n">{item.name}</div>
            {inst ? <ItemStars n={stars} /> : null}
            <StatLines stats={itemStats(item, stars)} />
        </button>
    );
}

// details of one item: its stats, who wears it, star up (spare copies + gold) and sell
export function ItemModal({ save, uid, itemId, onClose, gear }) {
    const inst = uid ? getInst(save, uid) : null;
    const item = itemById(inst ? inst.id : itemId);
    if (!item) return null;
    const stars = inst ? inst.stars : 1;
    const by = inst ? equippedBy(save, inst.uid) : null;
    const sc = inst && itemStarCost(item.rarity, inst.stars);
    const spare = inst ? spareCopies(save, inst) : 0;
    const ok = !!sc && spare >= sc.copies && save.gold >= sc.gold;
    const owned = (save.inv || []).filter((x) => x.id === item.id).length;
    return (
        <div className="modal item-modal" onClick={onClose}>
            <div
                className="modal-box"
                style={{ "--r": rc(item) }}
                onClick={(e) => e.stopPropagation()}
            >
                <button className="x" onClick={onClose} aria-label="Close">
                    ✕
                </button>
                <div className="im-pic">
                    <Icon item={item} size={96} />
                </div>
                <div className="hm-name">
                    {item.name.toUpperCase()} <em>{item.rarity}</em>
                </div>
                <div className="muted">
                    {SLOTS.find((s) => s.id === item.slot).type.toUpperCase()}
                    {inst ? "" : ` · OWNED ${owned}`}
                </div>
                <ItemStars n={stars} />
                <div className="im-stats">
                    {STAT_ORDER.filter((k) => item.stats[k]).map((k) => (
                        <div key={k} className="srow">
                            <span>{STATS[k]}</span>
                            <b>+{itemStats(item, stars)[k]}%</b>
                        </div>
                    ))}
                </div>
                {inst && (
                    <div className="im-by">
                        {by ? (
                            <>
                                WORN BY{" "}
                                <b style={{ color: rc(item) }}>
                                    {heroById(by).alias.toUpperCase()}
                                </b>
                            </>
                        ) : (
                            "NOT WORN"
                        )}
                    </div>
                )}
                {inst && sc && (
                    <div
                        className={`cbar tall ${spare >= sc.copies ? "ready" : ""}`}
                    >
                        <div
                            style={{
                                width: `${Math.min(100, (spare / sc.copies) * 100)}%`,
                            }}
                        />
                        <span>
                            SPARE COPIES {spare}/{sc.copies}
                        </span>
                    </div>
                )}
                {inst && !sc && (
                    <div className="cbar tall ready">
                        <div style={{ width: "100%" }} />
                        <span>MAX STARS</span>
                    </div>
                )}
                {inst && gear && (
                    <div className="hbtns">
                        {sc && (
                            <button
                                className="btn gold"
                                disabled={!ok}
                                onClick={() => gear.star(inst.uid)}
                                title={
                                    spare >= sc.copies
                                        ? ""
                                        : `Needs ${sc.copies} spare copies of this item`
                                }
                            >
                                ★ STAR UP ● {fmt(sc.gold)}
                            </button>
                        )}
                        {by && (
                            <button
                                className="btn red"
                                onClick={() => gear.unequip(by, item.slot)}
                            >
                                UNEQUIP
                            </button>
                        )}
                        {!by && (
                            <button
                                className="btn gray"
                                onClick={() => {
                                    gear.sell(inst.uid);
                                    onClose();
                                }}
                            >
                                SELL ● {fmt(sellPrice(item))}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

// the 6 slots of one hero + the bonus they give
export function GearPanel({ save, heroId, onSlot }) {
    const g = gearBonus(save, heroId);
    const parts = STAT_ORDER.filter((k) => g[k]).map(
        (k) => `${STATS[k]} +${Math.round(g[k] * 1000) / 10}%`,
    );
    return (
        <div className="gear">
            <div className="gslots">
                {SLOTS.map((sl) => {
                    const uid = equippedUid(save, heroId, sl.id),
                        inst = uid && getInst(save, uid),
                        item = inst && itemById(inst.id);
                    return (
                        <button
                            key={sl.id}
                            className={`gslot ${item ? "on" : ""}`}
                            style={item ? { "--r": rc(item) } : undefined}
                            onClick={() => onSlot(sl.id)}
                        >
                            <small>{sl.label}</small>
                            {item ? (
                                <>
                                    <Icon item={item} size={40} />
                                    <b>{item.name}</b>
                                    <ItemStars n={inst.stars} />
                                </>
                            ) : (
                                <>
                                    <span className="gplus">+</span>
                                    <b>EMPTY</b>
                                </>
                            )}
                        </button>
                    );
                })}
            </div>
            <div className="gsum">
                {parts.length ? parts.join(" · ") : "NO GEAR BONUS YET"}
            </div>
        </div>
    );
}

// every owned copy that fits one slot; picking one puts it on the hero (taking it off whoever wears it now)
export function ItemPicker({ save, heroId, slot, onPick, onUnequip, onClose }) {
    const sl = SLOTS.find((s) => s.id === slot);
    const cur = equippedUid(save, heroId, slot);
    const list = (save.inv || [])
        .map((inst) => ({ inst, item: itemById(inst.id) }))
        .filter((x) => x.item && x.item.slot === slot)
        .sort(
            (a, b) =>
                RARITY[b.item.rarity].mult - RARITY[a.item.rarity].mult ||
                b.inst.stars - a.inst.stars ||
                a.item.name.localeCompare(b.item.name),
        );
    return (
        <div className="modal swap-modal" onClick={onClose}>
            <div
                className="modal-box swap-box picker"
                onClick={(e) => e.stopPropagation()}
            >
                <button className="x" onClick={onClose} aria-label="Close">
                    ✕
                </button>
                <h2>{sl.label}</h2>
                <p className="swap-sub">
                    Pick a {sl.type.toLowerCase()} for{" "}
                    <b>{heroById(heroId).alias.toUpperCase()}</b>
                </p>
                {!list.length && (
                    <div className="pr-none">
                        You have no {sl.type.toLowerCase()}s yet. Clear waves
                        and defeat bosses to find gear.
                    </div>
                )}
                <div className="pick-grid">
                    {list.map(({ inst, item }) => {
                        const by = equippedBy(save, inst.uid);
                        return (
                            <button
                                key={inst.uid}
                                className={`itc ${inst.uid === cur ? "cur" : ""} ${by && by !== heroId ? "worn" : ""}`}
                                style={{ "--r": rc(item) }}
                                onClick={() => {
                                    onPick(inst.uid);
                                    onClose();
                                }}
                            >
                                <div className="itc-pic">
                                    <Icon item={item} />
                                    <em className="pill">{item.rarity}</em>
                                </div>
                                <div className="itc-n">{item.name}</div>
                                <ItemStars n={inst.stars} />
                                <StatLines
                                    stats={itemStats(item, inst.stars)}
                                />
                                <em className="pk-tag">
                                    {inst.uid === cur
                                        ? "WORN"
                                        : by
                                          ? `ON ${heroById(by).alias.toUpperCase()} · MOVE`
                                          : "EQUIP"}
                                </em>
                            </button>
                        );
                    })}
                </div>
                <div className="set-btns row">
                    {cur && (
                        <button
                            className="btn red"
                            onClick={() => {
                                onUnequip();
                                onClose();
                            }}
                        >
                            UNEQUIP
                        </button>
                    )}
                    <button className="btn purple" onClick={onClose}>
                        CANCEL
                    </button>
                </div>
            </div>
        </div>
    );
}
