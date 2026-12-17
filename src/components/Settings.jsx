import { useState } from "react";
import {
    BANNERS,
    FREE_PULLS,
    GUARANTEE_EVERY,
    STAR_CARDS,
    MAX_STARS,
    MAX_LEVEL,
} from "../game/economy.js";
import { REBIRTH_MAX } from "../game/rebirth.js";
import { CFG } from "../game/config.js";

const pct = (v) => Math.round(v * 100);
const c = (id) => `${BANNERS[id].cost[1]} gems, ${BANNERS[id].cost[10]} for 10`;

// built from the .env values, so the help always matches the real numbers
const HELP = [
    [
        "BATTLE",
        "Your team fights on its own: heroes run in, strike and return. Clear every enemy to advance. A boss appears every 10th wave.",
    ],
    [
        "TARGET",
        "FOCUS: all heroes attack the same enemy, one at a time. RANDOM: each hero picks its own enemy for every attack. Enemies always attack a random hero.",
    ],
    [
        "ULTIMATE",
        "Every attack charges the bar on a hero card. At full charge it fires by itself in AUTO modes SKILL and FULL, or tap the card when AUTO is off.",
    ],
    [
        "AUTO",
        "Tap the AUTO button to cycle. SKILL: special skills fire by themselves. FULL: skills fire by themselves and the next wave starts by itself. OFF: you cast skills and press NEXT WAVE.",
    ],
    [
        "EARNING",
        `Kills give gold and XP. Every enemy drops ${CFG.GEMS_PER_KILL * CFG.GEM_MULT} gem(s) and bosses drop ${CFG.GEMS_PER_BOSS * CFG.GEM_MULT}. Clearing a wave can also reveal a bonus chest with gems.`,
    ],
    [
        "DEFEAT",
        `If every hero falls you can pay a share of your gems (${pct(CFG.REVIVE_PCT)}%, at least ${CFG.REVIVE_MIN}) to revive and retry the wave at full HP, or start over from wave 1. A hero that falls cannot be swapped out until the next wave starts; fallen heroes come back with 30% HP.`,
    ],
    [
        "HEROES",
        `Spend gold on LEVEL UP (up to level ${MAX_LEVEL}). Open a hero to see full details and to ADD it to your team. Your team holds up to 4 heroes and you can change it any time.`,
    ],
    [
        "SUMMON",
        `New players get ${FREE_PULLS} free NORMAL summons. After that there are three banners: NORMAL (${c("normal")}), ULTRA (${c("ultra")}) and SUPER (${c("super")}). Every ${GUARANTEE_EVERY}th pull of a banner is its guaranteed pull. Open the SUMMON screen to see the exact odds.`,
    ],
    [
        "DUPLICATES",
        `A duplicate hero becomes a card. A STAR UP costs cards AND gold: ${STAR_CARDS.join(", ")} cards for each next star (the gold grows with the hero's tier). Up to ${MAX_STARS} stars. At ${MAX_STARS} stars, duplicates give gold.`,
    ],
    [
        "REBIRTH",
        `When your team's power reaches the target, REBIRTH sends you back to wave 1 with level 1 heroes and no gold, and in return gives a permanent bonus to gold, gems and XP.${REBIRTH_MAX > 0 ? ` You can rebirth up to ${REBIRTH_MAX} times.` : ""} Heroes, stars, cards, gems and your team are kept. Each rebirth needs more power than the last.`,
    ],
];

export default function Settings({
    onReset,
    onClose,
    onCloud,
    cloudLabel,
    settings,
    onSetting,
    fs,
}) {
    const [view, setView] = useState("main"); // main | help | confirm
    return (
        <div className="modal" onClick={onClose}>
            <div
                className="modal-box settings"
                onClick={(e) => e.stopPropagation()}
            >
                <button className="x" onClick={onClose}>
                    ✕
                </button>
                {view === "main" && (
                    <>
                        <h2>SETTINGS</h2>
                        <div className="vol-list">
                            <label className="vol">
                                <span>MUSIC</span>
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={Math.round(
                                        (settings.musicVol ?? 0.5) * 100,
                                    )}
                                    onChange={(e) =>
                                        onSetting(
                                            "musicVol",
                                            Number(e.target.value) / 100,
                                        )
                                    }
                                />
                                <b>
                                    {Math.round(
                                        (settings.musicVol ?? 0.5) * 100,
                                    )}
                                </b>
                            </label>
                            <label className="vol">
                                <span>SOUND</span>
                                <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    value={Math.round(
                                        (settings.sfxVol ?? 0.7) * 100,
                                    )}
                                    onChange={(e) =>
                                        onSetting(
                                            "sfxVol",
                                            Number(e.target.value) / 100,
                                        )
                                    }
                                />
                                <b>
                                    {Math.round((settings.sfxVol ?? 0.7) * 100)}
                                </b>
                            </label>
                            <button
                                className={`btn ${settings.muted ? "gray" : "purple"}`}
                                onClick={() =>
                                    onSetting("muted", !settings.muted)
                                }
                            >
                                {settings.muted
                                    ? "♪ SOUND IS OFF"
                                    : "♪ SOUND IS ON"}
                            </button>
                        </div>
                        <div className="set-btns">
                            {fs && fs.supported && (
                                <button
                                    className={`btn ${fs.on ? "gray" : "gold"}`}
                                    onClick={fs.toggle}
                                >
                                    {fs.on
                                        ? "⤡ EXIT FULL SCREEN"
                                        : "⤢ FULL SCREEN"}
                                </button>
                            )}
                            <button
                                className="btn blue"
                                onClick={() => setView("help")}
                            >
                                ? HELP
                            </button>
                            <button className="btn purple" onClick={onCloud}>
                                {cloudLabel}
                            </button>
                            <button
                                className="btn red"
                                onClick={() => setView("confirm")}
                            >
                                RESET PROGRESS
                            </button>
                        </div>
                        <button className="btn purple" onClick={onClose}>
                            CLOSE
                        </button>
                    </>
                )}
                {view === "help" && (
                    <>
                        <h2>HOW TO PLAY</h2>
                        <div className="help-list">
                            {HELP.map(([t, body]) => (
                                <div key={t}>
                                    <h3>{t}</h3>
                                    <p>{body}</p>
                                </div>
                            ))}
                        </div>
                        <button
                            className="btn purple"
                            onClick={() => setView("main")}
                        >
                            BACK
                        </button>
                    </>
                )}
                {view === "confirm" && (
                    <>
                        <h2>RESET PROGRESS?</h2>
                        <p className="warn">
                            All heroes, gems, gold and levels on this device
                            will be erased. This cannot be undone.
                        </p>
                        <div className="set-btns row">
                            <button
                                className="btn gray"
                                onClick={() => setView("main")}
                            >
                                CANCEL
                            </button>
                            <button className="btn red" onClick={onReset}>
                                YES, ERASE
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
