import { heroSprite } from "../game/sprites.js";
import { RARITY } from "../game/data.js";
import { isBossWave, skillList, readySlot } from "../game/engine.js";
import { THEMES, biomeOf } from "../game/bg.js";
import { CFG } from "../game/config.js";

export const xpNeeded = (lvl) =>
    Math.round(CFG.XP_CURVE_BASE * Math.pow(CFG.XP_CURVE_GROWTH, lvl - 1));
const fmt = (n) => Math.floor(n).toLocaleString();

export function TopBar({ save, wave, onProfile }) {
    const need = xpNeeded(save.level);
    return (
        <div className="topbar">
            <button className="panel lvl" onClick={onProfile}>
                <span className="tag">LV</span>
                <b>{save.level}</b>
                <div className="bar xp">
                    <div style={{ width: `${(save.xp / need) * 100}%` }} />
                    <span>
                        {fmt(save.xp)} / {fmt(need)} XP
                    </span>
                </div>
            </button>
            <div className="panel wave">
                <div className="wave-title">WAVE {wave}</div>
                <div className="wave-biome">{THEMES[biomeOf(wave)].name}</div>
                <div className="wave-sub">
                    <span>BEST {save.bestWave}</span>
                    {isBossWave(wave) ? (
                        <span className="boss-tag">BOSS WAVE!</span>
                    ) : (
                        <span className="muted">
                            BOSS IN {10 - (wave % 10)}
                        </span>
                    )}
                </div>
            </div>
            <div className="panel money">
                <span className="gem">◆</span>
                <b>{fmt(save.gems)}</b>
                <span className="coin">●</span>
                <b>{fmt(save.gold)}</b>
            </div>
        </div>
    );
}

export function Controls({
    paused,
    speed,
    auto,
    target,
    muted,
    onPause,
    onSpeed,
    onAuto,
    onTarget,
    onMute,
}) {
    return (
        <div className="controls">
            <button className="btn purple" onClick={onPause}>
                {paused ? "RESUME" : "PAUSE"}
            </button>
            <button className="btn blue" onClick={onSpeed}>
                » {speed}x
            </button>
            <button
                className={`btn ${auto === "full" ? "green" : auto === "skill" ? "gold" : "gray"}`}
                onClick={onAuto}
            >
                AUTO:{" "}
                {auto === "full" ? "FULL" : auto === "skill" ? "SKILL" : "OFF"}
            </button>
            <button
                className={`btn ${target === "random" ? "gold" : "blue"}`}
                onClick={onTarget}
            >
                TARGET: {target === "random" ? "RANDOM" : "FOCUS"}
            </button>
            <button
                className={`btn ${muted ? "gray" : "purple"}`}
                onClick={onMute}
            >
                {muted ? "♪ OFF" : "♪ ON"}
            </button>
        </div>
    );
}

const MENU = [
    { id: "home", label: "HOME", icon: "⌂" },
    // { id: "battle", label: "BATTLE", icon: "⚔" },
    { id: "heroes", label: "HEROES", icon: "☺" },
    { id: "summon", label: "SUMMON", icon: "✦" },
    // { id: "profile", label: "PROFILE", icon: "★" },
    { id: "settings", label: "SETTINGS", icon: "⚙" },
];
export function SideMenu({ active, onSelect }) {
    return (
        <div className="sidemenu">
            {MENU.map((m) => (
                <button
                    key={m.id}
                    className={`side-btn ${active === m.id ? "on" : ""}`}
                    onClick={() => onSelect(m.id)}
                >
                    <span className="icon">{m.icon}</span>
                    {m.label}
                </button>
            ))}
        </div>
    );
}

const SLOT_LABEL = ["SKILL I", "SKILL II"];

// One bar per skill. SSSR heroes have two (their widths are 1:2, like their energy), SSSR+ heroes add a full-width finale.
function SkillBars({ u, onUlt }) {
    const list = skillList(u.hero);
    const bar = ({ slot, def, max }) => {
        const full = u.sp[slot] >= max && !u.dead;
        const label = full
            ? slot === 2
                ? "ULTIMATE READY!"
                : "READY!"
            : slot === 2
              ? `ULTIMATE · ${def.name}`
              : list.length === 1
                ? def.name
                : SLOT_LABEL[slot];
        return (
            <button
                key={slot}
                className={`bar ult s${slot} ${full ? "full" : ""}`}
                style={{ flex: slot === 2 ? 1 : max / 100 }}
                disabled={!full}
                onClick={(e) => {
                    e.stopPropagation();
                    onUlt(u.id, slot);
                }}
            >
                <div style={{ width: `${(u.sp[slot] / max) * 100}%` }} />
                <span>{label}</span>
            </button>
        );
    };
    return (
        <>
            <div className="skillrow">
                {list.filter((k) => k.slot < 2).map(bar)}
            </div>
            {list.filter((k) => k.slot === 2).map(bar)}
        </>
    );
}

export function HeroCards({ battle, onUlt }) {
    return (
        <div className="hero-cards">
            {battle.heroes.map((u) => {
                const best = readySlot(u);
                const ready = best >= 0 && !u.dead;
                return (
                    <div
                        key={u.id}
                        className={`hero-card ${ready ? "ready" : ""} ${u.dead ? "down" : ""} ${RARITY[u.hero.rarity].glow ? "glowing" : ""}`}
                        style={{ "--r": RARITY[u.hero.rarity].color }}
                        onClick={() => ready && onUlt(u.id, best)}
                    >
                        <div className="portrait">
                            <img
                                className="px"
                                src={heroSprite(u.hero)}
                                alt=""
                            />
                        </div>
                        <div className="info">
                            <div className="name">
                                <span>{u.hero.alias.toUpperCase()}</span>
                                <em>{u.hero.rarity}</em>
                            </div>
                            <div className="bar hp">
                                <div
                                    style={{
                                        width: `${(u.hp / u.maxHp) * 100}%`,
                                    }}
                                />
                                <span>
                                    {fmt(u.hp)} / {fmt(u.maxHp)}
                                </span>
                            </div>
                            <SkillBars u={u} onUlt={onUlt} />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
