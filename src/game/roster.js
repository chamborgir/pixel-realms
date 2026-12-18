// The generated part of the roster: 44 more heroes per faction (the 9 hand-made ones fill the rest of the 47 per
// faction). Everything is deterministic: a hero's looks come from a random generator seeded with its id, so the same
// hero always looks the same, and saves (which only store ids) keep working. To add heroes later, append names at
// the END of a list; to rebalance, edit the tables below. All names and designs are original.

import { buffValues } from "./balance.js";

// ---- who exists: names per faction and tier (tier counts + the 9 hand-made heroes = 1 / 3 / 5 / 8 / 10 / 10 / 10) ----
const NAMES = {
    ninja: {
        "SSSR+": ["Hakuryu"],
        SSSR: ["Kurokage", "Mikazuki", "Yoruka"],
        SSR: ["Tobari", "Kozue", "Raikou", "Shirogane"],
        SR: [
            "Sayo",
            "Narumi",
            "Kagari",
            "Tsurugi",
            "Fubuki",
            "Asagi",
            "Hizashi",
        ],
        R: [
            "Tsubaki",
            "Kiri",
            "Yuzu",
            "Ume",
            "Hibiki",
            "Nagi",
            "Raku",
            "Tomo",
            "Ibuki",
        ],
        UC: [
            "Maru",
            "Sen",
            "Taka",
            "Nobu",
            "Haru",
            "Mizu",
            "Fuyu",
            "Aki",
            "Kage",
            "Tsuki",
        ],
        C: [
            "Hoshi",
            "Kumo",
            "Ame",
            "Yuki",
            "Shun",
            "Daichi",
            "Ayame",
            "Sumi",
            "Tora",
            "Hagane",
        ],
    },
    legion: {
        "SSSR+": ["Aurelion"],
        SSSR: ["Ragnhild", "Dominar", "Seraphel"],
        SSR: ["Isolde", "Gunnar", "Brynhild", "Cassian"],
        SR: ["Aldric", "Edda", "Halvar", "Sigrun", "Valka", "Rurik", "Maren"],
        R: [
            "Brenna",
            "Dagna",
            "Fenwick",
            "Gareth",
            "Jorund",
            "Kestrel",
            "Lorcan",
            "Nolan",
            "Orsolya",
        ],
        UC: [
            "Perrin",
            "Quill",
            "Thane",
            "Ulric",
            "Wulf",
            "Yorick",
            "Anselm",
            "Bryn",
            "Cato",
            "Drusa",
        ],
        C: [
            "Emeric",
            "Frey",
            "Hild",
            "Ivar",
            "Jarl",
            "Kael",
            "Leif",
            "Mace",
            "Osric",
            "Pike",
        ],
    },
    ki: {
        "SSSR+": ["Zenith"],
        SSSR: ["Quasar", "Sahasra", "Tianlong"],
        SSR: ["Surya", "Indra", "Chandra", "Xingyun"],
        SR: ["Bodhi", "Karma", "Lotus", "Mantra", "Prana", "Rishi", "Veda"],
        R: [
            "Bao",
            "Cheng",
            "Dao",
            "Feng",
            "Guang",
            "Hua",
            "Jian",
            "Kun",
            "Lian",
        ],
        UC: [
            "Ming",
            "Nuo",
            "Qiao",
            "Rui",
            "Shen",
            "Tian",
            "Wei",
            "Xin",
            "Yan",
            "Zhao",
        ],
        C: [
            "Ananda",
            "Deva",
            "Tara",
            "Astra",
            "Comet",
            "Pulsar",
            "Aether",
            "Lumen",
            "Halo",
            "Nimbus",
        ],
    },
};

// ---- titles: "<adjective of the tier> <role of the faction>", the top tier has its own ----
const ADJ = {
    C: ["Rookie", "Novice", "Trainee", "Junior", "Fledgling"],
    UC: ["Swift", "Keen", "Steady", "Eager", "Nimble"],
    R: ["Skilled", "Veteran", "Silent", "Fierce", "Bold"],
    SR: ["Elite", "Crimson", "Storm", "Iron", "Radiant"],
    SSR: ["Grand", "Legendary", "Sovereign", "Astral"],
    SSSR: ["Celestial", "Mythic", "Eternal"],
};
const ROLES = {
    ninja: [
        "Scout",
        "Blade",
        "Dancer",
        "Trickster",
        "Assassin",
        "Medic",
        "Archer",
        "Spy",
        "Courier",
        "Guardian",
        "Smoke Walker",
        "Bomber",
    ],
    legion: [
        "Soldier",
        "Lancer",
        "Shieldbearer",
        "Captain",
        "Sapper",
        "Rider",
        "Warden",
        "Gunner",
        "Knight",
        "Scout",
        "Marshal",
        "Vanguard",
    ],
    ki: [
        "Monk",
        "Brawler",
        "Disciple",
        "Sage",
        "Striker",
        "Mystic",
        "Fist",
        "Pilgrim",
        "Adept",
        "Champion",
        "Hermit",
        "Warrior",
    ],
};
const TOP_TITLE = {
    ninja: "Supreme Dragon Shinobi",
    legion: "Supreme Wall Sovereign",
    ki: "Supreme Ki Emperor",
};

// ---- special skills: "<prefix> <suffix>"; the damage multiplier is then scaled by the tier (RARITY.ult) ----
const ULT_PRE = {
    ninja: ["Smoke", "Crescent", "Thousand", "Scarlet", "Hidden", "Veiled"],
    legion: ["Iron", "Thunder", "Banner", "Wall", "Siege", "Steel"],
    ki: ["Radiant", "Spirit", "Star", "Lotus", "Jade", "Cosmic"],
};
const ULT_SUF = {
    aoe: ["Barrage", "Burst", "Storm", "Cascade", "Wave", "Eruption"],
    single: ["Strike", "Pierce", "Slash", "Fang", "Breaker", "Execution"],
    heal: ["Bloom", "Blessing", "Rally", "Aura", "Mending", "Chant"],
};
const ULT_MULT = { aoe: [4.5, 7], single: [9, 15], heal: [2, 3.5] };
// TEAM BUFF heroes: some heroes (not healers) get a buff for the whole team as their first special instead of an attack.
// Chosen from the hero id, not from the random generator, so no other look or stat of any hero changes.
const BUFF_CHANCE = { tank: 0.32, bal: 0.3, fury: 0.08 }; // share of the heroes of each role
const BUFF_STATS = {
    ninja: ["spd", "crit", "atk"],
    legion: ["def", "atk", "def"],
    ki: ["atk", "crit", "spd"],
}; // what each faction tends to boost
const BUFF_SUF = {
    atk: ["Warcry", "Oath", "Fury", "Banner"],
    def: ["Bulwark", "Aegis", "Ward", "Bastion"],
    spd: ["Tailwind", "Haste", "Flurry", "Windstep"],
    crit: ["Focus", "Insight", "Edge", "Clarity"],
};
const idFrac = (id, salt) => {
    let h = 2166136261 ^ salt;
    for (let i = 0; i < id.length; i++)
        h = Math.imul(h ^ id.charCodeAt(i), 16777619);
    return ((h >>> 0) % 10007) / 10007;
};
// SSSR heroes get a second, stronger special (bar 2) of the other kind; SSSR+ heroes also get a finale on bar 3
const ULT2_MULT = { aoe: [9, 13], single: [18, 26] };
const ULT2_SUF = [
    "Overdrive",
    "Awakening",
    "Rampage",
    "Cataclysm",
    "Annihilation",
    "Reckoning",
];
const FINALES = {
    ninja: { name: "White Dragon Ascension", mult: 15, hits: 3 },
    legion: { name: "Golden Wall Judgment", mult: 15, hits: 3 },
    ki: { name: "Zenith Supernova", mult: 15, hits: 3 },
};
const ULT_ODDS = {
    // [aoe, heal, single] per role
    tank: [0.5, 0.3, 0.2],
    bal: [0.4, 0.2, 0.4],
    fury: [0.3, 0, 0.7],
};

// ---- looks ----
const HEADS = {
    ninja: ["spiky", "short", "bun", "hood", "pony", "long", "mohawk"],
    legion: ["short", "pony", "mohawk", "spiky", "long", "bun"],
    ki: ["spiky", "long", "pony", "short", "mohawk"],
};
const WEAPONS = {
    // [weapon, weight]
    ninja: [
        ["kunai", 5],
        ["twin", 3],
        ["staff", 2],
    ],
    legion: [
        ["twin", 25],
        ["lance", 35],
        ["hammer", 30],
        ["kunai", 10],
    ],
    ki: [
        ["fist", 6],
        ["staff", 2.5],
        ["lance", 1.5],
    ],
};
const WEAPON_ROLE = {
    kunai: "fury",
    twin: "fury",
    lance: "bal",
    hammer: "tank",
    staff: "bal",
    fist: "fury",
};
const CLOTH_HUE = {
    ninja: [
        [150, 300],
        [0, 30],
    ],
    legion: [
        [0, 60],
        [90, 150],
        [200, 250],
    ],
    ki: [
        [0, 60],
        [150, 200],
        [260, 310],
    ],
};
const NATURAL_HAIR = [
    "#1b1b1f",
    "#2e2118",
    "#4a2c1d",
    "#6b4423",
    "#8a6a3b",
    "#c9a15a",
    "#d9d2c0",
    "#7b7b86",
    "#9a3b22",
];
const TIER_NO = { C: 0, UC: 1, R: 2, SR: 3, SSR: 4, SSSR: 5, "SSSR+": 6 };

// ---- tiny helpers: seeded random + colours ----
function seeded(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    let a = h >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];
const between = (r, a, b) => a + r() * (b - a);
const weighted = (r, pairs) => {
    let x = r() * pairs.reduce((s, [, w]) => s + w, 0);
    for (const [v, w] of pairs) if ((x -= w) < 0) return v;
    return pairs[pairs.length - 1][0];
};
function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s /= 100;
    l /= 100;
    const k = (n) => (n + h / 30) % 12,
        a = s * Math.min(l, 1 - l);
    const f = (n) =>
        Math.round(
            255 *
                (l -
                    a *
                        Math.max(
                            -1,
                            Math.min(k(n) - 3, Math.min(9 - k(n), 1)),
                        )),
        );
    return (
        "#" +
        [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, "0")).join("")
    );
}
function dark(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    return (
        "#" +
        [n >> 16, (n >> 8) & 255, n & 255]
            .map((v) =>
                Math.round(v * k)
                    .toString(16)
                    .padStart(2, "0"),
            )
            .join("")
    );
}

function makeHero(faction, rarity, alias, index) {
    const id = alias.toLowerCase();
    const r = seeded(id);
    const tier = TIER_NO[rarity];

    const weapon = weighted(r, WEAPONS[faction]);
    const role =
        r() < 0.7 ? WEAPON_ROLE[weapon] : pick(r, ["tank", "bal", "fury"]);
    const head = pick(r, HEADS[faction]);

    // colours: natural hair for the low tiers, vivid and bright for the high ones
    const hairHue = (index * 137.5 + r() * 30) % 360;
    const H =
        tier < 2
            ? pick(r, NATURAL_HAIR)
            : hsl(hairHue, between(r, 60, 85), between(r, 48, 66) + tier * 1.5);
    const [lo, hi] = pick(r, CLOTH_HUE[faction]);
    const clothHue = between(r, lo, hi);
    const C = hsl(clothHue, between(r, 30, 58), between(r, 34, 50));
    const accentHue = clothHue + between(r, 140, 220);
    const A = hsl(accentHue, between(r, 60, 80), between(r, 55, 66));
    const metal = tier >= 4 ? "#ffd23f" : "#aab4c0";
    const pal = {
        H,
        h: dark(H, 0.7),
        C,
        c: dark(C, 0.72),
        A,
        P: hsl(clothHue, 18, 18),
        B: hsl(25, 30, 14),
        W: tier >= 4 ? hsl(accentHue, 55, 78) : "#e9f1f7",
        G: metal,
        K: hsl(clothHue + 30, 40, 30),
    };
    if (tier >= 2 && r() < 0.4) pal.E = hsl(r() * 360, 80, 55); // unusual eye colour

    const look = { head, weapon, pal };
    if (head !== "hood" && (faction === "ninja" ? r() < 0.5 : tier >= 4))
        look.band = true;
    if (faction === "legion" || tier >= 5 || r() < 0.25) look.cloak = true;
    if (tier >= 4)
        look.aura = tier === 6 ? "#fff4c9" : tier === 5 ? "#ff6b6b" : A; // SSR and above glow: SSSR soft red, SSSR+ pale gold (the rainbow glow is added by the css)

    // special skill
    const odds = ULT_ODDS[role];
    const x = r();
    const type =
        x < odds[0] ? "aoe" : x < odds[0] + odds[1] ? "heal" : "single";
    const [m0, m1] = ULT_MULT[type];
    const mult = Math.round(between(r, m0, m1) * 2) / 2;
    const ult = {
        name: `${pick(r, ULT_PRE[faction])} ${pick(r, ULT_SUF[type])}`,
        type,
        mult,
    };
    if (type !== "heal" && idFrac(id, 1) < BUFF_CHANCE[role]) {
        // this hero is a team buffer
        const stat = BUFF_STATS[faction][Math.floor(idFrac(id, 2) * 3)];
        const v = buffValues(stat, tier);
        Object.assign(ult, {
            name: `${ult.name.split(" ")[0]} ${BUFF_SUF[stat][Math.floor(idFrac(id, 3) * 4)]}`,
            type: "buff",
            stat,
            pct: v.pct,
            dur: v.dur,
        });
        delete ult.mult;
    }

    const title =
        rarity === "SSSR+"
            ? TOP_TITLE[faction]
            : `${pick(r, ADJ[rarity])} ${pick(r, ROLES[faction])}`;
    const hero = { id, title, alias, faction, rarity, role, ult, look };
    if (tier >= 5) {
        const t2 = ult.type === "aoe" ? "single" : "aoe";
        const [a0, a1] = ULT2_MULT[t2];
        hero.ult2 = {
            name: `${pick(r, ULT_PRE[faction])} ${pick(r, ULT2_SUF)}`,
            type: t2,
            mult: Math.round(between(r, a0, a1) * 2) / 2,
        };
    }
    if (tier === 6) hero.finale = FINALES[faction];
    return hero;
}

export const GENERATED = [];
let index = 0;
for (const faction of Object.keys(NAMES))
    for (const rarity of Object.keys(NAMES[faction]))
        for (const alias of NAMES[faction][rarity])
            GENERATED.push(makeHero(faction, rarity, alias, index++));
