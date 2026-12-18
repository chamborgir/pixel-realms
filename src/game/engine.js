// Battle engine: pure JS, no React/DOM. The UI calls step(battle, dt) every frame,
// reads battle state to draw, and drains battle.events for rewards/effects.
// Melee: every attack is dash -> strike (wind-up, impact) -> hop back.
import { CFG } from "./config.js";
import { foeMods, bossMods, BUFF_LABEL } from "./balance.js";
import {
    heroById,
    ENEMIES,
    BOSSES,
    RARITY,
    TIERS,
    STYLE_OF,
    worldOf,
    FOE_TIERS,
    skillsForGrid,
    BOSS_SKILLS,
    foeSkill,
} from "./data.js";

export const BOSS_EVERY = 10;
export const ULT_MAX = 100;
// Skill bars. Every hero has a first special skill (bar 1, 100 energy). SSSR heroes also have a second, stronger
// special (bar 2, 200 energy: the bars are 1:2), and SSSR+ heroes add a finale that hits every enemy (300 energy).
// All bars fill from the same energy, which every attack adds.
export const SKILL_MAX = [100, 200, 300];
export const skillDef = (hero, slot) =>
    slot === 0
        ? hero.ult
        : slot === 1
          ? hero.ult2
          : hero.finale
            ? { hits: 3, ...hero.finale, type: "finale" }
            : null;
export const skillList = (hero) =>
    [0, 1, 2]
        .map((slot) => ({
            slot,
            def: skillDef(hero, slot),
            max: SKILL_MAX[slot],
        }))
        .filter((k) => k.def);
export const MAX_TEAM = 4;
export const isBossWave = (w) => w % BOSS_EVERY === 0;

// Attack timing (ms)
const DASH = 220,
    STRIKE = 300,
    IMPACT = 130,
    BACK = 240;
// Special-skill timing: charge (aura + rise) -> cast (release) -> settle. Single-target skills also lunge.
const CHARGE = 700,
    ULT_DASH = 150,
    ULT_IMPACT = 220,
    ULT_STRIKE = 520,
    ULT_BACK = 260,
    ULT_RISE = 6;
// finale: a long cinematic charge, then three crushing waves across the whole field (time stands still meanwhile)
const FINALE_CHARGE = 1400,
    FINALE_HITS = [350, 650, 950],
    FINALE_STRIKE = 1350,
    FINALE_RISE = 11;

// Home positions in % of the stage (x from left, y = feet line from top)
export const HERO_SLOTS = [
    { x: 34, y: 74 },
    { x: 22, y: 70 },
    { x: 24, y: 85 },
    { x: 10, y: 78 },
];
export const ENEMY_SLOTS = [
    { x: 64, y: 74 },
    { x: 78, y: 70 },
    { x: 76, y: 85 },
    { x: 90, y: 78 },
    { x: 88, y: 85 },
];
export const BOSS_SLOT = { x: 76, y: 82 };

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const lerp = (a, b, k) => a + (b - a) * k;
// a number from the config, or the default when the config line is missing or not a number (a missing line must never turn stats into NaN)
const cfgNum = (v, d) =>
    v === undefined || v === null || v === "" || !Number.isFinite(Number(v))
        ? d
        : Number(v);

// ---------- stats ----------
// AUTO modes: 'off' = tap the hero cards yourself and press NEXT WAVE, 'skill' = special skills fire by themselves,
// 'full' = skills fire by themselves AND the next wave starts by itself. (true / false from old saves still work.)
export const AUTO_MODES = ["off", "skill", "full"];
export const autoSkill = (b) => !!b.auto && b.auto !== "off";
export const autoNext = (b) => b.auto === "full" || b.auto === true;

// Defeat: restart from wave 1, or revive and retry the same wave for a share of the player's gems.
export const REVIVE_PCT = CFG.REVIVE_PCT,
    REVIVE_MIN = CFG.REVIVE_MIN;
export const reviveCost = (gems) =>
    Math.max(REVIVE_MIN, Math.floor(gems * REVIVE_PCT));

// Per-rarity numbers live in the RARITY table (data.js). A max-star hero lands about level with the 1-star hero of
// the next tier up, and at the same level + stars a higher tier always beats a lower one.
export const STAR_BONUS = Object.fromEntries(
    TIERS.map((t) => [t, RARITY[t].star]),
);
export const LEVEL_GROWTH = Object.fromEntries(
    TIERS.map((t) => [t, RARITY[t].lvl]),
);

export function heroStats(heroId, prog = { lvl: 1, stars: 1 }) {
    const h = heroById(heroId);
    const mult =
        (1 + LEVEL_GROWTH[h.rarity] * (prog.lvl - 1)) *
        (1 + STAR_BONUS[h.rarity] * (prog.stars - 1));
    const g = prog.gear || {}; // equipment bonus (fractions), attached by gearedOwned() in items.js
    return {
        hp: Math.round(h.hp * mult * CFG.HERO_HP_MULT * (1 + (g.hp || 0))),
        atk: Math.round(h.atk * mult * CFG.HERO_ATK_MULT * (1 + (g.atk || 0))),
        spd: Math.round(h.spd / (1 + (g.spd || 0))),
        def: g.def || 0,
        crit: 0.15 + (g.crit || 0),
    };
}

export function enemyStats(wave, boss) {
    const hp =
        cfgNum(CFG.ENEMY_HP_BASE, 70) *
        Math.pow(cfgNum(CFG.ENEMY_HP_GROWTH, 1.17), wave - 1) *
        cfgNum(CFG.ENEMY_HP_MULT, 1);
    const atk =
        cfgNum(CFG.ENEMY_ATK_BASE, 7) *
        Math.pow(cfgNum(CFG.ENEMY_ATK_GROWTH, 1.11), wave - 1) *
        cfgNum(CFG.ENEMY_ATK_MULT, 1);
    return boss
        ? {
              hp: Math.max(1, Math.round(hp * cfgNum(CFG.BOSS_HP_MULT, 12))),
              atk: Math.round(atk * cfgNum(CFG.BOSS_ATK_MULT, 2.5)),
              spd: 1500,
          }
        : { hp: Math.max(1, Math.round(hp)), atk: Math.round(atk), spd: 1800 };
}

// Gems: every enemy drops a few, bosses drop a lot, and clearing a wave may reveal a bonus chest.
export const GEMS_PER_KILL = CFG.GEMS_PER_KILL,
    GEMS_PER_BOSS = CFG.GEMS_PER_BOSS;
export const CHEST_CHANCE = CFG.CHEST_CHANCE; // normal waves; boss waves always drop one
export const CHEST_TABLE = CFG.CHEST_TABLE; // [gems, weight]
export function rollChest(rng = Math.random) {
    const total = CHEST_TABLE.reduce((a, [, w]) => a + w, 0);
    let r = rng() * total;
    for (const [gems, w] of CHEST_TABLE) {
        if ((r -= w) < 0) return gems;
    }
    return CHEST_TABLE[0][0];
}

export const goldPerKill = (wave, boss) =>
    Math.round(
        CFG.GOLD_BASE *
            Math.pow(CFG.GOLD_GROWTH, wave - 1) *
            (boss ? CFG.GOLD_BOSS_MULT : 1) *
            CFG.GOLD_MULT,
    );

// ---------- setup ----------
const baseUnit = (slot) => ({
    hx: slot.x,
    hy: slot.y,
    x: slot.x,
    y: slot.y,
    act: null,
    dead: false,
    hitT: 0,
    ultQueued: 0,
    stun: 0,
    guard: 0,
    buffs: {}, // ultQueued: 0 = none, otherwise skill slot + 1; buffs = team buffs { atk: { pct, t } } (t = ms left)
});

function makeHeroUnit(heroId, prog, i) {
    const st = heroStats(heroId, prog);
    return {
        ...baseUnit(HERO_SLOTS[i]),
        side: "hero",
        id: heroId,
        hero: heroById(heroId),
        slot: i,
        maxHp: st.hp,
        hp: st.hp,
        atk: st.atk,
        spd: st.spd,
        def: st.def,
        crit: st.crit,
        cd: rand(100, 700),
        sp: [0, 0, 0],
    };
}

// a skill's timer: it is ready when t reaches 0 (the first use comes a few seconds into the fight)
const makeFoeSkill = (def, speed) => {
    const cd = Math.round(def.cd * speed);
    return { def, cd, t: rand(cd * 0.35, cd * 0.8) };
};

// the tier of a regular enemy: the "typical" tier climbs with the wave (ENEMY_TIER_WAVES), the neighbours are possible too (ENEMY_TIER_SPREAD)
export function rollFoeTier(wave, rng = Math.random) {
    const centre = Math.min(
        TIERS.length - 1,
        (wave - 1) / Math.max(1, cfgNum(CFG.ENEMY_TIER_WAVES, 15)),
    );
    const sd = Math.max(0.2, cfgNum(CFG.ENEMY_TIER_SPREAD, 0.7));
    const w = TIERS.map((_, i) =>
        Math.exp(-((i - centre) ** 2) / (2 * sd * sd)),
    );
    let r = rng() * w.reduce((a, x) => a + x, 0);
    for (let i = 0; i < w.length; i++) {
        r -= w[i];
        if (r <= 0) return TIERS[i];
    }
    return TIERS[0];
}

function spawnWave(b) {
    const w = b.wave;
    b.enemies = [];
    if (isBossWave(w)) {
        const idx = worldOf(w) % BOSSES.length; // each world has its own boss
        const st = enemyStats(w, true);
        const bm = bossMods(BOSSES, idx); // body-type role of the boss (average over all bosses = 1)
        st.hp = Math.max(1, Math.round(st.hp * bm.hp));
        st.atk = Math.round(st.atk * bm.atk);
        const bt =
                (CFG.BOSS_TIERS &&
                    CFG.BOSS_TIERS[Math.min(idx, CFG.BOSS_TIERS.length - 1)]) ||
                "SR",
            BT = FOE_TIERS[bt] || FOE_TIERS.SR;
        const sh = cfgNum(CFG.ENEMY_TIER_BOSS_SHARE, 0.3),
            shared = (m) => 1 + (m - 1) * sh; // a boss only gets a share of its tier's multipliers
        st.hp = Math.max(1, Math.round(st.hp * shared(BT.hp)));
        st.atk = Math.round(st.atk * shared(BT.atk));
        const skills = BOSS_SKILLS[idx % BOSS_SKILLS.length].map(([k, n]) =>
            makeFoeSkill(foeSkill(k, n), 0.8),
        );
        b.enemies.push({
            ...baseUnit(BOSS_SLOT),
            side: "enemy",
            key: `boss${idx}`,
            def: BOSSES[idx],
            name: BOSSES[idx].name,
            boss: true,
            tier: bt,
            reward: 1,
            sizeK: 1,
            maxHp: st.hp,
            hp: st.hp,
            atk: st.atk,
            spd: st.spd,
            cd: 1600,
            skills,
            guard: 0,
            stun: 0,
            rage: false,
        });
    } else {
        const count = Math.min(3 + Math.floor((w - 1) / 5), ENEMY_SLOTS.length);
        const world = worldOf(w);
        const keys = Object.keys(ENEMIES).filter((k) =>
            ENEMIES[k].worlds.includes(world),
        ); // only this world's monsters
        for (let i = 0; i < count; i++) {
            const key = pick(keys);
            const st = enemyStats(w, false),
                fm = foeMods(ENEMIES, key, world); // role of this body type (average of the world = 1)
            st.hp = st.hp * fm.hp;
            st.atk = st.atk * fm.atk;
            const tier = rollFoeTier(w),
                T = FOE_TIERS[tier];
            const skills = skillsForGrid(ENEMIES[key].grid, T.skills).map((k) =>
                makeFoeSkill(foeSkill(k), 1),
            );
            b.enemies.push({
                ...baseUnit(ENEMY_SLOTS[i]),
                side: "enemy",
                key,
                def: ENEMIES[key],
                name: ENEMIES[key].name,
                boss: false,
                tier,
                reward: T.reward,
                sizeK: T.size,
                maxHp: Math.max(1, Math.round(st.hp * T.hp)),
                hp: Math.max(1, Math.round(st.hp * T.hp)),
                atk: Math.round(st.atk * T.atk),
                spd: st.spd,
                cd: rand(900, st.spd + 600),
                skills,
                guard: 0,
                stun: 0,
                rage: false,
            });
        }
    }
    b.phase = "fight";
    b.phaseT = 0;
}

/**
 * team: array of up to 4 hero ids (null allowed)
 * owned: { [heroId]: { lvl, stars } }
 */
export function createBattle({
    team,
    owned,
    wave = 1,
    auto = "full",
    target = "focus",
    mult = null,
}) {
    const b = {
        wave,
        auto,
        target,
        mult,
        time: 0, // mult: { gold, gems, xp } reward multipliers (rebirth) // target: 'focus' = every hero hits the same enemy, 'random' = each hero picks its own
        heroes: team
            .slice(0, MAX_TEAM)
            .map((id, i) =>
                id && owned[id] ? makeHeroUnit(id, owned[id], i) : null,
            )
            .filter(Boolean),
        enemies: [],
        events: [],
        phase: "fight",
        phaseT: 0,
    };
    spawnWave(b);
    b.events.push({
        type: "waveStart",
        wave,
        boss: isBossWave(wave),
        foes: b.enemies.map((x) => x.key),
    });
    return b;
}

// Re-apply stats after a level-up / star-up without restarting the wave (keeps HP %)
export function refreshStats(b, owned) {
    b.heroes.forEach((u) => {
        const st = heroStats(u.id, owned[u.id]);
        const ratio = u.hp / u.maxHp;
        Object.assign(u, {
            maxHp: st.hp,
            atk: st.atk,
            spd: st.spd,
            def: st.def,
            crit: st.crit,
            hp: Math.round(st.hp * ratio),
        });
    });
}

// colour of a hero's effects: its aura, or the animated rainbow for SSSR+
const fxStyle = (u) => STYLE_OF[u.hero.rarity]; // basic | improved | best: picks the look of the skill effects
const fxColor = (u) =>
    RARITY[u.hero.rarity].rainbow
        ? RARITY[u.hero.rarity].color
        : u.hero.look.aura || u.hero.look.pal.H;

// ---------- combat ----------
const alive = (list) => list.filter((u) => !u.dead);

// team buffs: a bonus of a stat that is on for `t` more milliseconds; a new buff of the same stat replaces a weaker or older one
const buffOf = (u, stat) =>
    u.buffs && u.buffs[stat] && u.buffs[stat].t > 0 ? u.buffs[stat].pct : 0;
const atkOf = (u) => u.atk * (1 + buffOf(u, "atk"));
function giveBuff(u, stat, pct, dur) {
    const cur = u.buffs[stat];
    u.buffs[stat] = {
        pct: cur && cur.t > 0 ? Math.max(cur.pct, pct) : pct,
        t: dur,
    };
}

function damage(b, target, amount, crit, source) {
    if (target.dead) return;
    if (!Number.isFinite(amount)) amount = 1; // safety net: a bad number can never turn anybody's HP into NaN
    if (target.guard > 0) amount *= 0.5; // HARDENED: half damage while the guard lasts
    if (target.side === "hero") {
        const red = Math.min(0.8, (target.def || 0) + buffOf(target, "def"));
        if (red > 0) amount *= 1 - red;
    } // gear + team buff damage reduction (never more than 80%) // gear: DEF = share of the damage a hero shrugs off (enemies keep their own definition object in .def, so never use it as a number)
    const dmg = Math.max(1, Math.round(amount));
    target.hp -= dmg;
    target.hitT = 220;
    b.events.push({
        type: "hit",
        side: target.side,
        x: target.x,
        y: target.y,
        dmg,
        crit,
        source,
        boss: target.boss,
    });
    if (target.hp <= 0) {
        target.hp = 0;
        target.dead = true;
        target.act = null;
        if (target.side === "enemy") {
            b.events.push({
                type: "kill",
                name: target.name,
                boss: target.boss,
                gems: Math.round(
                    (target.boss ? GEMS_PER_BOSS : GEMS_PER_KILL) *
                        CFG.GEM_MULT *
                        (b.mult ? b.mult.gems : 1) *
                        (target.reward || 1),
                ),
                x: target.x,
                y: target.y,
                gold: Math.round(
                    goldPerKill(b.wave, target.boss) *
                        (b.mult ? b.mult.gold : 1) *
                        (target.reward || 1),
                ),
                xp: Math.round(
                    (target.boss ? CFG.XP_BOSS : CFG.XP_BASE + b.wave) *
                        CFG.XP_MULT *
                        (b.mult ? b.mult.xp : 1) *
                        (target.reward || 1),
                ),
                tier: target.tier,
            });
        } else {
            b.events.push({ type: "heroDown", id: target.id });
        }
    } else if (target.boss && !target.rage && target.hp <= target.maxHp * 0.5) {
        // the boss goes into a RAGE at half HP: hits harder and uses its skills more often
        target.rage = true;
        target.atk = Math.round(target.atk * 1.5);
        target.skills.forEach((s) => {
            s.cd = Math.round(s.cd * 0.7);
            s.t = Math.min(s.t, 1500);
        });
        b.events.push({
            type: "foeSkill",
            who: target.name,
            name: "ENRAGED",
            color: "#ff3b3b",
            boss: true,
        });
        b.events.push({
            type: "text",
            x: target.x,
            y: target.y - 34,
            text: "ENRAGED!",
            color: "#ff5a5a",
        });
    }
}

// where an attacker stands to hit a target
function strikeSpot(u, t) {
    const gap = t.boss ? 13 : 7;
    const dir = u.side === "hero" ? -1 : 1;
    return {
        x: t.x + dir * gap,
        y: t.y + (u.side === "hero" ? (u.slot % 2 ? -1.5 : 1.5) : 0),
    };
}

function startAttack(u, target, def = null) {
    // def = a skill definition for a special skill, null for a normal attack
    const spot = strikeSpot(u, target);
    u.act = {
        phase: def ? "charge" : "dash",
        t: 0,
        target,
        ult: !!def,
        def,
        fromX: u.x,
        fromY: u.y,
        tx: spot.x,
        ty: spot.y,
        hit: false,
    };
    if (def?.type === "finale")
        Object.assign(u.act, {
            impact: FINALE_HITS[0],
            dur: FINALE_STRIKE,
            charge: FINALE_CHARGE,
            extra: FINALE_HITS.slice(1),
            hitIdx: 1,
        });
    else if (def) Object.assign(u.act, { impact: ULT_IMPACT, dur: ULT_STRIKE });
}

// which enemy a hero goes for, depending on the targeting mode
const heroTarget = (b, foes) => (b.target === "random" ? pick(foes) : foes[0]);

function landHit(b, u) {
    const t = u.act.target;
    if (u.side === "enemy") {
        if (u.act.ult) return landFoeSkill(b, u);
        if (!t.dead) damage(b, t, u.atk * rand(0.9, 1.1), false, u.name);
        return;
    }
    if (u.act.ult) return landUlt(b, u);
    if (t.dead) return;
    const crit =
        Math.random() < Math.min(1, (u.crit ?? 0.15) + buffOf(u, "crit"));
    damage(b, t, atkOf(u) * rand(0.9, 1.1) * (crit ? 1.8 : 1), crit, u.id);
    b.events.push({
        type: "impact",
        x: t.x,
        y: t.y,
        color: fxColor(u),
        kind: u.hero.faction,
    });
    const gain = rand(10, 14); // every attack adds energy to all of the hero's skill bars
    u.sp = u.sp.map((v, i) => Math.min(SKILL_MAX[i], v + gain));
}

// an enemy (or boss) skill lands
function landFoeSkill(b, u) {
    const def = u.act.def,
        color = def.color;
    const heroes = alive(b.heroes);
    if (!heroes.length && def.type !== "guard" && def.type !== "rally") return;
    const power = u.atk * cfgNum(CFG.ENEMY_SKILL_DMG_MULT, 1) * (def.mult || 1);
    const target =
        u.act.target && !u.act.target.dead ? u.act.target : pick(heroes);
    const hit = (t, crit) => {
        damage(b, t, power * rand(0.95, 1.05), crit, u.name);
        b.events.push({
            type: "impact",
            x: t.x,
            y: t.y,
            color,
            big: true,
            kind: "foe",
        });
    };
    if (def.type === "heavy") hit(target, true);
    if (def.type === "sweep") heroes.forEach((h) => hit(h, true));
    if (def.type === "drain") {
        const before = target.hp;
        hit(target, true);
        const heal = Math.round((before - target.hp) * 0.6);
        u.hp = Math.min(u.maxHp, u.hp + heal);
        b.events.push({ type: "heal", x: u.x, y: u.y, amount: heal });
    }
    if (def.type === "stun") {
        hit(target, false);
        if (!target.dead) {
            target.stun = def.stun;
            target.act = null;
            target.x = target.hx;
            target.y = target.hy;
            b.events.push({
                type: "text",
                x: target.x,
                y: target.y - 30,
                text: "STUNNED!",
                color: "#fff36b",
            });
        }
    }
    if (def.type === "guard") {
        u.guard = def.dur;
        b.events.push({
            type: "text",
            x: u.x,
            y: u.y - 30,
            text: "GUARD!",
            color: "#7fd3ff",
        });
    }
    if (def.type === "rally") {
        alive(b.enemies).forEach((e) => {
            const amt = Math.round(e.maxHp * def.pct);
            e.hp = Math.min(e.maxHp, e.hp + amt);
            b.events.push({ type: "heal", x: e.x, y: e.y, amount: amt });
        });
    }
}

// finale: one of its waves hits every enemy
function finaleHit(b, u, def, i) {
    const color = fxColor(u);
    const per = (def.mult * RARITY[u.hero.rarity].ult) / def.hits;
    if (i === 0)
        b.events.push({ type: "ultHit", id: u.id, name: def.name, color });
    alive(b.enemies).forEach((e) => {
        damage(b, e, atkOf(u) * per * rand(0.95, 1.05), true, u.id);
        b.events.push({ type: "impact", x: e.x, y: e.y, color, big: true });
        b.events.push({
            type: "ultFx",
            fx: "finale",
            x: e.x,
            y: e.y,
            color,
            life: 700,
            last: i === def.hits - 1,
        });
    });
}

function landUlt(b, u) {
    const def = u.act.def;
    if (def.type === "finale") return finaleHit(b, u, def, 0);
    const { type, name } = def;
    const mult = def.mult * RARITY[u.hero.rarity].ult; // higher tiers hit harder with their special
    const foes = alive(b.enemies);
    const color = fxColor(u);
    b.events.push({ type: "ultHit", id: u.id, name, color });
    if (type === "buff") {
        // TEAM BUFF: no damage, the whole team gets a bonus for a few seconds
        const stat = def.stat,
            pct = def.pct,
            dur = def.dur;
        alive(b.heroes).forEach((h) => {
            giveBuff(h, stat, pct, dur);
            b.events.push({
                type: "ultFx",
                fx: "buff",
                x: h.x,
                y: h.y,
                color,
                life: 900,
                style: fxStyle(u),
            });
            b.events.push({
                type: "text",
                x: h.x,
                y: h.y - 34,
                text: `${BUFF_LABEL[stat]} +${Math.round(pct * 100)}%`,
                color,
            });
        });
        return;
    }
    if (type === "aoe")
        b.events.push({
            type: "ultFx",
            fx: "aoe",
            x: u.x,
            y: u.y,
            color,
            style: fxStyle(u),
        });
    if (type === "aoe")
        foes.forEach((e) => {
            damage(b, e, atkOf(u) * mult, true, u.id);
            b.events.push({ type: "impact", x: e.x, y: e.y, color, big: true });
        });
    if (type === "single" && foes.length) {
        const t = foes.reduce((a, e) => (e.hp > a.hp ? e : a));
        b.events.push({
            type: "ultFx",
            fx: "slam",
            x: t.x,
            y: t.y,
            color,
            style: fxStyle(u),
        });
        damage(b, t, atkOf(u) * mult, true, u.id);
        b.events.push({ type: "impact", x: t.x, y: t.y, color, big: true });
    }
    if (type === "heal") {
        alive(b.heroes).forEach((h) => {
            const amt = Math.round(h.maxHp * 0.35);
            h.hp = Math.min(h.maxHp, h.hp + amt);
            b.events.push({ type: "heal", x: h.x, y: h.y, amount: amt });
            b.events.push({
                type: "ultFx",
                fx: "heal",
                x: h.x,
                y: h.y,
                color: "#7dff8a",
                style: fxStyle(u),
            });
        });
        foes.forEach((e) => damage(b, e, atkOf(u) * mult, false, u.id));
    }
}

/** Fire one of a hero's special skills (slot 0, 1 or 2). It is queued until the hero is free. Returns true if accepted. */
export function castUlt(b, heroId, slot = 0) {
    const u = b.heroes.find((h) => h.id === heroId);
    const def = u && skillDef(u.hero, slot);
    if (
        !u ||
        !def ||
        u.dead ||
        u.sp[slot] < SKILL_MAX[slot] ||
        b.phase !== "fight" ||
        u.ultQueued
    )
        return false;
    u.ultQueued = slot + 1;
    return true;
}

/** The best skill that is ready right now (finale, then bar 2, then bar 1), or -1. */
export const readySlot = (u) =>
    [2, 1, 0].find(
        (slot) => skillDef(u.hero, slot) && u.sp[slot] >= SKILL_MAX[slot],
    ) ?? -1;

function updateUnit(b, u, dt, foes) {
    u.hitT = Math.max(0, u.hitT - dt);
    for (const k in u.buffs) if (u.buffs[k].t > 0) u.buffs[k].t -= dt; // team buffs run out
    if (u.dead) return;
    if (u.guard > 0) u.guard = Math.max(0, u.guard - dt);
    if (u.skills) for (const s of u.skills) s.t = Math.max(0, s.t - dt);
    const a = u.act;
    if (!a && u.stun > 0) {
        u.stun = Math.max(0, u.stun - dt);
        return;
    } // stunned: cannot act or start a skill
    if (!a) {
        if (u.side === "hero" && u.ultQueued && foes.length) {
            const slot = u.ultQueued - 1,
                def = skillDef(u.hero, slot);
            u.ultQueued = 0;
            u.sp[slot] = 0;
            startAttack(u, foes[0], def);
            b.events.push({
                type: "ult",
                id: u.id,
                slot,
                finale: def.type === "finale",
                name: def.name,
                color: fxColor(u),
                style: fxStyle(u),
            });
            return;
        }
        u.cd -= dt * (1 + buffOf(u, "spd")); // a speed buff makes the attack timer run faster
        if (u.cd <= 0 && foes.length) {
            u.cd = u.spd;
            const ready =
                u.side === "enemy" && u.skills
                    ? u.skills.filter((s) => s.t <= 0)
                    : [];
            if (ready.length) {
                // an enemy with a skill ready uses it instead of a normal attack
                const s = pick(ready);
                s.t = s.cd;
                const free = foes.filter((h) => !(h.stun > 0));
                startAttack(u, pick(free.length ? free : foes), s.def);
                b.events.push({
                    type: "foeSkill",
                    who: u.name,
                    name: s.def.name,
                    color: s.def.color,
                    boss: u.boss,
                    tier: u.tier,
                });
            } else
                startAttack(
                    u,
                    u.side === "hero" ? heroTarget(b, foes) : pick(foes),
                ); // enemies always pick a random hero
        }
        return;
    }
    a.t += dt;
    if (a.phase === "charge") {
        if (a.t >= (a.charge ?? CHARGE)) {
            if (
                u.side === "enemy" &&
                ["heavy", "drain", "stun"].includes(a.def.type) &&
                foes.length
            ) {
                // melee skills: rush the chosen hero
                const t = a.target.dead ? pick(foes) : a.target;
                const sp = strikeSpot(u, t);
                Object.assign(a, {
                    phase: "dash",
                    t: 0,
                    target: t,
                    fromX: u.x,
                    fromY: u.y,
                    tx: sp.x,
                    ty: sp.y,
                });
            } else if (a.def.type === "single" && foes.length) {
                // lunge at the strongest enemy before the blow
                const t = foes.reduce((m, e) => (e.hp > m.hp ? e : m));
                const sp = strikeSpot(u, t);
                Object.assign(a, {
                    phase: "dash",
                    t: 0,
                    target: t,
                    fromX: u.x,
                    fromY: u.y,
                    tx: sp.x,
                    ty: sp.y,
                });
            } else Object.assign(a, { phase: "strike", t: 0 });
        }
    } else if (a.phase === "dash") {
        if (a.target.dead && !a.ult) {
            // target died on the way: retarget or go home
            const next = u.side === "hero" ? heroTarget(b, foes) : pick(foes);
            if (next) {
                const s = strikeSpot(u, next);
                Object.assign(a, { target: next, tx: s.x, ty: s.y });
            } else {
                a.phase = "back";
                a.t = 0;
                a.fromX = u.x;
                a.fromY = u.y;
                return;
            }
        }
        const k = Math.min(1, a.t / (a.ult ? ULT_DASH : DASH));
        u.x = lerp(a.fromX, a.tx, k);
        u.y = lerp(a.fromY, a.ty, k);
        if (k >= 1) {
            a.phase = "strike";
            a.t = 0;
        }
    } else if (a.phase === "strike") {
        if (!a.hit && a.t >= (a.impact ?? IMPACT)) {
            a.hit = true;
            landHit(b, u);
        }
        while (a.extra && a.extra.length && a.t >= a.extra[0]) {
            a.extra.shift();
            finaleHit(b, u, a.def, a.hitIdx++);
        } // later waves of a finale
        if (a.t >= (a.dur ?? STRIKE)) {
            a.phase = "back";
            a.t = 0;
            a.fromX = u.x;
            a.fromY = u.y;
        }
    } else if (a.phase === "back") {
        const k = Math.min(1, a.t / (a.ult ? ULT_BACK : BACK));
        u.x = lerp(a.fromX, u.hx, k);
        u.y = lerp(a.fromY, u.hy, k);
        if (k >= 1) u.act = null;
    }
}

/** Which sprite pose a unit should show right now. */
export function poseOf(u, time) {
    if (u.dead) return "hurt";
    const a = u.act;
    if (a?.phase === "charge") return "wind"; // arms raised while the aura builds
    if (a?.ult && a.phase === "back" && Math.abs(u.x - u.hx) < 1)
        return "strike"; // cast from the spot, then settle
    if (a?.phase === "dash" || a?.phase === "back")
        return Math.floor(a.t / 90) % 2 ? "run1" : "run0";
    if (a?.phase === "strike")
        return a.t < (a.impact ?? IMPACT) ? "wind" : "strike";
    if (u.hitT > 0) return "hurt";
    return Math.floor(time / 450) % 2 ? "idle1" : "idle0";
}

/** Small hop while moving back (in % of stage height). */
export function hopOf(u) {
    const a = u.act;
    if (a?.ult) {
        // special skill: rise during the charge, hover through the cast, drift back down
        const rise = a.def?.type === "finale" ? FINALE_RISE : ULT_RISE;
        if (a.phase === "charge")
            return -rise * Math.min(1, a.t / (a.charge ?? 450));
        if (a.phase === "back")
            return -rise * (1 - Math.min(1, a.t / ULT_BACK));
        return -rise;
    }
    if (a?.phase === "back")
        return -Math.sin(Math.min(1, a.t / BACK) * Math.PI) * 4;
    return 0;
}

function nextWave(b, cleared) {
    b.heroes.forEach((h) => {
        h.act = null;
        h.x = h.hx;
        h.y = h.hy;
        h.ultQueued = false;
        h.buffs = {};
    }); // buffs end with the wave
    if (cleared) {
        b.wave += 1;
        b.heroes.forEach((h) => {
            if (h.dead) {
                h.dead = false;
                h.hp = Math.round(h.maxHp * 0.3);
            } else h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.25));
        });
    } else {
        b.heroes.forEach((h) => {
            h.dead = false;
            h.hp = h.maxHp;
            h.sp = [0, 0, 0];
        });
    }
    spawnWave(b);
    b.events.push({
        type: "waveStart",
        wave: b.wave,
        boss: isBossWave(b.wave),
        foes: b.enemies.map((x) => x.key),
    });
}

/** Advance the battle by dt milliseconds (already multiplied by game speed). */
export function step(b, dt) {
    b.time += dt;
    if (b.phase === "fight") {
        const liveHeroes = alive(b.heroes);
        // while a finale plays, time stands still for everyone except the hero who is casting it
        const frozen = b.heroes.some(
            (h) => !h.dead && h.act?.def?.type === "finale",
        );
        for (const u of b.heroes) {
            if (frozen && u.act?.def?.type !== "finale") continue;
            updateUnit(b, u, dt, alive(b.enemies));
            if (autoSkill(b) && !u.dead) {
                const k = readySlot(u);
                const d = k >= 0 ? skillDef(u.hero, k) : null;
                const running =
                    d &&
                    d.type === "buff" &&
                    u.buffs[d.stat] &&
                    u.buffs[d.stat].t > d.dur * 0.4; // auto play does not recast a buff that is still running
                if (k >= 0 && !running) castUlt(b, u.id, k);
            }
        }
        if (!frozen)
            for (const e of b.enemies)
                updateUnit(
                    b,
                    e,
                    dt,
                    liveHeroes.filter((h) => !h.dead),
                );

        const anyActing = b.heroes.some((h) => h.act);
        if (!alive(b.enemies).length && !anyActing) {
            const boss = isBossWave(b.wave);
            b.phase = "clear";
            b.phaseT = boss ? 2600 : 1400; // boss wins get a longer victory scene
            b.events.push({ type: "waveClear", wave: b.wave, boss, gems: 0 });
            if (boss || Math.random() < CHEST_CHANCE)
                b.events.push({
                    type: "chest",
                    gems: Math.round(
                        rollChest() * CFG.GEM_MULT * (b.mult ? b.mult.gems : 1),
                    ),
                    boss,
                });
        } else if (!alive(b.heroes).length) {
            b.phase = "fail";
            b.phaseT = 2200;
            b.events.push({ type: "waveFail", wave: b.wave });
        }
    } else if (b.phase === "hold" || b.phase === "defeated") {
        // waiting for the player: NEXT WAVE button (hold) or REVIVE / RESTART choice (defeated)
        [...b.heroes, ...b.enemies].forEach((u) => updateUnit(b, u, dt, []));
        if (b.phase === "hold" && autoNext(b)) nextWave(b, true);
    } else {
        [...b.heroes, ...b.enemies].forEach((u) => updateUnit(b, u, dt, []));
        b.phaseT -= dt;
        if (b.phaseT <= 0) {
            if (b.phase === "clear") {
                if (autoNext(b)) nextWave(b, true);
                else b.phase = "hold";
            } else b.phase = "defeated";
        }
    }
    return b;
}

/** Player pressed NEXT WAVE (only does something while the battle is holding after a clear). */
export function advanceWave(b) {
    if (b.phase === "hold") nextWave(b, true);
}
/** Player paid to revive: the same wave starts again with every hero at full HP. */
export function reviveTeam(b) {
    if (b.phase === "defeated") nextWave(b, false);
}
/** True while at least one hero is down in the current wave: the team line-up is locked until the next wave. */
export const hasFallen = (b) => b.heroes.some((h) => h.dead);

/** Helper for the UI: take and clear queued events. */
export function drainEvents(b) {
    const ev = b.events;
    b.events = [];
    return ev;
}
