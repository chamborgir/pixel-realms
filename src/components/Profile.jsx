import { useState } from "react";
import { HEROES, FACTIONS, RARITY } from "../game/data.js";
import { heroSprite } from "../game/sprites.js";
import { heroPower, MAX_STARS } from "../game/economy.js";
import { xpNeeded } from "./Hud.jsx";

const fmt = (n) => Math.floor(n).toLocaleString();
const NAME_MAX = 16;

export default function Profile({ save, onRename, onClose }) {
    const [name, setName] = useState(save.name);
    const clean = name.trim().slice(0, NAME_MAX);
    const changed = clean.length > 0 && clean !== save.name;
    const need = xpNeeded(save.level);

    const ranked = HEROES.filter((h) => save.owned[h.id])
        .map((h) => ({
            h,
            prog: save.owned[h.id],
            power: heroPower(h.id, save.owned[h.id]),
        }))
        .sort((a, b) => b.power - a.power);
    const best = ranked.slice(0, 5);
    const maxPower = best[0]?.power || 1;
    const team = ranked.filter((r) => save.team.includes(r.h.id));
    const teamPower = team.reduce((s, r) => s + r.power, 0);
    const lead = best[0];

    const stats = [
        ["BEST WAVE", save.bestWave],
        ["ENEMIES DEFEATED", save.stats.kills],
        ["BOSSES DEFEATED", save.stats.bosses],
        ["HEROES", `${ranked.length}/${HEROES.length}`],
        ["SUMMONS", save.pulls || 0],
        ["TEAM POWER", teamPower],
    ];

    return (
        <div className="screen profile">
            <div className="screen-head">
                <h2>PROFILE</h2>
                <button className="btn purple" onClick={onClose}>
                    CLOSE
                </button>
            </div>

            <div className="pf-grid">
                <div className="pf-left">
                    <div className="pf-card">
                        <div
                            className="pf-avatar"
                            style={{
                                "--f": lead
                                    ? FACTIONS[lead.h.faction].color
                                    : "#f6c453",
                            }}
                        >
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
                        <div className="pf-info">
                            <div className="pf-name">
                                <input
                                    value={name}
                                    maxLength={NAME_MAX}
                                    onChange={(e) => setName(e.target.value)}
                                    onKeyDown={(e) =>
                                        e.key === "Enter" &&
                                        changed &&
                                        onRename(clean)
                                    }
                                    spellCheck={false}
                                />
                                <button
                                    className="btn green"
                                    disabled={!changed}
                                    onClick={() => onRename(clean)}
                                >
                                    SAVE
                                </button>
                            </div>
                            <div className="pf-level">
                                LEVEL <b>{save.level}</b>
                                <span>
                                    {fmt(need - save.xp)} XP to next level
                                </span>
                            </div>
                            <div className="bar xp tall">
                                <div
                                    style={{
                                        width: `${(save.xp / need) * 100}%`,
                                    }}
                                />
                                <span>
                                    {fmt(save.xp)} / {fmt(need)} XP
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="pf-stats">
                        {stats.map(([k, v]) => (
                            <div key={k} className="pf-stat">
                                <span>{k}</span>
                                <b>{typeof v === "number" ? fmt(v) : v}</b>
                            </div>
                        ))}
                    </div>

                    <div className="pf-panel pf-team">
                        <h3 className="pf-h">CURRENT TEAM</h3>
                        <div className="pf-teamrow">
                            {team.map(({ h }) => (
                                <div
                                    key={h.id}
                                    className="pf-mini"
                                    style={{
                                        "--r": RARITY[h.rarity].color,
                                        "--f": FACTIONS[h.faction].color,
                                    }}
                                >
                                    <img
                                        className="px"
                                        src={heroSprite(h)}
                                        alt=""
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="pf-right pf-panel">
                    <h3 className="pf-h">BEST HEROES</h3>
                    {best.map(({ h, prog, power }, i) => (
                        <div
                            key={h.id}
                            className="pf-row"
                            style={{
                                "--r": RARITY[h.rarity].color,
                                "--f": FACTIONS[h.faction].color,
                            }}
                        >
                            <div className="rk">#{i + 1}</div>
                            <div className="sp">
                                <img
                                    className="px"
                                    src={heroSprite(h)}
                                    alt=""
                                />
                            </div>
                            <div className="mid">
                                <div className="cname">
                                    {h.alias.toUpperCase()}
                                    <em>{h.rarity}</em>
                                    <span className="lv">LV {prog.lvl}</span>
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
                            <div className="pw">{fmt(power)}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
