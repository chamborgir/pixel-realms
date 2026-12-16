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
    fs,
}) {
    return (
        <div className="controls">
            <button
                className={paused ? "on" : ""}
                title={paused ? "Resume" : "Pause"}
                onClick={onPause}
            >
                {paused ? "▶" : "Ⅱ"}
            </button>
            <button title="Battle speed" onClick={onSpeed}>
                »{speed}x
            </button>
            <button
                className={auto === "off" ? "" : "on"}
                title="Auto mode: FULL = skills + next wave, SKILL = skills only, OFF"
                onClick={onAuto}
            >
                AUTO{" "}
                {auto === "full" ? "FULL" : auto === "skill" ? "SKILL" : "OFF"}
            </button>
            <button title="Target mode" onClick={onTarget}>
                {target === "random" ? "RANDOM" : "FOCUS"}
            </button>
            <button
                className={muted ? "" : "on"}
                title="Sound"
                onClick={onMute}
            >
                {muted ? "♪ OFF" : "♪ ON"}
            </button>
            {fs && fs.supported && (
                <button
                    className={`fs ${fs.on ? "on" : ""}`}
                    title={fs.on ? "Exit full screen" : "Full screen"}
                    aria-label="Full screen"
                    onClick={fs.toggle}
                >
                    {fs.on ? "⤡" : "⤢"}
                </button>
            )}
        </div>
    );
}
// Every skill button is the same size for every hero: a row of up to 3 equal buttons (I, II, ULT).
// Heroes with a single skill get one button, SSSR heroes two, SSSR+ heroes three.
// Wide desktop screens show the skill name on the button, smaller screens show I / II / ULT (hover for the name).
function SkillButtons({ u, onUlt }) {
    const list = skillList(u.hero);
    return (
        <div className="sk-row">
            {list.map(({ slot, def, max }) => {
                const full = u.sp[slot] >= max && !u.dead;
                const label =
                    list.length === 1
                        ? "SKILL"
                        : slot === 2
                          ? "ULT"
                          : slot === 0
                            ? "I"
                            : "II";
                return (
                    <button
                        key={slot}
                        className={`sk s${slot} ${full ? "full" : ""}`}
                        disabled={!full}
                        title={def.name}
                        onClick={(e) => {
                            e.stopPropagation();
                            onUlt(u.id, slot);
                        }}
                    >
                        <i
                            style={{
                                height: `${Math.min(100, (u.sp[slot] / max) * 100)}%`,
                            }}
                        />
                        <span className="sk-l">{label}</span>
                        <span className="sk-n">{def.name}</span>
                    </button>
                );
            })}
        </div>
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
                            <SkillButtons u={u} onUlt={onUlt} />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
