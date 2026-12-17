import { useState } from "react";
import { HEROES, FACTIONS, RARITY } from "../game/data.js";
import { heroSprite } from "../game/sprites.js";
import { heroPower, MAX_STARS } from "../game/economy.js";
import { xpNeeded } from "./Hud.jsx";
import Rebirth from "./Rebirth.jsx";
import { rebirthStatus } from "../game/rebirth.js";
import { gearedOwned } from "../game/items.js";

const fmt = (n) => Math.floor(n).toLocaleString();
const NAME_MAX = 16;

export default function Profile({
    save,
    onRename,
    onRebirth,
    onClose,
    onLeaders,
}) {
    const [tab, setTab] = useState("profile"); // profile | rebirth
    const rb = rebirthStatus(save);
    const geared = gearedOwned(save); // power includes equipment
    const [name, setName] = useState(save.name);
    const clean = name.trim().slice(0, NAME_MAX);
    const changed = clean.length > 0 && clean !== save.name;
    const need = xpNeeded(save.level);

    const ranked = HEROES.filter((h) => save.owned[h.id])
        .map((h) => ({
            h,
            prog: save.owned[h.id],
            power: heroPower(h.id, geared[h.id]),
        }))
        .sort((a, b) => b.power - a.power);
    const best = ranked.slice(0, 5);
    const maxPower = best[0]?.power || 1;
    const team = save.team.map(
        (id) => ranked.find((r) => r.h.id === id) || null,
    );
    const teamPower = team.reduce((s, r) => s + (r ? r.power : 0), 0);
    const lead = best[0];

    const stats = [
        ["♛", "BEST WAVE", save.bestWave],
        ["⚔", "ENEMIES DEFEATED", save.stats.kills],
        ["☠", "BOSSES DEFEATED", save.stats.bosses],
        ["☺", "HEROES", `${ranked.length}/${HEROES.length}`],
        ["✦", "SUMMONS", save.pulls || 0],
        ["★", "TEAM POWER", teamPower],
    ];

    return (
        <div className="screen pr">
            <div className="screen-head">
                <h2>PROFILE</h2>
                {onLeaders && (
                    <button className="btn gold" onClick={onLeaders}>
                        ♛ LEADERBOARD
                    </button>
                )}
                <button className="btn purple" onClick={onClose}>
                    CLOSE
                </button>
            </div>

            <div className="tabs pr-tabs">
                <button
                    className={`tab ${tab === "profile" ? "on" : ""}`}
                    onClick={() => setTab("profile")}
                >
                    PROFILE
                </button>
                <button
                    className={`tab ${tab === "rebirth" ? "on" : ""}`}
                    onClick={() => setTab("rebirth")}
                >
                    ↻ REBIRTH{rb.ready && <i className="tab-dot" />}
                </button>
            </div>

            {tab === "rebirth" && (
                <Rebirth embedded save={save} onRebirth={onRebirth} />
            )}

            {tab === "profile" && (
                <div className="pr-cols">
                    <div className="pr-col">
                        <section
                            className="pr-hero"
                            style={{
                                "--f": lead
                                    ? FACTIONS[lead.h.faction].color
                                    : "#f6c453",
                            }}
                        >
                            <div className="pr-avatar">
                                {lead ? (
                                    <img
                                        className="px"
                                        src={heroSprite(lead.h)}
                                        alt=""
                                    />
                                ) : (
                                    "?"
                                )}
                            </div>
                            <div className="pr-who">
                                <label className="pr-label" htmlFor="pr-name">
                                    PLAYER NAME
                                </label>
                                <div className="pr-name">
                                    <input
                                        id="pr-name"
                                        value={name}
                                        maxLength={NAME_MAX}
                                        spellCheck={false}
                                        onChange={(e) =>
                                            setName(e.target.value)
                                        }
                                        onKeyDown={(e) =>
                                            e.key === "Enter" &&
                                            changed &&
                                            onRename(clean)
                                        }
                                    />
                                    <button
                                        className="btn green"
                                        disabled={!changed}
                                        onClick={() => onRename(clean)}
                                    >
                                        SAVE
                                    </button>
                                </div>
                                <div className="pr-lv">
                                    <span className="pr-badge">
                                        LV {save.level}
                                    </span>
                                    {save.rebirth > 0 && (
                                        <span className="pr-badge rb">
                                            ↻ REBIRTH {save.rebirth}
                                        </span>
                                    )}
                                    <small>
                                        {fmt(need - save.xp)} XP to next level
                                    </small>
                                </div>
                                <div className="bar xp tall">
                                    <div
                                        style={{
                                            width: `${Math.min(100, (save.xp / need) * 100)}%`,
                                        }}
                                    />
                                    <span>
                                        {fmt(save.xp)} / {fmt(need)} XP
                                    </span>
                                </div>
                            </div>
                        </section>

                        <section className="pr-stats">
                            {stats.map(([ic, k, v]) => (
                                <div key={k} className="pr-stat">
                                    <i>{ic}</i>
                                    <b>{typeof v === "number" ? fmt(v) : v}</b>
                                    <span>{k}</span>
                                </div>
                            ))}
                        </section>

                        <section className="pr-box">
                            <h3>CURRENT TEAM</h3>
                            <div className="pr-team">
                                {team.map((r, i) =>
                                    r ? (
                                        <div
                                            key={r.h.id}
                                            className="pr-slot"
                                            style={{
                                                "--r": RARITY[r.h.rarity].color,
                                                "--f": FACTIONS[r.h.faction]
                                                    .color,
                                            }}
                                        >
                                            <div className="pic">
                                                <img
                                                    className="px"
                                                    src={heroSprite(r.h)}
                                                    alt=""
                                                />
                                            </div>
                                            <b>{r.h.alias.toUpperCase()}</b>
                                            <small>
                                                LV {r.prog.lvl} · {r.h.rarity}
                                            </small>
                                        </div>
                                    ) : (
                                        <div key={i} className="pr-slot empty">
                                            <div className="pic">?</div>
                                            <small>EMPTY</small>
                                        </div>
                                    ),
                                )}
                            </div>
                        </section>
                    </div>

                    <section className="pr-box pr-col">
                        <h3>BEST HEROES</h3>
                        {!best.length && (
                            <div className="pr-none">
                                No heroes yet. Open SUMMON to get your first
                                team.
                            </div>
                        )}
                        {best.map(({ h, prog, power }, i) => (
                            <div
                                key={h.id}
                                className="pr-row"
                                style={{
                                    "--r": RARITY[h.rarity].color,
                                    "--f": FACTIONS[h.faction].color,
                                }}
                            >
                                <div className="rk">{i + 1}</div>
                                <div className="sp">
                                    <img
                                        className="px"
                                        src={heroSprite(h)}
                                        alt=""
                                    />
                                </div>
                                <div className="mid">
                                    <div className="cname">
                                        <b>{h.alias.toUpperCase()}</b>
                                        <em>{h.rarity}</em>
                                    </div>
                                    <div className="stars">
                                        {"★".repeat(prog.stars)}
                                        <span>
                                            {"★".repeat(MAX_STARS - prog.stars)}
                                        </span>
                                    </div>
                                    <div className="pbar">
                                        <i
                                            style={{
                                                width: `${(power / maxPower) * 100}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                                <div className="pw">
                                    <b>{fmt(power)}</b>
                                    <small>LV {prog.lvl}</small>
                                </div>
                            </div>
                        ))}
                    </section>
                </div>
            )}
        </div>
    );
}
