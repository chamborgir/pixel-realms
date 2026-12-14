import { worldOf } from "./data.js";
// Pixel backgrounds (320x180), one world per 10 waves (same order as data.js): Ember Village, Great Wall, Sky Arena,
// Frozen Peaks, Haunted Marsh, Crimson Dunes, Volcano Core, then the cycle starts again.
export const THEMES = [
    {
        name: "Ember Village",
        sky: ["#2a0b25", "#5c1530", "#9c2a2e", "#d9562f", "#f29a4a"],
        far: "#4a1020",
        mid: "#6b1a26",
        win: "#ffcf5a",
        ground: ["#7a321e", "#8f3d24", "#65291a"],
        rail: "#3a0c16",
    },
    {
        name: "Great Wall",
        sky: ["#141c33", "#22304f", "#3a4d70", "#62789a", "#9db0c8"],
        far: "#2c3448",
        mid: "#3d475e",
        win: "#ffd98a",
        ground: ["#5d5446", "#6b6152", "#4b4338"],
        rail: "#252a36",
    },
    {
        name: "Sky Arena",
        sky: ["#1f5fbf", "#3478d6", "#5a98e6", "#86b8f0", "#bcdcff"],
        far: "#9cc0de",
        mid: "#e6d6b0",
        win: "#fff6c8",
        ground: ["#c2a77c", "#d1b78c", "#a88f66"],
        rail: "#8a7350",
    },
    {
        name: "Frozen Peaks",
        sky: ["#1b2a5a", "#2f4a86", "#5b7fb8", "#9ab9dc", "#d7e8f6"],
        far: "#7e98c0",
        mid: "#aac3de",
        win: "#ffffff",
        ground: ["#dfeaf5", "#cfdeee", "#b3c8de"],
        rail: "#6b86a8",
    },
    {
        name: "Haunted Marsh",
        sky: ["#06120f", "#0d2620", "#16403a", "#25594c", "#3f7a62"],
        far: "#0e2a24",
        mid: "#16382f",
        win: "#9dffb0",
        ground: ["#2b3a22", "#33442a", "#222e1a"],
        rail: "#101c16",
    },
    {
        name: "Crimson Dunes",
        sky: ["#4a1530", "#8a2a3a", "#d4553a", "#f08a3c", "#ffc765"],
        far: "#a8472c",
        mid: "#c8683a",
        win: "#ffe9a0",
        ground: ["#d9a35a", "#e6b66a", "#b78442"],
        rail: "#7a3a22",
    },
    {
        name: "Volcano Core",
        sky: ["#0b0508", "#2a0a0e", "#5a1410", "#9a2a10", "#e0561c"],
        far: "#1c0a0c",
        mid: "#2e1010",
        win: "#ffb02e",
        ground: ["#2a1a1a", "#351f1f", "#1e1212"],
        rail: "#120808",
    },
];
export const biomeOf = worldOf; // same rule as the enemy pools (data.js)

const cache = new Map();
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function background(wave) {
    const biome = biomeOf(wave);
    if (cache.has(biome)) return cache.get(biome);
    const t = THEMES[biome];
    const W = 320,
        H = 180;
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const c = cv.getContext("2d");
    const r = seeded(biome * 99 + 7);
    const rect = (x, y, w, h, col) => {
        c.fillStyle = col;
        c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    // sky bands with dithered seams
    t.sky.forEach((col, i) => {
        rect(0, i * 24, W, 24, col);
        if (i > 0)
            for (let x = 0; x < W; x += 2)
                rect(x + (i % 2 ? 1 : 0), i * 24, 1, 1, t.sky[i - 1]);
    });

    const pagoda = (x, base, w, floors, col, lit) => {
        let y = base;
        for (let f = 0; f < floors; f++) {
            const fw = w - f * 6,
                fh = 14;
            rect(x - fw / 2 + 2, y - fh, fw - 4, fh, col);
            if (lit)
                for (let wx = x - fw / 2 + 5; wx < x + fw / 2 - 6; wx += 6)
                    rect(wx, y - fh + 4, 3, 5, t.win);
            rect(x - fw / 2 - 4, y - fh - 3, fw + 8, 3, col); // roof
            rect(x - fw / 2 - 6, y - fh - 1, 3, 2, col);
            rect(x + fw / 2 + 3, y - fh - 1, 3, 2, col); // roof tips
            y -= fh + 3;
        }
        rect(x - 1, y - 6, 2, 6, col);
    };

    if (biome === 0) {
        for (let i = 0; i < 7; i++)
            pagoda(
                20 + i * 48 + r() * 10,
                112,
                30 + r() * 10,
                3 + Math.floor(r() * 2),
                t.far,
                false,
            );
        for (let i = 0; i < 4; i++)
            pagoda(40 + i * 85, 118, 44, 2 + Math.floor(r() * 2), t.mid, true);
        for (let i = 0; i < 6; i++) {
            const x = 20 + i * 55;
            rect(x, 98, 1, 10, t.rail);
            rect(x - 2, 108, 5, 6, t.win);
        } // lanterns
    }
    if (biome === 1) {
        rect(0, 55, W, 60, t.far);
        for (let x = 0; x < W; x += 10) rect(x, 50, 6, 5, t.far); // crenellations
        rect(140, 75, 40, 40, "#1b2030");
        rect(145, 70, 30, 5, "#1b2030"); // gate
        for (let i = 0; i < 9; i++) {
            const x = i * 38 + r() * 8,
                h = 18 + r() * 14;
            rect(x, 118 - h, 30, h, t.mid);
            rect(x - 3, 118 - h - 4, 36, 4, t.rail);
            for (let wx = x + 4; wx < x + 26; wx += 7)
                rect(wx, 118 - h + 5, 3, 4, t.win);
        }
    }
    if (biome === 2) {
        for (let i = 0; i < 6; i++) {
            // clouds
            const x = r() * W,
                y = 15 + r() * 60;
            rect(x, y, 40, 6, "#ffffff");
            rect(x + 6, y - 4, 24, 4, "#ffffff");
            rect(x + 4, y + 6, 30, 2, "#dcecff");
        }
        for (let i = 0; i < 3; i++) {
            const x = 30 + i * 120;
            rect(x, 70, 40, 8, t.far);
            rect(x + 6, 78, 28, 6, t.far);
        } // floating isles
        for (let i = 0; i < 8; i++) {
            const x = 8 + i * 42;
            rect(x, 70, 10, 48, t.mid);
            rect(x - 2, 66, 14, 4, t.rail);
        } // pillars
    }

    // draws a pixel triangle: apex at (cx, base - h), widening to w at the base
    const tri = (cx, base, h, w, col) => {
        for (let i = 0; i < h; i++)
            rect(cx - (w * i) / h / 2, base - h + i, (w * i) / h + 1, 1, col);
    };

    if (biome === 3) {
        // Frozen Peaks: snowy mountains, pines, falling snow
        for (let i = 0; i < 5; i++) {
            const x = 10 + i * 70 + r() * 14,
                h = 48 + r() * 22;
            tri(x, 112, h, h * 1.3, t.far);
            tri(x, 112 - h * 0.62 + h, h * 0.38, h * 0.5, "#f4f9ff");
        }
        for (let i = 0; i < 9; i++) {
            const x = 14 + i * 36 + r() * 8,
                h = 24 + r() * 12;
            tri(x, 118, h, 16, "#2f5a6e");
            tri(x, 118 - h * 0.35, h * 0.7, 15, "#3d7388");
            tri(x, 118 - h * 0.55, h * 0.4, 10, "#ffffff");
        }
        for (let i = 0; i < 40; i++) rect(r() * W, r() * 108, 1, 1, "#ffffff"); // snowflakes
    }
    if (biome === 4) {
        // Haunted Marsh: moon, dead trees, tombstones, fog
        c.fillStyle = "#d9ffe6";
        c.beginPath();
        c.arc(250, 36, 16, 0, 7);
        c.fill();
        c.fillStyle = t.sky[3];
        c.beginPath();
        c.arc(256, 32, 14, 0, 7);
        c.fill();
        for (let i = 0; i < 7; i++) {
            const x = 18 + i * 48 + r() * 12,
                h = 36 + r() * 22;
            rect(x, 116 - h, 3, h, t.far);
            rect(x - 7, 116 - h + 8, 7, 2, t.far);
            rect(x + 3, 116 - h + 16, 8, 2, t.far);
            rect(x - 10, 116 - h + 4, 3, 5, t.far);
            rect(x + 10, 116 - h + 12, 3, 5, t.far);
        }
        for (let i = 0; i < 6; i++) {
            const x = 20 + i * 52 + r() * 16;
            rect(x, 100, 10, 14, t.mid);
            rect(x + 1, 98, 8, 2, t.mid);
            rect(x + 4, 102, 2, 6, t.far);
            rect(x + 2, 104, 6, 2, t.far);
        } // tombstones
        for (let i = 0; i < 5; i++) {
            const x = 30 + i * 62;
            rect(x, 92, 1, 8, t.rail);
            rect(x - 1, 100, 3, 3, t.win);
        } // spirit lamps
        for (let i = 0; i < 4; i++) {
            rect(r() * 260, 98 + r() * 14, 60, 3, "#6aa08a55");
        }
    }
    if (biome === 5) {
        // Crimson Dunes: giant sun, dunes, pyramids
        c.fillStyle = "#ffe9a0";
        c.beginPath();
        c.arc(240, 64, 22, 0, 7);
        c.fill();
        c.fillStyle = "#ffd076";
        c.beginPath();
        c.arc(240, 64, 16, 0, 7);
        c.fill();
        for (let i = 0; i < 3; i++) {
            const x = 30 + i * 100 + r() * 20,
                h = 34 + r() * 14;
            tri(x, 114, h, h * 1.7, t.far);
            tri(x + 8, 114, h * 0.6, h, t.mid);
        } // pyramids
        for (let x = 0; x < W; x++)
            rect(
                x,
                96 + Math.sin(x / 22) * 6 + Math.sin(x / 9) * 2,
                1,
                22,
                t.mid,
            ); // dune ridge
        for (let i = 0; i < 4; i++) {
            const x = 40 + i * 78 + r() * 20;
            rect(x, 78, 4, 36, t.rail);
            rect(x - 3, 74, 10, 4, t.rail);
        } // broken pillars
    }
    if (biome === 6) {
        // Volcano Core: volcano, lava falls, embers
        tri(160, 116, 90, 200, t.far);
        tri(160, 116 - 80, 12, 30, "#ff7a1e");
        rect(150, 28, 20, 3, "#ffb02e");
        rect(154, 20, 4, 8, "#ff7a1e");
        rect(163, 22, 3, 6, "#ffb02e"); // crater glow
        for (let i = 0; i < 3; i++) {
            const x = 130 + i * 24;
            rect(x, 40 + i * 6, 2, 70 - i * 6, "#ff6a2e");
            rect(x, 40 + i * 6, 1, 70 - i * 6, "#ffd06a");
        } // lava streams
        for (let i = 0; i < 6; i++) {
            const x = 6 + i * 54 + r() * 10,
                h = 20 + r() * 20;
            tri(x, 116, h, 20, t.mid);
        } // rock spires
        for (let i = 0; i < 30; i++)
            rect(r() * W, 20 + r() * 90, 1, 1, "#ffb02e"); // embers
    }

    // fence
    rect(0, 112, W, 2, t.rail);
    rect(0, 117, W, 2, t.rail);
    for (let x = 0; x < W; x += 16) rect(x, 110, 3, 10, t.rail);

    // ground stripes + pebbles
    for (let y = 120; y < H; y += 6)
        rect(0, y, W, 6, t.ground[(y / 6) % 2 ? 0 : 1]);
    for (let i = 0; i < 120; i++)
        rect(r() * W, 122 + r() * 56, 2, 1, t.ground[2]);
    if (biome === 6)
        for (let i = 0; i < 14; i++) {
            const x = r() * W,
                y = 124 + r() * 50;
            rect(x, y, 8 + r() * 12, 1, "#ff6a2e");
            rect(x + 2, y + 1, 5, 1, "#ffb02e");
        } // lava cracks
    if (biome === 3)
        for (let i = 0; i < 18; i++)
            rect(r() * W, 122 + r() * 56, 3, 1, "#ffffff"); // snow drifts

    const url = cv.toDataURL();
    cache.set(biome, url);
    return url;
}
