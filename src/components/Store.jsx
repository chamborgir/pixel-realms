import { useState } from "react";
import Summon from "./Summon.jsx";
import Shop from "./Shop.jsx";

// One menu button, two sections: SUMMON (heroes) and ITEM SHOP (equipment)
export default function Store({ save, onSummon, onRefresh, onBuy, onClose }) {
    const [sec, setSec] = useState("summon"); // summon | shop
    const tabs = (
        <div className="tabs store-tabs">
            <button
                className={`tab ${sec === "summon" ? "on" : ""}`}
                onClick={() => setSec("summon")}
            >
                ✦ HERO SUMMON
            </button>
            <button
                className={`tab ${sec === "shop" ? "on" : ""}`}
                onClick={() => setSec("shop")}
            >
                ⚔ ITEM SHOP
            </button>
        </div>
    );
    return sec === "summon" ? (
        <Summon save={save} onSummon={onSummon} onClose={onClose} tabs={tabs} />
    ) : (
        <Shop
            save={save}
            onRefresh={onRefresh}
            onBuy={onBuy}
            onClose={onClose}
            tabs={tabs}
        />
    );
}
