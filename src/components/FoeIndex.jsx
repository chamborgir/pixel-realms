import {
    ENEMIES,
    BOSSES,
    BOSS_SKILLS,
    FOE_SKILLS,
    SKILLS_OF_GRID,
    foeSkill,
    WORLD_COUNT,
} from "../game/data.js";
import { THEMES } from "../game/bg.js";
import { enemySprite } from "../game/sprites.js";

// short plain-language text of each skill type and each body type
const TYPE_TEXT = {
    heavy: "A huge hit on one hero.",
    sweep: "Hits your whole team.",
    drain: "Hits one hero and heals itself.",
    stun: "Hits one hero and stuns it, so it cannot act.",
    guard: "Takes half damage for a few seconds.",
    rally: "Heals every enemy on the field.",
};
const GRID_TEXT = {
    slime: "A bouncy blob. Tanky but weak, it hardens up and leeches life.",
    oni: "A horned brute. Hits hard and rallies its friends.",
    giant: "A slow giant with a huge health pool and crushing blows.",
    samurai: "A trained fighter that stuns heroes and guards well.",
    wolf: "Fast and fragile, but it bites hard and drains life.",
    wisp: "A floating spirit. Fragile, but its waves hit the whole team.",
};
const worldName = (i) => (THEMES[i] ? THEMES[i].name : `World ${i + 1}`);

// MONSTER INDEX: every enemy and boss of the game; only the ones the player has met are shown, the others are "?"
// (the game saves what it met in save.seen, see handleEvents in App.jsx). New enemies in data.js show up here by themselves.
export default function FoeIndex({ save }) {
    const seen = save.seen || {};
    const regular = Object.keys(ENEMIES).map((key) => ({
        key,
        def: ENEMIES[key],
        boss: false,
        world: Math.min(...ENEMIES[key].worlds),
    }));
    const bosses = BOSSES.map((def, i) => ({
        key: `boss${i}`,
        def,
        boss: true,
        world: i,
        skills: BOSS_SKILLS[i % BOSS_SKILLS.length],
    }));
    const all = [...regular, ...bosses];
    const got = all.filter((f) => seen[f.key]).length;
    const worlds = Array.from(
        { length: Math.max(WORLD_COUNT, ...all.map((f) => f.world + 1)) },
        (_, i) => i,
    );
    return (
        <>
            <div className="filters bag-f">
                <span className="bag-n">
                    DISCOVERED{" "}
                    <b>
                        {got}/{all.length}
                    </b>
                </span>
            </div>
            <div className="hlist">
                {worlds.map((w) => {
                    const list = all
                        .filter((f) => f.world === w)
                        .sort((a, b) => Number(a.boss) - Number(b.boss));
                    if (!list.length) return null;
                    return (
                        <section key={w}>
                            <div className="hh foe-hh">
                                <b>WORLD {w + 1}</b>
                                <span>
                                    {worldName(w).toUpperCase()} ·{" "}
                                    {list.filter((f) => seen[f.key]).length}/
                                    {list.length}
                                </span>
                            </div>
                            <div className="foe-grid">
                                {list.map((f) => (
                                    <FoeCard
                                        key={f.key}
                                        f={f}
                                        known={!!seen[f.key]}
                                    />
                                ))}
                            </div>
                        </section>
                    );
                })}
            </div>
        </>
    );
}

function FoeCard({ f, known }) {
    const { def, boss } = f;
    if (!known) {
        return (
            <div className="foe-card unknown">
                <img
                    className="px flip"
                    src={enemySprite(f.key, def, "idle0")}
                    width={96}
                    height={96}
                    alt="?"
                />
                <b className="foe-q">?</b>
                <small>{boss ? "BOSS NOT MET YET" : "NOT MET YET"}</small>
            </div>
        );
    }
    const skills = boss
        ? f.skills.map(([k, n]) => foeSkill(k, n))
        : (SKILLS_OF_GRID[def.grid] || []).map((k) => foeSkill(k));
    const text = def.desc || GRID_TEXT[def.grid] || "A monster of the realm.";
    const where = boss
        ? `Boss of ${worldName(f.world)}, every 10th wave.`
        : `Found in: ${def.worlds.map(worldName).join(", ")}`;
    return (
        <div className={`foe-card ${boss ? "boss" : ""}`}>
            <img
                className="px flip"
                src={enemySprite(f.key, def, "idle0")}
                width={96}
                height={96}
                alt={def.name}
            />
            <b className="foe-name">
                {boss && <i className="foe-bt">BOSS</i>}
                {def.name}
            </b>
            <small className="foe-where">{where}</small>
            <p className="foe-desc">{text}</p>
            <div className="foe-sk">
                <span className="foe-skh">
                    {boss ? "SKILLS" : "SKILLS (higher tiers learn more)"}
                </span>
                {skills.map((s) => (
                    <div
                        key={s.name}
                        className="foe-s"
                        style={{ "--c": s.color }}
                    >
                        <b>{s.name}</b>
                        <small>
                            {TYPE_TEXT[s.type] || ""} Every{" "}
                            {Math.round(
                                (FOE_SKILLS[s.key]
                                    ? FOE_SKILLS[s.key].cd
                                    : s.cd) / 1000,
                            )}
                            s.
                        </small>
                    </div>
                ))}
            </div>
        </div>
    );
}
