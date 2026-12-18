import { useEffect, useState } from "react";
import { RARITY } from "../game/data.js";
import { itemById } from "../game/items.js";
import {
    priceOf,
    msLeft,
    needsRefresh,
    refreshCost,
    refreshesToPity,
    SHOP_MS,
} from "../game/shop.js";
import { ItemCard, ItemModal } from "./Gear.jsx";

const fmt = (n) => Math.floor(n).toLocaleString();
const clock = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

// ITEM SHOP: 6 items, a new stock every few minutes (by timestamp), buy with gold or gems
export default function Shop({ save, onRefresh, onBuy, onClose, tabs }) {
    const [now, setNow] = useState(() => Date.now());
    const [view, setView] = useState(null); // item id whose details are open
    useEffect(() => {
        const t = setInterval(() => setNow(Date.now()), 250);
        return () => clearInterval(t);
    }, []);
    // the timer ran out (or the shop was never opened): put a fresh stock on the shelf
    useEffect(() => {
        if (needsRefresh(save, now)) onRefresh(false);
    }, [now, save.shop && save.shop.at]);
    const sh = save.shop;
    const left = msLeft(save, now);
    const cost = refreshCost(save);
    const canRefresh = save.gems >= cost;
    return (
        <div className="screen shop">
            <div className="screen-head">
                <h2>STORE</h2>
                <span className="coin">C {fmt(save.gold)}</span>
                <span className="gem">G {fmt(save.gems)}</span>
                <button className="btn purple" onClick={onClose}>
                    CLOSE
                </button>
            </div>
            {tabs}

            <section className="shop-bar">
                <div className="shop-time">
                    <span>NEW STOCK IN</span>
                    <b>{sh ? clock(left) : "--:--"}</b>
                    <div className="shop-prog">
                        <i
                            style={{
                                width: `${sh ? Math.max(0, Math.min(100, (left / SHOP_MS) * 100)) : 0}%`,
                            }}
                        />
                    </div>
                </div>
                <button
                    className="btn blue shop-refresh"
                    disabled={!canRefresh}
                    onClick={() => onRefresh(true)}
                    title="Each refresh in the same stock costs more"
                >
                    ↻ REFRESH G {fmt(cost)}
                </button>
            </section>
            <div className="shop-pity">
                GUARANTEED <b style={{ color: RARITY["SSSR+"].color }}>SSSR+</b>{" "}
                ITEM WITHIN {refreshesToPity(save)} REFRESHES
            </div>

            <div className="shop-grid">
                {sh &&
                    sh.ids.map((id, i) => {
                        const it = itemById(id),
                            p = priceOf(it),
                            sold = sh.sold[i],
                            can = save[p.cur] >= p.amount;
                        return (
                            <div
                                key={`${sh.at}-${i}`}
                                className={`shop-it ${sold ? "sold" : ""}`}
                            >
                                <ItemCard
                                    item={it}
                                    onClick={() => setView(id)}
                                />
                                {sold ? (
                                    <div className="shop-soldtag">SOLD</div>
                                ) : (
                                    <button
                                        className={`btn ${p.cur === "gems" ? "blue" : "gold"}`}
                                        disabled={!can}
                                        onClick={() => onBuy(i)}
                                    >
                                        {p.cur === "gems" ? "G" : "C"}{" "}
                                        {fmt(p.amount)}
                                    </button>
                                )}
                            </div>
                        );
                    })}
            </div>
            {view && (
                <ItemModal
                    save={save}
                    itemId={view}
                    onClose={() => setView(null)}
                />
            )}
        </div>
    );
}
