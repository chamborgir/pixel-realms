import { useState } from "react";
import { RARITY, TIERS } from "../game/data.js";
import { ITEMS, SLOTS, itemById, equippedBy } from "../game/items.js";
import { ItemCard, ItemModal } from "./Gear.jsx";

const ORDER = Object.fromEntries([...TIERS].reverse().map((t, i) => [t, i]));
const SlotChips = ({ slot, setSlot }) => (
    <div className="tierchips slotchips">
        <button
            className={`tchip ${!slot ? "on" : ""}`}
            onClick={() => setSlot(null)}
        >
            ALL
        </button>
        {SLOTS.map((s) => (
            <button
                key={s.id}
                className={`tchip ${slot === s.id ? "on" : ""}`}
                onClick={() => setSlot(slot === s.id ? null : s.id)}
            >
                {s.label}
            </button>
        ))}
    </div>
);
const SlotSel = ({ slot, setSlot }) => (
    <select
        className="m-sel slot-sel"
        value={slot || ""}
        onChange={(e) => setSlot(e.target.value || null)}
        aria-label="Filter by slot"
    >
        <option value="">ALL SLOTS</option>
        {SLOTS.map((s) => (
            <option key={s.id} value={s.id}>
                {s.label}
            </option>
        ))}
    </select>
);

// BAG: every item copy the player owns
export function Bag({ save, gear }) {
    const [slot, setSlot] = useState(null);
    const [sort, setSort] = useState("rarity");
    const [sel, setSel] = useState(null);
    const cmp = {
        rarity: (a, b) =>
            ORDER[a.item.rarity] - ORDER[b.item.rarity] ||
            b.inst.stars - a.inst.stars ||
            a.item.name.localeCompare(b.item.name),
        stars: (a, b) =>
            b.inst.stars - a.inst.stars ||
            ORDER[a.item.rarity] - ORDER[b.item.rarity],
        slot: (a, b) =>
            SLOTS.findIndex((s) => s.id === a.item.slot) -
                SLOTS.findIndex((s) => s.id === b.item.slot) ||
            ORDER[a.item.rarity] - ORDER[b.item.rarity],
    }[sort];
    const all = (save.inv || [])
        .map((inst) => ({ inst, item: itemById(inst.id) }))
        .filter((x) => x.item);
    const list = all.filter((x) => !slot || x.item.slot === slot).sort(cmp);
    return (
        <>
            <div className="filters bag-f">
                <SlotSel slot={slot} setSlot={setSlot} />
                <SlotChips slot={slot} setSlot={setSlot} />
                <select
                    className="m-sel bag-sort"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    aria-label="Sort"
                >
                    <option value="rarity">SORT: TIER</option>
                    <option value="stars">SORT: STARS</option>
                    <option value="slot">SORT: SLOT</option>
                </select>
                <span className="bag-n">
                    <b>{all.length}</b> ITEMS
                </span>
            </div>
            <div className="hlist">
                {!list.length && (
                    <div className="nores">
                        {all.length
                            ? "NO ITEMS MATCH"
                            : "YOUR BAG IS EMPTY · CLEAR WAVES AND BOSSES TO FIND GEAR"}
                    </div>
                )}
                <div className="hgrid igrid">
                    {list.map(({ inst, item }) => (
                        <ItemCard
                            key={inst.uid}
                            item={item}
                            inst={inst}
                            wornBy={equippedBy(save, inst.uid)}
                            onClick={() => setSel(inst.uid)}
                        />
                    ))}
                </div>
            </div>
            {sel && (
                <ItemModal
                    save={save}
                    uid={sel}
                    onClose={() => setSel(null)}
                    gear={gear}
                />
            )}
        </>
    );
}

// ITEM INDEX: all 210 items; the ones never found show as "?"
export function ItemIndex({ save }) {
    const [slot, setSlot] = useState(null);
    const [shut, setShut] = useState({});
    const [sel, setSel] = useState(null);
    const found = save.found || {};
    const list = ITEMS.filter((i) => !slot || i.slot === slot);
    const got = ITEMS.filter((i) => found[i.id]).length;
    const count = (id) => (save.inv || []).filter((x) => x.id === id).length;
    return (
        <>
            <div className="filters bag-f">
                <SlotSel slot={slot} setSlot={setSlot} />
                <SlotChips slot={slot} setSlot={setSlot} />
                <span className="bag-n">
                    DISCOVERED{" "}
                    <b>
                        {got}/{ITEMS.length}
                    </b>
                </span>
            </div>
            <div className="hlist">
                {[...TIERS].reverse().map((t) => {
                    const items = list.filter((i) => i.rarity === t);
                    if (!items.length) return null;
                    const k = shut[t];
                    return (
                        <section key={t}>
                            <button
                                className="hh"
                                style={{ "--c": RARITY[t].color }}
                                onClick={() =>
                                    setShut((o) => ({ ...o, [t]: !o[t] }))
                                }
                            >
                                <i>{k ? "▶" : "▼"}</i>
                                <b>{t}</b>
                                <span>
                                    {items.filter((i) => found[i.id]).length}/
                                    {items.length}
                                </span>
                            </button>
                            {!k && (
                                <div className="hgrid igrid">
                                    {items.map((it) =>
                                        found[it.id] ? (
                                            <ItemCard
                                                key={it.id}
                                                item={it}
                                                count={count(it.id)}
                                                onClick={() => setSel(it.id)}
                                            />
                                        ) : (
                                            <ItemCard
                                                key={it.id}
                                                item={it}
                                                locked
                                            />
                                        ),
                                    )}
                                </div>
                            )}
                        </section>
                    );
                })}
            </div>
            {sel && (
                <ItemModal
                    save={save}
                    itemId={sel}
                    onClose={() => setSel(null)}
                />
            )}
        </>
    );
}
