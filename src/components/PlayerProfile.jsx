import { useEffect, useState } from "react";
import { FACTIONS, RARITY, heroById } from "../game/data.js";
import { heroSprite } from "../game/sprites.js";
import { heroPower, MAX_STARS } from "../game/economy.js";
import { fetchProfile } from "../lib/leaderboard.js";

const fmt = (n) => Math.floor(n).toLocaleString();

// Read-only profile of another player, opened from a leaderboard row.
export default function PlayerProfile({ row, onClose }) {
    const [state, setState] = useState({
        profile: null,
        error: "",
        loading: true,
    });
    useEffect(() => {
        let live = true;
        fetchProfile(row.pid).then((r) => {
            if (live)
                setState({
                    profile: r.profile,
                    error: r.error,
                    loading: false,
                });
        });
        return () => {
            live = false;
        };
    }, [row.pid]);

    const { profile, error, loading } = state;
    // heroes of the team that this game version knows, with their power
    const team = (profile ? profile.team : [])
        .map((t) => {
            const h = heroById(t.id);
            return h
                ? {
                      ...t,
                      h,
                      power: heroPower(t.id, {
                          lvl: t.lvl,
                          stars: t.stars,
                          cards: 0,
                      }),
                  }
                : null;
        })
        .filter(Boolean);
    const total = team.reduce((s, t) => s + t.power, 0);
    const lead = [...team].sort((a, b) => b.power - a.power)[0]; // the avatar is the strongest hero on the team
    const rc = lead ? RARITY[lead.h.rarity].color : "#f6c453";

    return (
        <div className="modal pp-modal" onClick={onClose}>
            <div
                className="modal-box pp-box"
                onClick={(e) => e.stopPropagation()}
            >
                <button className="x" onClick={onClose} aria-label="Close">
                    ✕
                </button>
                <h2>PLAYER PROFILE</h2>

                <div className="pp-top">
                    <div
                        className={`pp-avatar ${lead && RARITY[lead.h.rarity].glow ? "glowing" : ""}`}
                        style={{
                            "--r": rc,
                            "--f": lead
                                ? FACTIONS[lead.h.faction].color
                                : "#4a4380",
                        }}
                    >
                        {lead ? (
                            <img
                                className="px"
                                src={heroSprite(lead.h)}
                                alt=""
                            />
                        ) : (
                            <span>?</span>
                        )}
                    </div>
                    <div className="pp-who">
                        <b className="pp-name">
                            {(profile
                                ? profile.player
                                : row.player
                            ).toUpperCase()}
                            {row.me && <em>YOU</em>}
                        </b>
                        <span className="pp-badge">
                            ↻ {fmt(profile ? profile.rebirths : row.rebirths)}
                        </span>
                        <small>RANK #{row.pos}</small>
                    </div>
                </div>

                {loading && <div className="pp-msg">LOADING...</div>}
                {!loading && error && (
                    <div className="pp-msg err">
                        Could not load this profile.<small>{error}</small>
                    </div>
                )}

                {profile && (
                    <>
                        <div className="pp-stats">
                            <div className="pp-stat">
                                <b>{fmt(total)}</b>
                                <span>TOTAL POWER</span>
                            </div>
                            <div className="pp-stat">
                                <b>{fmt(profile.wave)}</b>
                                <span>HIGHEST WAVE</span>
                            </div>
                            <div className="pp-stat">
                                <b>{fmt(profile.kills)}</b>
                                <span>DEFEATED</span>
                            </div>
                            <div className="pp-stat">
                                <b>{fmt(profile.bosses)}</b>
                                <span>BOSSES</span>
                            </div>
                        </div>

                        <div className="pp-h">ACTIVE TEAM</div>
                        {team.length === 0 && (
                            <div className="pp-msg">No team to show.</div>
                        )}
                        <div className="pp-team">
                            {team.map((t) => (
                                <div
                                    key={t.id}
                                    className={`pp-hero ${RARITY[t.h.rarity].glow ? "glowing" : ""}`}
                                    style={{
                                        "--r": RARITY[t.h.rarity].color,
                                        "--f": FACTIONS[t.h.faction].color,
                                    }}
                                >
                                    <div className="pp-plate">
                                        <img
                                            className="px"
                                            src={heroSprite(t.h)}
                                            alt=""
                                        />
                                        <em>{t.h.rarity}</em>
                                    </div>
                                    <b>{t.h.alias.toUpperCase()}</b>
                                    <div className="pp-st">
                                        {"★".repeat(
                                            Math.min(t.stars, MAX_STARS),
                                        )}
                                        <span>
                                            {"★".repeat(
                                                Math.max(
                                                    0,
                                                    MAX_STARS - t.stars,
                                                ),
                                            )}
                                        </span>
                                    </div>
                                    <small>
                                        LV {fmt(t.lvl)} · PWR {fmt(t.power)}
                                    </small>
                                    {t.equip.length > 0 && (
                                        <div className="pp-equip">
                                            {t.equip.map(([slot, item]) => (
                                                <span key={slot} title={slot}>
                                                    <i>{slot.toUpperCase()}</i>
                                                    {item}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </>
                )}
                <button className="btn purple" onClick={onClose}>
                    CLOSE
                </button>
            </div>
        </div>
    );
}
