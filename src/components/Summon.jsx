import { useEffect, useRef, useState } from "react";
import { heroById, RARITY, TIERS } from "../game/data.js";
import { heroSprite } from "../game/sprites.js";
import {
    BANNERS,
    BANNER_IDS,
    effectiveSlots,
    GUARANTEE_EVERY,
} from "../game/economy.js";
import { sfx } from "../game/audio.js";

const RANK = Object.fromEntries(TIERS.map((t, i) => [t, i]));
const isTop = (r) => RANK[r] >= RANK.SSR; // SSR and above get the glowing reveal
const fmt = (n) => Math.floor(n).toLocaleString();

export default function Summon({ save, onSummon, onClose, tabs }) {
    const [phase, setPhase] = useState("idle"); // idle -> charging -> reveal
    const [results, setResults] = useState([]);
    const timer = useRef(null);
    const busy = useRef(false); // blocks a second pull while one is still charging
    useEffect(() => () => clearTimeout(timer.current), []);

    const free = (save.freePulls || 0) > 0; // starter gift: free NORMAL pulls only, until they are used up
    const [banner, setBanner] = useState("normal");
    const bn = BANNERS[banner];
    const charging = phase === "charging";
    const odds = (t) => {
        const sum = Object.values(t).reduce((a, v) => a + v, 0);
        return Object.entries(t)
            .sort((a, b) => TIERS.indexOf(b[0]) - TIERS.indexOf(a[0]))
            .map(([k, v]) => (
                <span key={k} style={{ color: RARITY[k].color }}>
                    {k} {+((v / sum) * 100).toFixed(2)}%
                </span>
            ));
    };

    const best = results.reduce(
        (a, r) => (RANK[r.rarity] > RANK[a] ? r.rarity : a),
        "C",
    );

    const pull = (n, id = banner, isFree = false) => {
        if (phase === "charging" || busy.current) return;
        busy.current = true;
        const r = onSummon(n, isFree ? "normal" : id, isFree);
        if (!r) {
            busy.current = false;
            return;
        }
        setResults(r);
        setPhase("charging");
        sfx("summonCharge");
        const top = Math.max(...r.map((x) => RANK[x.rarity]));
        timer.current = setTimeout(() => {
            setPhase("reveal");
            busy.current = false;
            sfx("reveal", top);
        }, 1200);
    };

    return (
        <div className="screen summon sm">
            <div className="screen-head">
                <h2>SUMMON</h2>
                <span className="gem">G {fmt(save.gems)}</span>
                {!charging && (
                    <button className="btn purple" onClick={onClose}>
                        CLOSE
                    </button>
                )}
            </div>
            {!charging && tabs}
            {phase !== "reveal" && (
                <div className="summon-stage">
                    {!charging && !free && (
                        <div className="banner-tabs">
                            {BANNER_IDS.map((id) => (
                                <button
                                    key={id}
                                    className={`btab ${banner === id ? "on" : ""}`}
                                    style={{ "--b": BANNERS[id].color }}
                                    onClick={() => setBanner(id)}
                                >
                                    {BANNERS[id].name}
                                    <small>
                                        {BANNERS[id].min} OR BETTER · EVERY{" "}
                                        {GUARANTEE_EVERY}
                                    </small>
                                </button>
                            ))}
                        </div>
                    )}
                    <div
                        className={`orb ${charging ? "charging" : ""}`}
                        style={{
                            "--c": charging ? RARITY[best].color : bn.color,
                        }}
                    >
                        <span>✦</span>
                    </div>
                    {!charging && (
                        <>
                            {free ? (
                                <div className="pity gift">
                                    🎁 {save.freePulls} FREE SUMMON
                                    {save.freePulls > 1 ? "S" : ""} LEFT
                                </div>
                            ) : (
                                <div className="pity">
                                    {bn.min} OR BETTER GUARANTEED IN{" "}
                                    {GUARANTEE_EVERY -
                                        ((save.gpity && save.gpity[banner]) ||
                                            0)}{" "}
                                    PULLS
                                </div>
                            )}
                            <div className="sm-odds">
                                <div>
                                    <b>EACH PULL</b>
                                    <div className="chips">
                                        {odds(effectiveSlots(banner))}
                                    </div>
                                </div>
                                <div>
                                    <b>GUARANTEED PULL</b>
                                    <div className="chips">
                                        {odds(bn.guarantee)}
                                    </div>
                                </div>
                            </div>
                            {free ? (
                                <div className="pull-btns">
                                    <button
                                        className="btn blue"
                                        onClick={() => pull(1, "normal", true)}
                                    >
                                        FREE x1
                                        <br />
                                        <small>🎁 FREE</small>
                                    </button>
                                    {save.freePulls > 1 && (
                                        <button
                                            className="btn green"
                                            onClick={() =>
                                                pull(
                                                    save.freePulls,
                                                    "normal",
                                                    true,
                                                )
                                            }
                                        >
                                            FREE x{save.freePulls}
                                            <br />
                                            <small>🎁 FREE</small>
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="pull-btns">
                                    <button
                                        className="btn blue"
                                        disabled={save.gems < bn.cost[1]}
                                        onClick={() => pull(1)}
                                    >
                                        SUMMON x1
                                        <br />
                                        <small>G {bn.cost[1]}</small>
                                    </button>
                                    <button
                                        className="btn green"
                                        disabled={save.gems < bn.cost[10]}
                                        onClick={() => pull(10)}
                                    >
                                        SUMMON x10
                                        <br />
                                        <small>G {bn.cost[10]}</small>
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            )}
            {phase === "reveal" && (
                <div className="reveal">
                    {RANK[best] >= RANK.SSSR && (
                        <>
                            <div className="legend-flash" />
                            <div
                                className={`legend-banner ${best === "SSSR+" ? "mythic" : ""}`}
                            >
                                ★{" "}
                                {best === "SSSR+"
                                    ? "MYTHIC PULL · SSSR+"
                                    : "TRIPLE SR PULL"}{" "}
                                ★
                            </div>
                        </>
                    )}
                    <div
                        className={`reveal-grid ${results.length === 1 ? "one" : ""}`}
                    >
                        {results.map((r, i) => {
                            const h = heroById(r.id);
                            return (
                                <div
                                    key={i}
                                    className={`rcard ${RARITY[r.rarity].cls} ${r.kind === "new" || isTop(r.rarity) ? "shine" : ""}`}
                                    style={{
                                        "--r": RARITY[r.rarity].color,
                                        animationDelay: `${i * 110}ms`,
                                    }}
                                >
                                    <img
                                        className="px"
                                        src={heroSprite(h)}
                                        alt={h.alias}
                                    />
                                    <b>{h.alias.toUpperCase()}</b>
                                    <em>{r.rarity}</em>
                                    <span className={`tag ${r.kind}`}>
                                        {r.kind === "new"
                                            ? "NEW!"
                                            : r.kind === "card"
                                              ? `+1 CARD · NOW ${r.cards}/${r.need}`
                                              : `+${fmt(r.gold)} C`}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                    {results[0].free ? (
                        <div className="pity gift">
                            {save.freePulls > 0
                                ? `🎁 ${save.freePulls} FREE SUMMON${save.freePulls > 1 ? "S" : ""} LEFT`
                                : "YOUR FIRST TEAM IS READY!"}
                        </div>
                    ) : (
                        <div className="pity">
                            {BANNERS[results[0].banner].name} ·{" "}
                            {BANNERS[results[0].banner].min} OR BETTER
                            GUARANTEED IN{" "}
                            {GUARANTEE_EVERY -
                                ((save.gpity &&
                                    save.gpity[results[0].banner]) ||
                                    0)}{" "}
                            PULLS
                        </div>
                    )}
                    <div className="pull-btns">
                        {results[0].free ? (
                            save.freePulls > 0 ? (
                                <button
                                    className="btn green"
                                    onClick={() => setPhase("idle")}
                                >
                                    NEXT ▶
                                </button>
                            ) : (
                                <button className="btn green" onClick={onClose}>
                                    TO BATTLE ▶
                                </button>
                            )
                        ) : (
                            <>
                                <button
                                    className="btn purple"
                                    onClick={() => setPhase("idle")}
                                >
                                    OK
                                </button>
                                <button
                                    className="btn blue"
                                    disabled={
                                        save.gems <
                                        BANNERS[results[0].banner].cost[
                                            results.length
                                        ]
                                    }
                                    onClick={() =>
                                        pull(results.length, results[0].banner)
                                    }
                                >
                                    AGAIN x{results.length} G{" "}
                                    {
                                        BANNERS[results[0].banner].cost[
                                            results.length
                                        ]
                                    }
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
