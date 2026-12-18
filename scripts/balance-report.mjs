// node scripts/balance-report.mjs  -> checks that heroes and enemies are balanced; run it after adding heroes or enemies
import {
    HEROES,
    TIERS,
    ENEMIES,
    BOSSES,
    WORLD_COUNT,
    RARITY,
} from "../src/game/data.js";
import { heroStats, enemyStats } from "../src/game/engine.js";
import { foeMods, bossMods, ULT_BAND } from "../src/game/balance.js";

const power = (h, prog) => {
    const s = heroStats(h.id, prog);
    return (
        (s.hp *
            s.atk *
            (1 + ((h.ult?.mult || 0) * (RARITY[h.rarity].ult || 1)) / 60)) /
        s.spd
    );
};
let problems = 0;
const bad = (msg) => {
    problems++;
    console.log("  !!", msg);
};
console.log("HEROES (level 1, 1 star): power index by tier");
const med = {};
for (const t of TIERS) {
    const hs = HEROES.filter((h) => h.rarity === t);
    if (!hs.length) {
        console.log(" ", t, "no heroes");
        continue;
    }
    const ps = hs
        .map((h) => power(h, { lvl: 1, stars: 1 }))
        .sort((a, b) => a - b);
    med[t] = ps[Math.floor(ps.length / 2)];
    console.log(
        " ",
        t.padEnd(6),
        `${hs.length} heroes  min ${Math.round(ps[0])}  median ${Math.round(med[t])}  max ${Math.round(ps[ps.length - 1])}`,
    );
    hs.forEach((h) => {
        const p = power(h, { lvl: 1, stars: 1 });
        if (p > med[t] * 1.6 || p < med[t] * 0.55)
            bad(
                `${h.id} (${t}, ${h.role}) power ${Math.round(p)} is far from its tier median ${Math.round(med[t])}`,
            );
    });
    hs.forEach((h) => {
        [h.ult, h.ult2].forEach((u, i) => {
            const band = u && ULT_BAND[u.type + (i ? "2" : "")];
            if (u && band && (u.mult < band[0] || u.mult > band[1]))
                bad(
                    `${h.id} special ${u.name} multiplier ${u.mult} outside ${band}`,
                );
        });
    });
}
console.log(
    "\nA higher tier must beat a lower tier at the same level and stars:",
);
for (let i = 1; i < TIERS.length; i++) {
    const lo = TIERS[i - 1],
        hi = TIERS[i];
    if (med[lo] && med[hi] && med[hi] <= med[lo])
        bad(`${hi} median is not above ${lo}`);
}
console.log(problems ? "" : "  ok");
console.log("\nENEMIES: average hp / atk factor per world (must be 1.00)");
for (let w = 0; w < WORLD_COUNT; w++) {
    const keys = Object.keys(ENEMIES).filter((k) =>
        ENEMIES[k].worlds.includes(w),
    );
    if (!keys.length) {
        bad(`world ${w + 1} has no enemies`);
        continue;
    }
    const m = keys.map((k) => foeMods(ENEMIES, k, w));
    const a = (f) => m.reduce((s, x) => s + x[f], 0) / m.length;
    console.log(
        `  world ${w + 1}: ${keys.length} enemies  hp ${a("hp").toFixed(2)}  atk ${a("atk").toFixed(2)}   ` +
            keys
                .map(
                    (k, i) =>
                        `${k} ${m[i].hp.toFixed(2)}/${m[i].atk.toFixed(2)}`,
                )
                .join("  "),
    );
    if (Math.abs(a("hp") - 1) > 0.001 || Math.abs(a("atk") - 1) > 0.001)
        bad(`world ${w + 1} average is not 1`);
    keys.forEach((k, i) => {
        if (
            m[i].hp > 2.2 ||
            m[i].hp < 0.45 ||
            m[i].atk > 2.2 ||
            m[i].atk < 0.45
        )
            bad(
                `${k} is very far from the world average (hp ${m[i].hp.toFixed(2)}, atk ${m[i].atk.toFixed(2)})`,
            );
    });
}
console.log(
    "\nBOSSES: hp / atk factor " +
        BOSSES.map(
            (b, i) =>
                `${b.name} ${bossMods(BOSSES, i).hp.toFixed(2)}/${bossMods(BOSSES, i).atk.toFixed(2)}`,
        ).join("  "),
);
console.log(problems ? `\n${problems} thing(s) to look at` : "\nall balanced");
