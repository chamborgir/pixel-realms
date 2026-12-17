import { useState } from "react";
import { RARITY, heroById } from "../game/data.js";
import { itemIcon } from "../game/itemIcons.js";
import {
    SLOTS,
    STATS,
    STAT_ORDER,
    itemById,
    itemStats,
    itemLevelCost,
    sellValue,
    equippedBy,
    equippedUid,
    getInst,
    gearBonus,
    ITEM_MAX_LEVEL,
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
export const ItemLv = ({ n }) => (
    <span className={`ic-lv ${n >= ITEM_MAX_LEVEL ? "max" : ""}`}>
        LV {n}
        {n >= ITEM_MAX_LEVEL ? " MAX" : ""}
    </span>
);
// what selling a copy gives back, as text: "C 1,200 + G 300"
const sellText = (v) =>
    [v.gold > 0 && `C ${fmt(v.gold)}`, v.gems > 0 && `G ${fmt(v.gems)}`]
        .filter(Boolean)
        .join(" + ") || "C 0";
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
    const lvl = inst ? inst.lvl : 1;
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
            {inst ? <ItemLv n={lvl} /> : null}
            <StatLines stats={itemStats(item, lvl)} />
        </button>
    );
}

// details of one item: its stats, who wears it, level up (gold) and sell (half of what it cost)
export function ItemModal({ save, uid, itemId, onClose, gear }) {
    const [ask, setAsk] = useState(false); // selling needs a second tap
    const inst = uid ? getInst(save, uid) : null;
    const item = itemById(inst ? inst.id : itemId);
    if (!item) return null;
    const lvl = inst ? inst.lvl : 1;
    const by = inst ? equippedBy(save, inst.uid) : null;
    const cost = inst ? itemLevelCost(item, inst.lvl) : null;
    const owned = (save.inv || []).filter((x) => x.id === item.id).length;
    const val = inst ? sellValue(inst) : null;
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
                {inst && <ItemLv n={lvl} />}
                <div className="im-stats">
                    {STAT_ORDER.filter((k) => item.stats[k]).map((k) => (
                        <div key={k} className="srow">
                            <span>{STATS[k]}</span>
                            <b>
                                +{itemStats(item, lvl)[k]}%
                                {cost && (
                                    <small>
                                        → +{itemStats(item, lvl + 1)[k]}%
                                    </small>
                                )}
                            </b>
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
                        {owned > 1 && ` · YOU OWN ${owned} COPIES`}
                    </div>
                )}
                {inst && (
                    <div className={`cbar tall ${cost ? "" : "ready"}`}>
                        <div
                            style={{
                                width: `${(lvl / ITEM_MAX_LEVEL) * 100}%`,
                            }}
                        />
                        <span>
                            {cost
                                ? `LEVEL ${lvl}/${ITEM_MAX_LEVEL}`
                                : "MAX LEVEL"}
                        </span>
                    </div>
                )}
                {inst && gear && (
                    <div className="hbtns">
                        {cost && (
                            <button
                                className="btn gold"
                                disabled={save.gold < cost}
                                onClick={() => gear.star(inst.uid)}
                            >
                                LEVEL UP C {fmt(cost)}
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
                        {!by && !ask && (
                            <button
                                className="btn gray"
                                onClick={() => setAsk(true)}
                            >
                                SELL {sellText(val)}
                            </button>
                        )}
                        {!by && ask && (
                            <button
                                className="btn red"
                                onClick={() => {
                                    gear.sell(inst.uid);
                                    onClose();
                                }}
                            >
                                CONFIRM SELL {sellText(val)}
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
                                    <ItemLv n={inst.lvl} />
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
                b.inst.lvl - a.inst.lvl ||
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
                                <ItemLv n={inst.lvl} />
                                <StatLines stats={itemStats(item, inst.lvl)} />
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
