import { useState } from "react";
import {
    rebirthStatus,
    powerNeeded,
    rebirthMult,
    REBIRTH_MAX,
} from "../game/rebirth.js";

const fmt = (n) => Math.floor(n).toLocaleString();
const x = (v) => `x${(Math.round(v * 100) / 100).toString()}`;

// Rebirth screen: the power target, the bonuses you have and will get, and what is reset or kept.
export default function Rebirth({
    save,
    onRebirth,
    onClose,
    embedded = false,
}) {
    const [ask, setAsk] = useState(false);
    const st = rebirthStatus(save);
    const pct = Math.min(100, (st.power / st.need) * 100);
    // the next few targets
    const road = [0, 1, 2, 3]
        .map((i) => st.done + i)
        .filter((n) => REBIRTH_MAX === 0 || n < REBIRTH_MAX);
    const go = () => {
        setAsk(false);
        onRebirth();
    };
    return (
        <div className={embedded ? "rb rb-embed" : "screen rb"}>
            {!embedded && (
                <div className="screen-head">
                    <h2 style={{ flex: 1 }}>↻ REBIRTH</h2>
                    <button className="btn purple" onClick={onClose}>
                        CLOSE
                    </button>
                </div>
            )}

            <section className="rb-hero">
                <div className="rb-count">
                    <span>REBIRTH</span>
                    <b>{st.done}</b>
                </div>
                <div className="rb-bonus">
                    <div className="rb-chip gold">
                        <i>●</i>
                        <b>{x(st.now.gold)}</b>
                        <span>GOLD</span>
                    </div>
                    <div className="rb-chip gem">
                        <i>◆</i>
                        <b>{x(st.now.gems)}</b>
                        <span>GEMS</span>
                    </div>
                    <div className="rb-chip xp">
                        <i>★</i>
                        <b>{x(st.now.xp)}</b>
                        <span>XP</span>
                    </div>
                </div>
            </section>

            {st.maxed ? (
                <section className="rb-box">
                    <h3>MAX REBIRTH</h3>
                    <p>
                        You reached the last rebirth. Your bonuses are
                        permanent.
                    </p>
                </section>
            ) : (
                <section className="rb-box">
                    <h3>NEXT: REBIRTH {st.done + 1}</h3>
                    <div className={`rb-prog ${st.ready ? "ready" : ""}`}>
                        <div style={{ width: `${pct}%` }} />
                        <span>
                            TEAM POWER {fmt(st.power)} / {fmt(st.need)}
                        </span>
                    </div>
                    <p className="rb-hint">
                        {st.ready
                            ? "Your team is strong enough. You can rebirth now!"
                            : `Raise your team power by ${fmt(st.need - st.power)} more: LEVEL UP, STAR UP or build a stronger team.`}
                    </p>
                    <div className="rb-after">
                        <span>AFTER THIS REBIRTH</span>
                        <b>● {x(st.next.gold)}</b>
                        <b>◆ {x(st.next.gems)}</b>
                        <b>★ {x(st.next.xp)}</b>
                    </div>
                    <button
                        className="btn green rb-go"
                        disabled={!st.ready}
                        onClick={() => setAsk(true)}
                    >
                        {st.ready
                            ? `↻ REBIRTH ${st.done + 1}`
                            : "NOT STRONG ENOUGH YET"}
                    </button>
                </section>
            )}

            <div className="rb-cols">
                <section className="rb-box">
                    <h3>RESETS</h3>
                    <ul>
                        <li>Wave goes back to 1</li>
                        <li>Gold goes back to 0</li>
                        <li>Every hero goes back to level 1</li>
                    </ul>
                </section>
                <section className="rb-box keep">
                    <h3>KEPT</h3>
                    <ul>
                        <li>All heroes, stars and cards</li>
                        <li>Gems and summon progress</li>
                        <li>Your team, account level, best wave and records</li>
                    </ul>
                </section>
            </div>

            {road.length > 0 && (
                <section className="rb-box">
                    <h3>ROADMAP</h3>
                    <div className="rb-road">
                        {road.map((n) => {
                            const m = rebirthMult(n + 1);
                            return (
                                <div
                                    key={n}
                                    className={`rb-step ${n === st.done ? "now" : ""}`}
                                >
                                    <b>REBIRTH {n + 1}</b>
                                    <span>POWER {fmt(powerNeeded(n))}</span>
                                    <small>
                                        ● {x(m.gold)} · ◆ {x(m.gems)} · ★{" "}
                                        {x(m.xp)}
                                    </small>
                                </div>
                            );
                        })}
                    </div>
                </section>
            )}

            {ask && (
                <div className="modal" onClick={() => setAsk(false)}>
                    <div
                        className="modal-box rb-ask"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className="x"
                            onClick={() => setAsk(false)}
                            aria-label="Close"
                        >
                            ✕
                        </button>
                        <h2>REBIRTH {st.done + 1}?</h2>
                        <p>
                            Your wave, gold and hero levels reset. Heroes,
                            stars, cards, gems and your team stay.
                        </p>
                        <p className="rb-gain">
                            You get <b>● {x(st.next.gold)}</b>{" "}
                            <b>◆ {x(st.next.gems)}</b> <b>★ {x(st.next.xp)}</b>{" "}
                            forever.
                        </p>
                        <div className="rb-btns">
                            <button
                                className="btn gray"
                                onClick={() => setAsk(false)}
                            >
                                CANCEL
                            </button>
                            <button className="btn green" onClick={go}>
                                ↻ REBIRTH
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
