import { GENERATED } from "./roster.js";
import { CFG } from "./config.js";
import { balanceUlt, balanceSpd } from "./balance.js";
// Original heroes in three fighting styles. All names and designs are original.
export const FACTIONS = {
    ninja: { name: "Shinobi Clan", color: "#ff8a3d", proj: "shuriken" },
    legion: { name: "Wall Legion", color: "#7fb069", proj: "slash" },
    ki: { name: "Ki Masters", color: "#ffd23f", proj: "orb" },
};

// Seven rarity tiers, weakest to strongest. Everything that depends on rarity lives in this one table:
//   rate  chance per pull          mult  base stat multiplier (a tier is ~1.4x the tier below at level 1, 1 star)
//   lvl   stat growth per level    star  stat bonus per extra star (5 stars ~ the next tier's 1 star)
//   dup   gold for a duplicate of a 5-star hero            ult   special-skill damage multiplier
//   cls   css-safe class name       SSSR+ uses the animated rainbow colour (--rainbow, see styles.css)
export const TIERS = ["C", "UC", "R", "SR", "SSR", "SSSR", "SSSR+"];
export const RARITY = {
    C: {
        name: "Common",
        color: "#e6e6f0",
        rate: 0.381,
        mult: 1.0,
        lvl: 0.08,
        star: 0.08,
        dup: 50,
        ult: 0.8,
        cls: "C",
    },
    UC: {
        name: "Uncommon",
        color: "#6fdc6f",
        rate: 0.28,
        mult: 1.4,
        lvl: 0.09,
        star: 0.09,
        dup: 100,
        ult: 0.9,
        cls: "UC",
    },
    R: {
        name: "Rare",
        color: "#5b9bff",
        rate: 0.182,
        mult: 1.9,
        lvl: 0.1,
        star: 0.09,
        dup: 200,
        ult: 1.0,
        cls: "R",
    },
    SR: {
        name: "Super Rare",
        color: "#c77dff",
        rate: 0.1,
        mult: 2.6,
        lvl: 0.12,
        star: 0.1,
        dup: 600,
        ult: 1.1,
        cls: "SR",
    },
    SSR: {
        name: "Special SR",
        color: "#ffd23f",
        rate: 0.045,
        mult: 3.6,
        lvl: 0.14,
        star: 0.11,
        dup: 2000,
        ult: 1.25,
        cls: "SSR",
    },
    SSSR: {
        name: "Triple SR",
        color: "#d62839",
        rate: 0.01,
        mult: 5.0,
        lvl: 0.16,
        star: 0.12,
        dup: 6000,
        ult: 1.4,
        cls: "SSSR",
    },
    "SSSR+": {
        name: "Mythic",
        color: "var(--rainbow)",
        rate: 0.002,
        mult: 7.0,
        lvl: 0.18,
        star: 0.14,
        dup: 20000,
        ult: 1.6,
        cls: "SSSRP",
        glow: true,
        rainbow: true,
    },
};
export const tierIndex = (r) => TIERS.indexOf(r);
export const STYLE_OF = {
    C: "basic",
    UC: "basic",
    R: "basic",
    SR: "improved",
    SSR: "improved",
    SSSR: "best",
    "SSSR+": "best",
};
// How many heroes each faction gets per tier (47 per faction, 141 in total)
export const ROSTER_PLAN = {
    "SSSR+": 1,
    SSSR: 3,
    SSR: 5,
    SR: 8,
    R: 10,
    UC: 10,
    C: 10,
};

// Fighting roles decide how a tier's stat budget is split: tanks soak, furies hit hard and fast.
const ROLE = {
    tank: { hp: 1.3, atk: 0.85, spd: 1150 },
    bal: { hp: 1, atk: 1, spd: 1000 },
    fury: { hp: 0.8, atk: 1.2, spd: 880 },
};
const BASE_HP = 160,
    BASE_ATK = 12; // a Common "bal" hero at level 1, 1 star
export function statsFor(rarity, role = "bal") {
    const t = RARITY[rarity],
        r = ROLE[role];
    return {
        hp: Math.round(BASE_HP * t.mult * r.hp),
        atk: Math.round(BASE_ATK * t.mult * r.atk),
        spd: r.spd,
    };
}
// look.pal keys: H hair, h hair shade, C cloth, c cloth shade, A accent,
// P pants, B boots, W weapon, G metal, K cloak, E eyes (optional)
export const RAW_HEROES = [
    {
        id: "kaze",
        role: "fury",
        title: "Storm Ninja",
        alias: "Kaze",
        faction: "ninja",
        rarity: "SSR",
        hp: 420,
        atk: 46,
        spd: 900,
        ult: { name: "Tempest Shuriken", type: "aoe", mult: 7 },
        look: {
            head: "spiky",
            band: true,
            weapon: "kunai",
            pal: {
                H: "#3fd0c9",
                h: "#23928e",
                C: "#4b3a8c",
                c: "#33276a",
                A: "#9aa3b5",
                P: "#2a2245",
                B: "#1d1830",
                W: "#dfe7f2",
                G: "#c9d2e0",
            },
        },
    },
    {
        id: "hotaru",
        role: "bal",
        title: "Firefly Kunoichi",
        alias: "Hotaru",
        faction: "ninja",
        rarity: "SR",
        hp: 360,
        atk: 32,
        spd: 850,
        ult: { name: "Lantern Swarm", type: "heal", mult: 3 },
        look: {
            head: "bun",
            band: true,
            weapon: "kunai",
            pal: {
                H: "#c3a6ff",
                h: "#8f6fd6",
                C: "#3f8f5a",
                c: "#2c6a42",
                A: "#f6e27a",
                P: "#24402f",
                B: "#1a2a20",
                W: "#dfe7f2",
                G: "#c9d2e0",
            },
        },
    },
    {
        id: "gen",
        role: "bal",
        title: "Shadow Puppeteer",
        alias: "Gen",
        faction: "ninja",
        rarity: "R",
        hp: 300,
        atk: 24,
        spd: 1000,
        ult: { name: "Shadow Bind", type: "single", mult: 9 },
        look: {
            head: "hood",
            weapon: "kunai",
            pal: {
                H: "#2b2d42",
                h: "#1a1b2b",
                C: "#3d405b",
                c: "#2a2c40",
                A: "#8d99ae",
                P: "#22233a",
                B: "#15161f",
                W: "#dfe7f2",
                G: "#9aa3b5",
                E: "#ff3b3b",
            },
        },
    },
    {
        id: "rook",
        role: "fury",
        title: "Wire Blade Scout",
        alias: "Rook",
        faction: "legion",
        rarity: "SSR",
        hp: 400,
        atk: 52,
        spd: 800,
        ult: { name: "Spiral Cut", type: "single", mult: 16 },
        look: {
            head: "short",
            weapon: "twin",
            cloak: true,
            pal: {
                H: "#4a2c1d",
                h: "#2e1a10",
                C: "#c8a165",
                c: "#9c7a45",
                A: "#5b4636",
                P: "#e8e0d0",
                B: "#5b3a24",
                W: "#e9f1f7",
                G: "#7c8794",
                K: "#2f6b3f",
            },
        },
    },
    {
        id: "vela",
        role: "tank",
        title: "Iron Lancer",
        alias: "Vela",
        faction: "legion",
        rarity: "SR",
        hp: 460,
        atk: 34,
        spd: 1000,
        ult: {
            name: "Iron Banner",
            type: "buff",
            stat: "def",
            pct: 0.2,
            dur: 7000,
        },
        look: {
            head: "pony",
            weapon: "lance",
            cloak: true,
            pal: {
                H: "#f3d36b",
                h: "#c9a43c",
                C: "#8d99ae",
                c: "#5f6b80",
                A: "#c9a43c",
                P: "#e8e0d0",
                B: "#4a3a2a",
                W: "#f1f5f9",
                G: "#ffd23f",
                K: "#2f6b3f",
            },
        },
    },
    {
        id: "brann",
        role: "tank",
        title: "Colossus Breaker",
        alias: "Brann",
        faction: "legion",
        rarity: "R",
        hp: 520,
        atk: 22,
        spd: 1200,
        ult: { name: "Ground Breaker", type: "aoe", mult: 4 },
        look: {
            head: "mohawk",
            weapon: "hammer",
            cloak: true,
            pal: {
                H: "#e07a2f",
                h: "#a8541a",
                C: "#c8a165",
                c: "#9c7a45",
                A: "#5b4636",
                P: "#e8e0d0",
                B: "#5b3a24",
                W: "#7c8794",
                G: "#aab4c0",
                K: "#2f6b3f",
            },
        },
    },
    {
        id: "sol",
        role: "fury",
        title: "Sunfist Monk",
        alias: "Sol",
        faction: "ki",
        rarity: "SSR",
        hp: 440,
        atk: 50,
        spd: 850,
        ult: { name: "Solar Barrage", type: "aoe", mult: 8 },
        look: {
            head: "long",
            weapon: "fist",
            aura: "#ffd23f",
            pal: {
                H: "#f4f1de",
                h: "#c9c4a8",
                C: "#c1121f",
                c: "#8a0c16",
                A: "#ffd23f",
                P: "#3a1c1c",
                B: "#22100f",
                W: "#fff",
                G: "#ffd23f",
            },
        },
    },
    {
        id: "nova",
        role: "fury",
        title: "Star Brawler",
        alias: "Nova",
        faction: "ki",
        rarity: "SR",
        hp: 380,
        atk: 36,
        spd: 800,
        ult: { name: "Nova Burst", type: "aoe", mult: 6 },
        look: {
            head: "pony",
            weapon: "fist",
            aura: "#5ce1e6",
            pal: {
                H: "#ff70a6",
                h: "#d14b80",
                C: "#22223b",
                c: "#14142a",
                A: "#5ce1e6",
                P: "#22223b",
                B: "#0f0f1f",
                W: "#fff",
                G: "#5ce1e6",
            },
        },
    },
    {
        id: "pip",
        role: "bal",
        title: "Bamboo Monk",
        alias: "Pip",
        faction: "ki",
        rarity: "R",
        hp: 340,
        atk: 20,
        spd: 950,
        ult: { name: "Bamboo Bloom", type: "heal", mult: 2 },
        look: {
            head: "short",
            weapon: "staff",
            pal: {
                H: "#6a994e",
                h: "#467034",
                C: "#f4a259",
                c: "#c77c35",
                A: "#8c5a2b",
                P: "#5a3d22",
                B: "#3a2716",
                W: "#a7c957",
                G: "#8c5a2b",
            },
        },
    },
];

// ---------- worlds ----------
// A new world every 10 waves (the 10th wave of each world is its boss). After the last world the cycle starts again,
// with the monsters keeping their growing stats. The look of each world is drawn in bg.js (same order).
export const WORLD_COUNT = 10;
export const worldOf = (wave) =>
    Math.floor((Math.max(1, wave) - 1) / 10) % WORLD_COUNT;
// 0 Ember Village, 1 Great Wall, 2 Sky Arena, 3 Frozen Peaks, 4 Haunted Marsh, 5 Crimson Dunes, 6 Volcano Core

// grid = body type (slime / oni / giant / wolf / wisp / samurai), worlds = where it can appear, pal = colours
export const ENEMIES = {
    gloop: {
        name: "Gloop",
        grid: "slime",
        worlds: [0, 1, 2],
        pal: { G: "#6fdc6f", g: "#3e9b45", Y: "#fff" },
    },
    oni: {
        name: "Rogue Oni",
        grid: "oni",
        worlds: [0, 1, 6],
        pal: {
            G: "#e2483d",
            g: "#a32c25",
            Y: "#ffe066",
            W: "#f4f1de",
            C: "#3b2a4a",
        },
    },
    giant: {
        name: "Stone Giant",
        grid: "giant",
        worlds: [0, 1, 2],
        pal: { G: "#9a8f80", g: "#6e6558", Y: "#ff7b2e" },
    },
    ashigaru: {
        name: "Wall Guard",
        grid: "samurai",
        worlds: [1, 2],
        pal: {
            G: "#5d6f8f",
            g: "#34425e",
            Y: "#ffd23f",
            W: "#dfe6ee",
            C: "#8c2f39",
        },
    },
    emberwisp: {
        name: "Ember Wisp",
        grid: "wisp",
        worlds: [0, 6],
        pal: { G: "#ff8a3d", g: "#c23b1e", Y: "#fff1a8" },
    },
    skywisp: {
        name: "Gale Wisp",
        grid: "wisp",
        worlds: [2],
        pal: { G: "#9fd8ff", g: "#4f8fd6", Y: "#ffffff" },
    },

    frostgloop: {
        name: "Frost Gloop",
        grid: "slime",
        worlds: [3],
        pal: { G: "#a8e6ff", g: "#5aa6d6", Y: "#2b4a7a" },
    },
    snowhound: {
        name: "Snow Hound",
        grid: "wolf",
        worlds: [3],
        pal: {
            G: "#e8f2fa",
            g: "#9db8d0",
            Y: "#3fb4ff",
            W: "#ffffff",
            C: "#5f7f9f",
        },
    },
    icewisp: {
        name: "Frost Wisp",
        grid: "wisp",
        worlds: [3],
        pal: { G: "#c8f0ff", g: "#5cb8e6", Y: "#ffffff" },
    },
    iceknight: {
        name: "Ice Knight",
        grid: "samurai",
        worlds: [3],
        pal: {
            G: "#9ec7e8",
            g: "#5a85b0",
            Y: "#7df9ff",
            W: "#e6fbff",
            C: "#2f4f7a",
        },
    },
    icegiant: {
        name: "Ice Giant",
        grid: "giant",
        worlds: [3],
        pal: { G: "#8fc3e8", g: "#5084b0", Y: "#e8ffff" },
    },

    boggloop: {
        name: "Bog Gloop",
        grid: "slime",
        worlds: [4],
        pal: { G: "#7a9a3a", g: "#4a6322", Y: "#e8ff7a" },
    },
    shadowwolf: {
        name: "Shadow Wolf",
        grid: "wolf",
        worlds: [4],
        pal: {
            G: "#4a3a66",
            g: "#2a2040",
            Y: "#c46bff",
            W: "#d9c9ff",
            C: "#1a1228",
        },
    },
    marshwisp: {
        name: "Bog Wisp",
        grid: "wisp",
        worlds: [4],
        pal: { G: "#7dff9a", g: "#2e9a58", Y: "#eaffd0" },
    },
    bogtroll: {
        name: "Bog Troll",
        grid: "giant",
        worlds: [4],
        pal: { G: "#6d8a4a", g: "#44582c", Y: "#ffe14d" },
    },
    ghoul: {
        name: "Marsh Ghoul",
        grid: "oni",
        worlds: [4],
        pal: {
            G: "#7fa88a",
            g: "#4c6e58",
            Y: "#ff5a5a",
            W: "#e9e2c8",
            C: "#2b2f3a",
        },
    },

    sandgloop: {
        name: "Sand Gloop",
        grid: "slime",
        worlds: [5],
        pal: { G: "#e8c070", g: "#b08a3a", Y: "#6b2f1a" },
    },
    jackal: {
        name: "Dune Jackal",
        grid: "wolf",
        worlds: [5],
        pal: {
            G: "#d9a35a",
            g: "#9a6a30",
            Y: "#ff3b3b",
            W: "#fff0c8",
            C: "#6b3f1a",
        },
    },
    raider: {
        name: "Dune Raider",
        grid: "samurai",
        worlds: [5],
        pal: {
            G: "#c98a4a",
            g: "#8a5a2a",
            Y: "#ffef7a",
            W: "#f2e6c8",
            C: "#7a1f1f",
        },
    },
    sandgiant: {
        name: "Sand Colossus",
        grid: "giant",
        worlds: [5],
        pal: { G: "#d6b27a", g: "#9a7a48", Y: "#ff5a2e" },
    },
    sunwisp: {
        name: "Sun Wisp",
        grid: "wisp",
        worlds: [5],
        pal: { G: "#ffe27a", g: "#e09a2a", Y: "#ffffff" },
    },

    magmagloop: {
        name: "Magma Gloop",
        grid: "slime",
        worlds: [6],
        pal: { G: "#ff6a2e", g: "#b0300f", Y: "#ffe066" },
    },
    hellhound: {
        name: "Hell Hound",
        grid: "wolf",
        worlds: [6],
        pal: {
            G: "#3a2a2a",
            g: "#1e1414",
            Y: "#ff7a1e",
            W: "#ffcf8a",
            C: "#ff4b1f",
        },
    },
    lavagiant: {
        name: "Lava Giant",
        grid: "giant",
        worlds: [6],
        pal: { G: "#6a3a2e", g: "#3e211a", Y: "#ffb02e" },
    },
    hellblade: {
        name: "Hell Blade",
        grid: "samurai",
        worlds: [6],
        pal: {
            G: "#7a2630",
            g: "#44121a",
            Y: "#ff9a3d",
            W: "#ffd9a0",
            C: "#1a0f12",
        },
    },
    // ----- world 8: Crystal Caverns (waves 71 - 80) -----
    crystalgloop: {
        name: "Crystal Gloop",
        grid: "slime",
        worlds: [7],
        pal: { G: "#d58bff", g: "#8a3fc8", Y: "#ffffff" },
    },
    geodegolem: {
        name: "Geode Golem",
        grid: "giant",
        worlds: [7],
        pal: { G: "#7a6a9a", g: "#4a3e68", Y: "#7dffea" },
    },
    cavestalker: {
        name: "Cave Stalker",
        grid: "wolf",
        worlds: [7],
        pal: {
            G: "#5c4d7a",
            g: "#362d4f",
            Y: "#7dffea",
            W: "#e0d4ff",
            C: "#241c38",
        },
    },
    gemwisp: {
        name: "Gem Wisp",
        grid: "wisp",
        worlds: [7],
        pal: { G: "#7dffea", g: "#2ec2b0", Y: "#ffffff" },
    },
    crystalguard: {
        name: "Crystal Guard",
        grid: "samurai",
        worlds: [7],
        pal: {
            G: "#9aa6d8",
            g: "#5a64a0",
            Y: "#ff7de9",
            W: "#f0f4ff",
            C: "#3a2f66",
        },
    },

    // ----- world 9: Sunken Abyss (waves 81 - 90) -----
    tidejelly: {
        name: "Tide Jelly",
        grid: "slime",
        worlds: [8],
        pal: { G: "#5cd6ff", g: "#2a8ab8", Y: "#0b2a4a" },
    },
    anglerhound: {
        name: "Angler Hound",
        grid: "wolf",
        worlds: [8],
        pal: {
            G: "#1f4a7a",
            g: "#0e2848",
            Y: "#7dffb0",
            W: "#bfe8ff",
            C: "#0a1a30",
        },
    },
    drownedknight: {
        name: "Drowned Knight",
        grid: "samurai",
        worlds: [8],
        pal: {
            G: "#3d7f92",
            g: "#1f4a5a",
            Y: "#c8fff0",
            W: "#d8f4f0",
            C: "#16303c",
        },
    },
    reefbrute: {
        name: "Reef Brute",
        grid: "giant",
        worlds: [8],
        pal: { G: "#c96a4a", g: "#7a3a2a", Y: "#ffe14d" },
    },
    lanternwisp: {
        name: "Lantern Wisp",
        grid: "wisp",
        worlds: [8],
        pal: { G: "#4affd8", g: "#16907c", Y: "#e8fff8" },
    },
    drownedoni: {
        name: "Drowned Oni",
        grid: "oni",
        worlds: [8],
        pal: {
            G: "#2f8a8a",
            g: "#1a5656",
            Y: "#ffe066",
            W: "#d8f4f0",
            C: "#0f2a35",
        },
    },

    // ----- world 10: Void Citadel (waves 91 - 100) -----
    voidgloop: {
        name: "Void Gloop",
        grid: "slime",
        worlds: [9],
        pal: { G: "#3a2a6a", g: "#1a1038", Y: "#ff5ad1" },
    },
    riftstalker: {
        name: "Rift Stalker",
        grid: "wolf",
        worlds: [9],
        pal: {
            G: "#2a1f4a",
            g: "#120c26",
            Y: "#ff5ad1",
            W: "#e8c8ff",
            C: "#5a2a8a",
        },
    },
    voidknight: {
        name: "Void Knight",
        grid: "samurai",
        worlds: [9],
        pal: {
            G: "#3b3366",
            g: "#1c1838",
            Y: "#ff5ad1",
            W: "#d8d0ff",
            C: "#0e0a20",
        },
    },
    titanhusk: {
        name: "Titan Husk",
        grid: "giant",
        worlds: [9],
        pal: { G: "#4a4466", g: "#26223c", Y: "#b86bff" },
    },
    starwisp: {
        name: "Star Wisp",
        grid: "wisp",
        worlds: [9],
        pal: { G: "#fff4c9", g: "#e0b84a", Y: "#ffffff" },
    },
    voidoni: {
        name: "Void Oni",
        grid: "oni",
        worlds: [9],
        pal: {
            G: "#6a2a9a",
            g: "#381058",
            Y: "#ff5ad1",
            W: "#f0e0ff",
            C: "#120820",
        },
    },
};

// every world has its own boss, in world order
export const BOSSES = [
    {
        name: "Oni Warlord",
        grid: "oni",
        pal: {
            G: "#7b2cbf",
            g: "#4a1a75",
            Y: "#ff3b3b",
            W: "#ffd23f",
            C: "#1a1020",
            crown: true,
        },
    },
    {
        name: "Wall Colossus",
        grid: "giant",
        pal: { G: "#c96f4a", g: "#8e4630", Y: "#fff36b", crown: true },
    },
    {
        name: "King Gloop",
        grid: "slime",
        pal: { G: "#5ce1e6", g: "#2a9aa0", Y: "#ff3b3b", crown: true },
    },
    {
        name: "Frost Fang",
        grid: "wolf",
        pal: {
            G: "#cfe8fb",
            g: "#7fa6c8",
            Y: "#2fd0ff",
            W: "#ffffff",
            C: "#3f5f88",
            crown: true,
        },
    },
    {
        name: "Phantom Lord",
        grid: "wisp",
        pal: { G: "#a56bff", g: "#4a2a8a", Y: "#fff0ff", crown: true },
    },
    {
        name: "Sand Shogun",
        grid: "samurai",
        pal: {
            G: "#d99a3a",
            g: "#8a5a1a",
            Y: "#fff36b",
            W: "#fff4d0",
            C: "#8a1f1f",
            crown: true,
        },
    },
    {
        name: "Inferno Titan",
        grid: "giant",
        pal: { G: "#a8341f", g: "#5a1710", Y: "#ffe14d", crown: true },
    },
    {
        name: "Geode Queen",
        grid: "slime",
        pal: { G: "#d58bff", g: "#8a3fc8", Y: "#7dffea", crown: true },
    },
    {
        name: "Abyss Leviathan",
        grid: "giant",
        pal: { G: "#2f6f9a", g: "#16364f", Y: "#7dffb0", crown: true },
    },
    {
        name: "Void Sovereign",
        grid: "oni",
        pal: {
            G: "#5a1a8a",
            g: "#2a0a48",
            Y: "#ff5ad1",
            W: "#ffd23f",
            C: "#0a0414",
            crown: true,
        },
    },
];

// stats come from rarity + role; hand-made specials and speeds are pulled into their band (balance.js), so a new hero can never be far off its tier
export const HEROES = [...RAW_HEROES, ...GENERATED].map((h) => {
    const st = statsFor(h.rarity, h.role);
    const ti = TIERS.indexOf(h.rarity);
    const hero = {
        ...h,
        hp: st.hp,
        atk: st.atk,
        spd: balanceSpd(h.spd ?? st.spd, h.role),
        ult: balanceUlt(h.ult, false, ti),
    };
    if (h.ult2) hero.ult2 = balanceUlt(h.ult2, true);
    return hero;
});

export const heroById = (id) => HEROES.find((h) => h.id === id);

// ---------- enemy tiers ----------
// every enemy and boss has a rarity (C ... SSSR+) like the heroes: the tier sets its badge colour, stat multipliers, size and how many skills it has
const byTier = (table, t, fallback) => {
    const v = Number(table && table[t]);
    return Number.isFinite(v) ? v : fallback;
};
export const FOE_TIERS = Object.fromEntries(
    TIERS.map((t, i) => [
        t,
        {
            id: t,
            idx: i,
            name: t,
            color: RARITY[t].color,
            hp: byTier(CFG.ENEMY_TIER_HP, t, 1),
            atk: byTier(CFG.ENEMY_TIER_ATK, t, 1),
            reward: byTier(CFG.ENEMY_TIER_REWARD, t, 1),
            size: byTier(CFG.ENEMY_TIER_SIZE, t, 1),
            skills: Math.max(
                0,
                Math.floor(byTier(CFG.ENEMY_TIER_SKILLS, t, 0)),
            ),
        },
    ]),
);

// enemy skill types: heavy = big hit on one hero, sweep = hits the whole team, drain = hit + heal itself,
// stun = hit + the hero cannot act for a while, guard = takes half damage for a while, rally = heals every enemy
export const FOE_SKILLS = {
    smash: {
        name: "Crushing Blow",
        type: "heavy",
        mult: 2.6,
        cd: 7000,
        color: "#ffb347",
    },
    sweep: {
        name: "Shockwave",
        type: "sweep",
        mult: 0.9,
        cd: 9000,
        color: "#ff7b7b",
    },
    drain: {
        name: "Life Leech",
        type: "drain",
        mult: 1.3,
        cd: 8000,
        color: "#c46bff",
    },
    guard: {
        name: "Hardened Shell",
        type: "guard",
        dur: 4000,
        cd: 10000,
        color: "#7fd3ff",
    },
    rally: {
        name: "War Cry",
        type: "rally",
        pct: 0.15,
        cd: 11000,
        color: "#ffd23f",
    },
    stun: {
        name: "Stunning Strike",
        type: "stun",
        mult: 1.0,
        stun: 2200,
        cd: 9000,
        color: "#fff36b",
    },
};
// regular monsters pick their skills by body type (an ELITE uses the first one, a CHAMPION both)
export const SKILLS_OF_GRID = {
    slime: ["guard", "drain"],
    oni: ["smash", "rally"],
    giant: ["smash", "stun"],
    samurai: ["stun", "guard"],
    wolf: ["drain", "sweep"],
    wisp: ["sweep", "rally"],
};
// every boss has three skills of its own: [skill type, its own name]
export const BOSS_SKILLS = [
    [
        ["smash", "Warlord Cleave"],
        ["rally", "Dark Banner"],
        ["sweep", "Demon Roar"],
    ], // Oni Warlord
    [
        ["guard", "Wall of Stone"],
        ["smash", "Colossus Fist"],
        ["stun", "Earth Shaker"],
    ], // Wall Colossus
    [
        ["drain", "Royal Slurp"],
        ["guard", "Jelly Armor"],
        ["sweep", "Goo Tsunami"],
    ], // King Gloop
    [
        ["stun", "Frozen Bite"],
        ["sweep", "Blizzard Howl"],
        ["drain", "Frost Feast"],
    ], // Frost Fang
    [
        ["drain", "Soul Siphon"],
        ["sweep", "Ghost Wave"],
        ["stun", "Fear Gaze"],
    ], // Phantom Lord
    [
        ["smash", "Shogun Slash"],
        ["guard", "Iron Stance"],
        ["sweep", "Sand Storm"],
    ], // Sand Shogun
    [
        ["sweep", "Inferno Breath"],
        ["smash", "Magma Slam"],
        ["stun", "Molten Chains"],
    ], // Inferno Titan
    [
        ["guard", "Crystal Shell"],
        ["sweep", "Shard Storm"],
        ["stun", "Prism Gaze"],
    ], // Geode Queen
    [
        ["drain", "Tidal Drain"],
        ["smash", "Leviathan Crush"],
        ["sweep", "Maelstrom"],
    ], // Abyss Leviathan
    [
        ["smash", "Void Rend"],
        ["rally", "Call of the Void"],
        ["stun", "Gravity Lock"],
    ], // Void Sovereign
];

export const skillsForGrid = (grid, n) => {
    const own = SKILLS_OF_GRID[grid] || [];
    return [
        ...own,
        ...Object.keys(FOE_SKILLS).filter((k) => !own.includes(k)),
    ].slice(0, n);
};
export const foeSkill = (key, name) => ({
    ...FOE_SKILLS[key],
    key,
    name: name || FOE_SKILLS[key].name,
});
