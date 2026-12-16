// Every number you may want to tweak (rewards, costs, odds, enemy strength...) is read from the .env file.
// Vite only exposes variables that start with VITE_, and only reads .env when the dev server STARTS, so restart
// `npm run dev` after editing it. A missing / broken value falls back to the default written here.
// NOTE: VITE_ values are baked into the browser bundle, so this is for game balance only, never for secrets.
const ENV = (typeof import.meta !== "undefined" && import.meta.env) || {}; // import.meta.env does not exist in the node test scripts

export const num = (name, def) => {
    const raw = ENV[`VITE_${name}`];
    if (raw === undefined || String(raw).trim() === "") return def;
    const v = Number(raw);
    return Number.isFinite(v) ? v : def;
};
// JSON values: odds tables like {"C":40,"UC":35} or the chest list [[10,55],[30,30]]
export const json = (name, def) => {
    const raw = ENV[`VITE_${name}`];
    if (raw === undefined || String(raw).trim() === "") return def;
    try {
        return JSON.parse(raw);
    } catch {
        console.warn(`VITE_${name} is not valid JSON, using the default`);
        return def;
    }
};

export const CFG = {
    // ----- new player -----
    START_GEMS: num("START_GEMS", 0),
    START_GOLD: num("START_GOLD", 0),
    FREE_PULLS: num("FREE_PULLS", 3),

    // ----- rewards (the *_MULT values multiply everything: 10 = ten times the rewards) -----
    GEMS_PER_KILL: num("GEMS_PER_KILL", 1),
    GEMS_PER_BOSS: num("GEMS_PER_BOSS", 25),
    GOLD_BASE: num("GOLD_BASE", 5), // gold of a wave 1 enemy
    GOLD_GROWTH: num("GOLD_GROWTH", 1.09), // gold grows by this factor every wave
    GOLD_BOSS_MULT: num("GOLD_BOSS_MULT", 8),
    XP_BASE: num("XP_BASE", 5), // an enemy gives XP_BASE + wave xp
    XP_BOSS: num("XP_BOSS", 50),
    GEM_MULT: num("GEM_MULT", 1),
    GOLD_MULT: num("GOLD_MULT", 1),
    XP_MULT: num("XP_MULT", 1),
    CHEST_CHANCE: num("CHEST_CHANCE", 0.08), // 0 - 1, boss waves always drop one
    CHEST_TABLE: json("CHEST_TABLE", [
        [10, 55],
        [30, 30],
        [50, 12],
        [100, 3],
    ]), // [gems, weight]

    // ----- summon: costs, rules and odds -----
    COST_NORMAL_1: num("COST_NORMAL_1", 100),
    COST_NORMAL_10: num("COST_NORMAL_10", 900),
    COST_ULTRA_1: num("COST_ULTRA_1", 200),
    COST_ULTRA_10: num("COST_ULTRA_10", 1800),
    COST_SUPER_1: num("COST_SUPER_1", 600),
    COST_SUPER_10: num("COST_SUPER_10", 5400),
    GUARANTEE_EVERY: num("GUARANTEE_EVERY", 10),
    PITY_SSR: num("PITY_SSR", 50),
    PITY_SSSR: num("PITY_SSSR", 200),
    ODDS_NORMAL_SLOTS: json("ODDS_NORMAL_SLOTS", {
        C: 40,
        UC: 35,
        R: 20,
        SR: 5,
    }),
    ODDS_NORMAL_GUARANTEE: json("ODDS_NORMAL_GUARANTEE", { SR: 96, SSR: 4 }),
    ODDS_ULTRA_SLOTS: json("ODDS_ULTRA_SLOTS", {
        R: 62,
        SR: 25,
        SSR: 10,
        SSSR: 2.5,
        "SSSR+": 0.05,
    }),
    ODDS_ULTRA_GUARANTEE: json("ODDS_ULTRA_GUARANTEE", {
        SSR: 96.5,
        SSSR: 3.4,
        "SSSR+": 0.1,
    }),
    ODDS_SUPER_SLOTS: json("ODDS_SUPER_SLOTS", {
        R: 40,
        SR: 43,
        SSR: 15,
        SSSR: 1.5,
        "SSSR+": 0.5,
    }),
    ODDS_SUPER_GUARANTEE: json("ODDS_SUPER_GUARANTEE", {
        SSSR: 98,
        "SSSR+": 2,
    }),

    // ----- progression -----
    MAX_LEVEL: num("MAX_LEVEL", 50),
    MAX_STARS: num("MAX_STARS", 5),
    CARDS_PER_STAR: num("CARDS_PER_STAR", 3),
    LEVEL_COST_BASE: num("LEVEL_COST_BASE", 40), // gold to raise a hero from level 1 to 2
    LEVEL_COST_GROWTH: num("LEVEL_COST_GROWTH", 1.12),
    DUP_GOLD_MULT: num("DUP_GOLD_MULT", 1), // gold from duplicates of a 5-star hero
    XP_CURVE_BASE: num("XP_CURVE_BASE", 100), // account XP needed for level 2
    XP_CURVE_GROWTH: num("XP_CURVE_GROWTH", 1.3),

    // ----- combat -----
    HERO_HP_MULT: num("HERO_HP_MULT", 1), // 100 = heroes with 100x health
    HERO_ATK_MULT: num("HERO_ATK_MULT", 1), // 100 = heroes hit 100x harder
    ENEMY_HP_BASE: num("ENEMY_HP_BASE", 70),
    ENEMY_HP_GROWTH: num("ENEMY_HP_GROWTH", 1.17),
    ENEMY_ATK_BASE: num("ENEMY_ATK_BASE", 7),
    ENEMY_ATK_GROWTH: num("ENEMY_ATK_GROWTH", 1.11),
    ENEMY_HP_MULT: num("ENEMY_HP_MULT", 1),
    ENEMY_ATK_MULT: num("ENEMY_ATK_MULT", 1),
    BOSS_HP_MULT: num("BOSS_HP_MULT", 12),
    BOSS_ATK_MULT: num("BOSS_ATK_MULT", 2.5),
    // ----- enemy tiers: GRUNT (normal), ELITE (1 skill), CHAMPION (2 skills); bosses have 3 skills + enrage -----
    ELITE_START_WAVE: num("ELITE_START_WAVE", 4),
    ELITE_MAX_CHANCE: num("ELITE_MAX_CHANCE", 0.5),
    CHAMP_START_WAVE: num("CHAMP_START_WAVE", 15),
    CHAMP_MAX_CHANCE: num("CHAMP_MAX_CHANCE", 0.35),
    ELITE_HP_MULT: num("ELITE_HP_MULT", 2),
    ELITE_ATK_MULT: num("ELITE_ATK_MULT", 1.4),
    ELITE_REWARD_MULT: num("ELITE_REWARD_MULT", 2),
    CHAMP_HP_MULT: num("CHAMP_HP_MULT", 3.5),
    CHAMP_ATK_MULT: num("CHAMP_ATK_MULT", 1.8),
    CHAMP_REWARD_MULT: num("CHAMP_REWARD_MULT", 3.5),
    ENEMY_SKILL_DMG_MULT: num("ENEMY_SKILL_DMG_MULT", 1), // 0.5 = enemy skills hit half as hard

    REVIVE_PCT: num("REVIVE_PCT", 0.2), // share of your gems a revive costs
    REVIVE_MIN: num("REVIVE_MIN", 10),

    MUSIC_VOL: num("MUSIC_VOL", 0.5),
    SFX_VOL: num("SFX_VOL", 0.7),
};
