import { heroSprite, enemySprite } from "../game/sprites.js";
import { poseOf, hopOf, isBossWave } from "../game/engine.js";
import { Victory, Defeat } from "./Fx.jsx";
import { background, THEMES, biomeOf } from "../game/bg.js";
import { BUFF_LABEL } from "../game/balance.js";
import { RARITY, STYLE_OF, FOE_TIERS } from "../game/data.js";

const BUFF_STATS = ["atk", "def", "spd", "crit"];

// display scale per monster body, [normal, boss]: the giant is the biggest, then the oni, then the slime
const ENEMY_SCALE = {
    slime: [1.15, 1.25],
    oni: [1.3, 1.45],
    giant: [1.65, 2.0],
    wolf: [1.3, 1.5],
    wisp: [1.2, 1.4],
    samurai: [1.3, 1.45],
};

const Bar = ({ value, max, color, w = 60 }) => (
    <div className="mini-bar" style={{ width: w }}>
        <div
            style={{
                width: `${Math.max(0, (value / max) * 100)}%`,
                background: color,
            }}
        />
    </div>
);

export default function Battle({
    battle,
    floaters,
    effects,
    banner,
    chest,
    now,
}) {
    const b = battle;
    const casting = b.heroes.some(
        (u) =>
            u.act?.ult &&
            u.act.phase === "charge" &&
            u.act.def?.type !== "finale",
    );
    const finaler = b.heroes.find((u) => u.act?.def?.type === "finale"); // a hero is playing a finale: cinematic mode
    const finaleFlash = effects.some(
        (f) => f.fx === "finale" && f.last && now - f.born < 260,
    );
    const shake = effects.some(
        (f) => f.fx && f.fx !== "heal" && f.fx !== "buff" && now - f.born < 300,
    );
    return (
        <div
            className={`stage ${shake ? "shake" : ""} ${b.phase === "clear" ? "win" : ""} ${b.phase === "fail" || b.phase === "defeated" ? "defeat" : ""}`}
        >
            {casting && <div className="ult-dim" />}
            {finaler && (
                <div
                    className="finale-fx"
                    style={{
                        "--c": RARITY[finaler.hero.rarity].rainbow
                            ? "var(--rainbow)"
                            : finaler.hero.look.aura || finaler.hero.look.pal.H,
                    }}
                >
                    <div className="f-vignette" />
                    <div className="f-lines" />
                    <div className="f-bar top" />
                    <div className="f-bar bot" />
                </div>
            )}
            {finaleFlash && <div className="finale-flash" />}
            <img className="bg px" src={background(b.wave)} alt="" />
            <div className="biome-name">{THEMES[biomeOf(b.wave)].name}</div>

            {b.heroes.map((u) => {
                const ph = u.act?.ult ? u.act.phase : null;
                const col = RARITY[u.hero.rarity].rainbow
                    ? "var(--rainbow)"
                    : u.hero.look.aura || u.hero.look.pal.H;
                const fin = u.act?.def?.type === "finale";
                return (
                    <div
                        key={u.id}
                        className={`unit hero ${u.dead ? "dead" : ""} ${u.hitT ? "hit" : ""} ${ph === "charge" ? "charging" : ph ? "casting" : ""} ${fin ? "finaling" : ""} ${u.stun > 0 ? "stunned" : ""}`}
                        style={{
                            left: `${u.x}%`,
                            top: `${u.y + hopOf(u)}%`,
                            zIndex: Math.round(u.y * 2) + (u.act ? 1 : 0),
                            "--c": col,
                        }}
                    >
                        {RARITY[u.hero.rarity].glow && !u.dead && (
                            <div className="aura-orb" />
                        )}
                        {ph === "charge" && (
                            <>
                                <div className="charge-ring" />
                                <div className="charge-ring r2" />
                                {u.act?.def &&
                                    STYLE_OF[u.hero.rarity] === "best" && (
                                        <>
                                            <div className="charge-pillar" />
                                            <div className="charge-embers" />
                                        </>
                                    )}
                                {u.act?.def &&
                                    STYLE_OF[u.hero.rarity] !== "basic" && (
                                        <>
                                            <div className="charge-ring r3" />
                                            <div className="charge-sparks">
                                                <i />
                                                <i />
                                                <i />
                                                <i />
                                            </div>
                                        </>
                                    )}
                            </>
                        )}
                        <Bar value={u.hp} max={u.maxHp} color="#5bd65b" />
                        {BUFF_STATS.some(
                            (s) => u.buffs[s] && u.buffs[s].t > 0,
                        ) &&
                            !u.dead && (
                                <div className="buff-row">
                                    {BUFF_STATS.filter(
                                        (s) => u.buffs[s] && u.buffs[s].t > 0,
                                    ).map((s) => (
                                        <i key={s} className={`bf bf-${s}`}>
                                            ▲{BUFF_LABEL[s]}
                                        </i>
                                    ))}
                                </div>
                            )}
                        <img
                            className="px"
                            src={heroSprite(u.hero, poseOf(u, b.time))}
                            width={144}
                            height={144}
                            alt={u.hero.alias}
                            style={
                                u.hero.look.aura
                                    ? {
                                          filter: `drop-shadow(0 0 4px ${u.hero.look.aura})`,
                                      }
                                    : undefined
                            }
                        />
                        <div className="shadow" />
                    </div>
                );
            })}

            {b.enemies.map((e, i) => {
                const k =
                    ENEMY_SCALE[e.def.grid][e.boss ? 1 : 0] * (e.sizeK || 1); // bigger bodies for the big monsters, and for ELITE / CHAMPION tiers
                const T = FOE_TIERS[e.tier] || FOE_TIERS.C;
                const casting = e.act?.ult && e.act.phase === "charge";
                const size = Math.round((e.boss ? 192 : 144) * k);
                return (
                    <div
                        key={`${b.wave}-${i}`}
                        className={`unit enemy ${e.boss ? "boss" : ""} ${e.hitT ? "hit" : ""} ${e.dead ? "gone" : ""} tl-${T.idx} ${casting ? "foe-cast" : ""} ${e.guard > 0 ? "guarded" : ""} ${e.rage ? "raged" : ""}`}
                        style={{
                            left: `${e.x}%`,
                            top: `${e.y + hopOf(e)}%`,
                            zIndex: Math.round(e.y * 2) + (e.act ? 1 : 0),
                            "--k": k,
                            "--tc": T.color,
                        }}
                    >
                        {e.boss && (
                            <div className="boss-name">
                                BOSS · {e.name}
                                {e.rage ? " · RAGE" : ""}
                            </div>
                        )}
                        {!e.dead && (
                            <div
                                className={`foe-tag ${T.id === "SSSR+" ? "rainbow" : ""}`}
                            >
                                {T.name}
                            </div>
                        )}
                        {e.skills &&
                            e.skills.length > 0 &&
                            !e.dead &&
                            (e.boss || e.skills.length >= 2) && (
                                <div className="foe-skills">
                                    {e.skills.map((s) => (
                                        <span
                                            key={s.def.name}
                                            className={s.t <= 0 ? "rdy" : ""}
                                            style={{
                                                "--p": `${Math.round((1 - s.t / s.cd) * 100)}%`,
                                            }}
                                        >
                                            {s.def.name}
                                        </span>
                                    ))}
                                </div>
                            )}
                        <Bar
                            value={e.hp}
                            max={e.maxHp}
                            color="#e84545"
                            w={Math.round(
                                (e.boss ? 160 : 60) * Math.min(k, 1.5),
                            )}
                        />
                        <img
                            className="px flip"
                            src={enemySprite(
                                e.key,
                                e.def,
                                poseOf(e, b.time + i * 200),
                            )}
                            width={size}
                            height={size}
                            alt={e.name}
                        />
                        <div className="shadow" style={{ width: size * 0.6 }} />
                    </div>
                );
            })}

            {effects.map((fx) =>
                fx.fx ? (
                    <div
                        key={fx.id}
                        className={`ultfx ${fx.fx} ${fx.style || ""}`}
                        style={
                            fx.fx === "aoe"
                                ? {
                                      left: `${fx.x}%`,
                                      top: `${fx.y - 14}%`,
                                      width: `${100 - fx.x}%`,
                                      "--c": fx.color,
                                  }
                                : {
                                      left: `${fx.x}%`,
                                      top: `${fx.y}%`,
                                      "--c": fx.color,
                                      ...(fx.fx === "slam" || fx.fx === "finale"
                                          ? {
                                                height: `${fx.y}%`,
                                                transform:
                                                    "translate(-50%, -100%)",
                                            }
                                          : {}),
                                  }
                        }
                    />
                ) : (
                    <div
                        key={fx.id}
                        className={`impact ${fx.big ? "big" : ""} ${fx.kind || ""}`}
                        style={{
                            left: `${fx.x}%`,
                            top: `${fx.y - 8}%`,
                            "--c": fx.color,
                        }}
                    >
                        <i />
                        <i />
                        <i />
                        <i />
                    </div>
                ),
            )}

            {floaters.map((f) => (
                <div
                    key={f.id}
                    className={`floater ${f.big ? "big" : ""}`}
                    style={{ left: `${f.x}%`, top: `${f.y}%`, color: f.color }}
                >
                    {f.text}
                </div>
            ))}

            {banner && now - banner.born < (banner.finale ? 2300 : 1300) && (
                <>
                    {!banner.small && (
                        <div
                            className="ult-flash"
                            style={{ background: banner.color }}
                        />
                    )}
                    <div
                        className={`ult-banner ${banner.finale ? "finale" : ""} ${banner.style || ""} ${banner.foe ? "foe" : ""}`}
                        style={{
                            borderColor: banner.color,
                            "--c": banner.color,
                        }}
                    >
                        <span>{banner.who}</span>
                        <b style={{ color: banner.color }}>{banner.name}!</b>
                    </div>
                </>
            )}

            {chest && now - chest.born < 2200 && (
                <div
                    className={`chest-toast ${chest.gems >= 100 ? "jackpot" : ""}`}
                >
                    <span>🎁 {chest.boss ? "BOSS CHEST" : "BONUS CHEST"}</span>
                    <b>+{chest.gems} G</b>
                </div>
            )}

            {b.phase === "clear" && (
                <Victory key={b.wave} boss={isBossWave(b.wave)} />
            )}
            {b.phase === "fail" && <Defeat key={b.wave} />}
        </div>
    );
}
