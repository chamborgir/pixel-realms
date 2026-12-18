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

    // ----- audio (0 - 1): the starting volumes of a new save; players change them in Settings -----
    MUSIC_VOL: num("MUSIC_VOL", 0.5),
    SFX_VOL: num("SFX_VOL", 0.7),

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
    MAX_LEVEL: num("MAX_LEVEL", 100),
    // star upgrades: one entry per upgrade, so 5 entries = heroes go from 1 star up to 6 stars (a shorter list = a lower max)
    STAR_CARDS: json("STAR_CARDS", [3, 5, 10, 15, 20]), // duplicate cards needed for 1>2, 2>3, 3>4 ... stars
    STAR_GOLD: json("STAR_GOLD", [500, 2000, 8000, 30000, 100000]), // gold for the same upgrades (multiplied by the hero's tier, see STAR_GOLD_TIER)
    STAR_GOLD_TIER: num("STAR_GOLD_TIER", 1), // 1 = a SSSR+ hero costs 7x a common one, 0 = same gold for every tier
    LEVEL_COST_BASE: num("LEVEL_COST_BASE", 40), // gold to raise a hero from level 1 to 2
    LEVEL_COST_GROWTH: num("LEVEL_COST_GROWTH", 1.06),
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

    // ----- enemy tiers: every enemy and boss has a rarity C - SSSR+ (badge + stat multipliers). Higher tiers come with the waves and have more skills -----
    ENEMY_TIER_WAVES: num("ENEMY_TIER_WAVES", 15), // the typical tier goes up by one every this many waves (wave 1 = mostly C, wave 90 = mostly SSSR+)
    ENEMY_TIER_SPREAD: num("ENEMY_TIER_SPREAD", 0.7), // bigger = more mix of tiers in one wave, smaller = nearly all the same tier
    ENEMY_TIER_HP: json("ENEMY_TIER_HP", {
        C: 1,
        UC: 1.25,
        R: 1.6,
        SR: 2.1,
        SSR: 2.8,
        SSSR: 3.7,
        "SSSR+": 5,
    }), // HP multiplier of each tier
    ENEMY_TIER_ATK: json("ENEMY_TIER_ATK", {
        C: 1,
        UC: 1.1,
        R: 1.25,
        SR: 1.4,
        SSR: 1.6,
        SSSR: 1.85,
        "SSSR+": 2.2,
    }), // ATK multiplier of each tier
    ENEMY_TIER_REWARD: json("ENEMY_TIER_REWARD", {
        C: 1,
        UC: 1.25,
        R: 1.6,
        SR: 2.1,
        SSR: 2.8,
        SSSR: 3.7,
        "SSSR+": 5,
    }), // gold / gems / XP multiplier of each tier
    ENEMY_TIER_SIZE: json("ENEMY_TIER_SIZE", {
        C: 1,
        UC: 1.04,
        R: 1.08,
        SR: 1.12,
        SSR: 1.18,
        SSSR: 1.24,
        "SSSR+": 1.3,
    }), // body size of each tier
    ENEMY_TIER_SKILLS: json("ENEMY_TIER_SKILLS", {
        C: 0,
        UC: 0,
        R: 1,
        SR: 1,
        SSR: 2,
        SSSR: 2,
        "SSSR+": 3,
    }), // how many skills a regular enemy of the tier has
    BOSS_TIERS: json("BOSS_TIERS", [
        "SR",
        "SR",
        "SSR",
        "SSR",
        "SSSR",
        "SSSR",
        "SSSR+",
    ]), // the tier of the boss of world 1, 2, 3...
    ENEMY_TIER_BOSS_SHARE: num("ENEMY_TIER_BOSS_SHARE", 0.3), // bosses already have big stats, so they only get this share of their tier's multipliers

    // ----- rebirth: when the team reaches the power target the player may reset for permanent reward bonuses -----
    REBIRTH_POWER_BASE: num("REBIRTH_POWER_BASE", 12000), // team power needed for the 1st rebirth
    REBIRTH_POWER_STEP: num("REBIRTH_POWER_STEP", 0.2), // power target = BASE x (1 + rebirths x STEP) ^ EXP: it keeps rising forever, but slowly (no wall like x1.3 per rebirth)
    REBIRTH_POWER_EXP: num("REBIRTH_POWER_EXP", 1.5),
    REBIRTH_POWER_BONUS: num("REBIRTH_POWER_BONUS", 0.02), // every rebirth also gives all heroes this much extra ATK and HP (0.02 = +2%), so the team keeps up with the target. 0 = off
    REBIRTH_MAX: num("REBIRTH_MAX", 0), // 0 = no limit (infinite rebirths)
    REBIRTH_GOLD_BONUS: num("REBIRTH_GOLD_BONUS", 0.25), // +25% gold per rebirth (adds up: rebirth 3 = x1.75)
    REBIRTH_GEM_BONUS: num("REBIRTH_GEM_BONUS", 0.05),
    REBIRTH_XP_BONUS: num("REBIRTH_XP_BONUS", 0.25),

    // ----- equipment: stat sizes, drops, stars and selling -----
    ITEM_STAT_MULT: num("ITEM_STAT_MULT", 1), // 2 = every item gives twice the bonus
    ITEM_MAX_LEVEL: num("ITEM_MAX_LEVEL", 50), // items level up with gold (no more star ups with duplicates)
    ITEM_LEVEL_BONUS: num("ITEM_LEVEL_BONUS", 0.02), // every item level adds this share of the item's bonus (0.02 = +2% per level, so level 50 = almost double)
    ITEM_LEVEL_COST_MULT: num("ITEM_LEVEL_COST_MULT", 1.5), // an item level costs this many times a hero level (1.5 = 50% more), scaled by the item's bonuses
    ITEM_SELL_PCT: num("ITEM_SELL_PCT", 0.5), // selling gives back this share of what you paid for the item and of the gold you put into its levels    ITEM_DROP_WAVE: num("ITEM_DROP_WAVE", 0.2), // chance that clearing a normal wave drops an item (0 - 1)
    ITEM_DROP_BOSS: num("ITEM_DROP_BOSS", 1), // items a boss wave can drop (each one is rolled separately)
    ITEM_DROP_BOSS_CHANCE: num("ITEM_DROP_BOSS_CHANCE", 0.5), // chance of every boss item to really drop (0.5 = 50 / 50)_BOSS: num("ITEM_DROP_BOSS", 2), // items dropped by a boss wave
    ITEM_DROP_WEIGHTS: json("ITEM_DROP_WEIGHTS", {
        C: 40,
        UC: 30,
        R: 18,
        SR: 8,
        SSR: 3,
        SSSR: 0.9,
        "SSSR+": 0.1,
    }), // odds of each tier
    ITEM_TIER_WAVES: num("ITEM_TIER_WAVES", 10), // every this many waves one more tier can drop (wave 1 = C, UC ...)
    ITEM_SELL_GOLD: num("ITEM_SELL_GOLD", 20), // gold from selling an item (x the item's tier)
    ITEM_CAP_DEF: num("ITEM_CAP_DEF", 50), // most damage reduction gear can give (%)
    ITEM_CAP_CRIT: num("ITEM_CAP_CRIT", 60), // most extra crit chance gear can give (%, on top of the base 15%)
    ITEM_CAP_SPD: num("ITEM_CAP_SPD", 60), // most attack speed gear can give (%)

    // ----- item shop: boss drops and the shop both roll tiers from ITEM_ODDS (weights, they need not add up to 100) -----
    ITEM_ODDS: json("ITEM_ODDS", {
        C: 30,
        UC: 25,
        R: 20,
        SR: 15,
        SSR: 7.5,
        SSSR: 2,
        "SSSR+": 0.5,
    }),
    SHOP_MINUTES: num("SHOP_MINUTES", 5), // the stock refreshes by itself this often (kept by timestamp, so it also runs while the game is closed)
    SHOP_SIZE: num("SHOP_SIZE", 6), // items per stock
    SHOP_PITY: num("SHOP_PITY", 50), // every this many refreshes without a SSSR+ item, the next stock holds one
    SHOP_REFRESH_MIN: num("SHOP_REFRESH_MIN", 500),
    SHOP_REFRESH_START: num("SHOP_REFRESH_START", 1000),
    SHOP_REFRESH_GROW: num("SHOP_REFRESH_GROW", 0.125),
    SHOP_REFRESH_MAX: num("SHOP_REFRESH_MAX", 2500),
    SHOP_REFRESH_STEP: num("SHOP_REFRESH_STEP", 0.25),
    SHOP_REFRESH_ROUND: num("SHOP_REFRESH_ROUND", 50),
    ITEM_PRICE: json("ITEM_PRICE", {
        C: ["gold", 500],
        UC: ["gold", 1500],
        R: ["gold", 5000],
        SR: ["gems", 200],
        SSR: ["gems", 600],
        SSSR: ["gems", 2000],
        "SSSR+": ["gems", 6000],
    }), // [currency, price] of a tier
    ITEM_STAT_VALUE: json("ITEM_STAT_VALUE", {
        atk: 1,
        hp: 0.7,
        def: 1.8,
        crit: 1.5,
        spd: 1.5,
    }), // how much 1% of each bonus is worth in the shop: the price follows the item's bonuses (a 4% ATK sword is the base price)
    REVIVE_PCT: num("REVIVE_PCT", 0.2), // share of your gems a revive costs
    REVIVE_MIN: num("REVIVE_MIN", 10),
};
