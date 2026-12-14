// 48x48 enemy sprites with poses. Drawn facing right; the UI flips them to face the heroes.
// Minions are drawn smaller (0.7) so they share the heroes' pixel size; bosses use the full canvas.
import {
    makeBuf,
    shade,
    lighten,
    smooth,
    outline,
    toDataURL,
    OUT,
} from "./pixbuf.js";

const SIZE = 48;
const BASE = 46;

// Wraps the buffer so art can be written at full size and shrunk toward the ground line.
function scaled(g, s) {
    if (s === 1) return g;
    const X = (x) => Math.round(24 + (x - 24) * s),
        Y = (y) => Math.round(BASE - (BASE - y) * s);
    const n = (v) => Math.max(1, Math.round(v * s));
    const rad = (a) => (a * Math.PI) / 180;
    return {
        set: (x, y, c) => g.set(X(x), Y(y), c),
        rect: (x, y, w, h, c) => g.rect(X(x), Y(y), n(w), n(h), c),
        ell: (x, y, rx, ry, c) => g.ell(X(x), Y(y), n(rx), n(ry), c),
        poly: (pts, c) =>
            g.poly(
                pts.map(([x, y]) => [X(x), Y(y)]),
                c,
            ),
        line: (x0, y0, x1, y1, w, c) =>
            g.line(X(x0), Y(y0), X(x1), Y(y1), n(w), c),
        ray: (x, y, ang, len, w, c) => {
            g.ray(X(x), Y(y), ang, len * s, n(w), c);
            return [x + Math.cos(rad(ang)) * len, y + Math.sin(rad(ang)) * len];
        },
    };
}

function slime(g, p, pose) {
    const shapes = {
        idle0: [24, 36, 16, 10],
        idle1: [24, 35, 15, 11],
        run0: [26, 35, 16, 10],
        run1: [24, 37, 17, 9],
        wind: [21, 36, 14, 10],
        strike: [28, 36, 18, 9],
        hurt: [23, 38, 17, 8],
    };
    const [cx, cy, rx, ry] = shapes[pose];
    g.ell(cx, cy, rx, ry, p.G);
    g.ell(cx - 3, cy - 2, rx - 5, ry - 4, lighten(p.G, 0.18)); // glossy belly
    g.rect(cx - rx + 1, cy, 3, ry - 1, p.g); // shaded side
    g.rect(cx - rx + 4, cy + ry - 2, rx * 2 - 8, 2, p.g); // shaded bottom
    g.rect(cx - 9, cy - ry + 3, 5, 2, "#ffffff");
    g.rect(cx - 11, cy - ry + 5, 2, 2, "#ffffff"); // shine
    g.line(cx + rx - 4, cy + ry - 2, cx + rx - 4, cy + ry + 1, 2, p.G); // little drip
    const ey = cy - 3;
    [cx + 2, cx + 9].forEach((ex) => {
        // big eyes
        g.rect(ex, ey, 4, 5, "#ffffff");
        g.rect(ex + 1, ey + 1, 3, 4, p.Y === "#fff" ? "#2b2b3a" : p.Y);
        g.rect(ex + 2, ey + 2, 2, 3, OUT);
        g.set(ex + 1, ey + 1, "#ffffff");
    });
    g.rect(
        cx + 4,
        cy + 4,
        pose === "strike" ? 8 : 5,
        pose === "strike" ? 3 : 1,
        OUT,
    );
    if (pose === "strike") g.rect(cx + 5, cy + 4, 6, 1, "#ff7a8a");
    if (p.crown) {
        const y = cy - ry - 4;
        g.poly(
            [
                [cx - 6, y + 4],
                [cx - 6, y - 1],
                [cx - 3, y + 2],
                [cx, y - 3],
                [cx + 3, y + 2],
                [cx + 6, y - 1],
                [cx + 6, y + 4],
            ],
            "#ffd23f",
        );
        g.rect(cx - 6, y + 3, 13, 1, "#c99a14");
        g.set(cx, y, "#ff3b3b");
    }
}

// four-legged beast: wolves, hounds and jackals
const WOLF = {
    idle0: {
        dx: 0,
        dy: 0,
        legs: [
            [13, 46],
            [19, 46],
            [30, 46],
            [36, 46],
        ],
        open: 0,
        hd: 0,
        tail: -40,
    },
    idle1: {
        dx: 0,
        dy: 1,
        legs: [
            [13, 46],
            [19, 46],
            [30, 46],
            [36, 46],
        ],
        open: 0,
        hd: 1,
        tail: -25,
    },
    run0: {
        dx: 1,
        dy: -2,
        legs: [
            [9, 42],
            [20, 46],
            [29, 46],
            [40, 41],
        ],
        open: 1,
        hd: -1,
        tail: -10,
    },
    run1: {
        dx: 1,
        dy: -1,
        legs: [
            [18, 46],
            [10, 41],
            [39, 46],
            [28, 42],
        ],
        open: 1,
        hd: -1,
        tail: -5,
    },
    wind: {
        dx: -4,
        dy: 3,
        legs: [
            [12, 46],
            [18, 46],
            [26, 46],
            [31, 46],
        ],
        open: 1,
        hd: 3,
        tail: -70,
    },
    strike: {
        dx: 6,
        dy: -2,
        legs: [
            [7, 42],
            [14, 40],
            [40, 45],
            [45, 44],
        ],
        open: 2,
        hd: -2,
        tail: 0,
    },
    hurt: {
        dx: -4,
        dy: 1,
        legs: [
            [12, 46],
            [18, 46],
            [28, 46],
            [33, 46],
        ],
        open: 1,
        hd: -2,
        tail: -80,
    },
};

function wolf(g, p, pose) {
    const P = WOLF[pose];
    const x = P.dx,
        y = P.dy;
    const mid = p.G,
        dark = p.g,
        lite = lighten(p.G, 0.2),
        belly = p.W;
    const by = 30 + y; // body centre line
    // tail
    g.ray(9 + x, by - 2, P.tail, 11, 4, dark);
    g.ray(9 + x, by - 2, P.tail, 11, 2, mid);
    // far legs (darker), then near legs
    [0, 2].forEach((i) => {
        g.line(
            P.legs[i][0] + 1 + (i ? x : 0),
            by + 4,
            P.legs[i][0],
            P.legs[i][1] - 1,
            4,
            shade(dark, 0.85),
        );
        g.rect(P.legs[i][0] - 2, P.legs[i][1] - 2, 5, 3, shade(dark, 0.7));
    });
    // body
    g.ell(22 + x, by, 13, 7, mid);
    g.ell(24 + x, by + 3, 10, 4, belly); // light belly
    g.ell(20 + x, by - 3, 9, 3, lite); // lit back
    g.rect(10 + x, by - 1, 4, 6, dark); // haunch shade
    for (let i = 0; i < 4; i++)
        g.poly(
            [
                [14 + x + i * 5, by - 6],
                [16 + x + i * 5, by - 10],
                [18 + x + i * 5, by - 6],
            ],
            dark,
        ); // mane spikes
    [1, 3].forEach((i) => {
        g.line(
            P.legs[i][0] - 1 + x * 0.5,
            by + 4,
            P.legs[i][0],
            P.legs[i][1] - 1,
            5,
            mid,
        );
        g.rect(P.legs[i][0] - 2, P.legs[i][1] - 3, 6, 4, dark);
        g.rect(P.legs[i][0] + 2, P.legs[i][1] - 2, 3, 1, p.W);
    });
    // head
    const hx = 35 + x,
        hy = by - 6 + P.hd;
    g.ell(hx, hy, 7, 6, mid);
    g.ell(hx + 1, hy - 2, 5, 3, lite);
    g.poly(
        [
            [hx + 3, hy],
            [hx + 14, hy + 2 + (P.open ? 0 : 1)],
            [hx + 12, hy + 5],
            [hx + 2, hy + 5],
        ],
        mid,
    ); // snout
    g.rect(hx + 12, hy + 2, 3, 2, OUT); // nose
    if (P.open) {
        g.poly(
            [
                [hx + 3, hy + 5],
                [hx + 12, hy + 5 + P.open * 2],
                [hx + 3, hy + 9 + P.open],
            ],
            shade(mid, 0.8),
        ); // lower jaw
        g.rect(hx + 4, hy + 5, 8, 1, "#7a1f2b");
        g.set(hx + 5, hy + 6, p.W);
        g.set(hx + 9, hy + 6, p.W);
    }
    g.rect(hx + 5, hy + 3, 1, 2, p.W);
    g.rect(hx + 9, hy + 3, 1, 2, p.W); // fangs
    g.poly(
        [
            [hx - 3, hy - 5],
            [hx - 4, hy - 12],
            [hx + 1, hy - 6],
        ],
        dark,
    ); // ears
    g.poly(
        [
            [hx + 2, hy - 6],
            [hx + 3, hy - 12],
            [hx + 6, hy - 5],
        ],
        mid,
    );
    g.rect(hx + 3, hy - 2, 4, 3, p.Y);
    g.set(hx + 4, hy - 2, "#ffffff");
    g.rect(hx + 3, hy - 3, 5, 1, dark); // glowing eye + brow
    if (p.C) g.rect(hx - 6, hy + 1, 3, 4, p.C); // accent patch
    if (p.crown) {
        g.poly(
            [
                [hx - 3, hy - 6],
                [hx - 3, hy - 11],
                [hx - 1, hy - 8],
                [hx + 1, hy - 12],
                [hx + 3, hy - 8],
                [hx + 5, hy - 11],
                [hx + 5, hy - 6],
            ],
            "#ffd23f",
        );
        g.rect(hx - 3, hy - 7, 9, 1, "#c99a14");
        g.set(hx + 1, hy - 10, "#ff3b3b");
    }
}

// floating flame / ghost: no legs, a glowing core and a trailing tail
const WISP = {
    idle0: { dx: 0, dy: 0, tilt: 0, sz: 0, flick: 0 },
    idle1: { dx: 0, dy: -2, tilt: 1, sz: 0, flick: 1 },
    run0: { dx: 2, dy: -1, tilt: -3, sz: 0, flick: 1 },
    run1: { dx: 2, dy: -3, tilt: -4, sz: 0, flick: 0 },
    wind: { dx: -3, dy: -1, tilt: 3, sz: 2, flick: 1 },
    strike: { dx: 7, dy: 0, tilt: -6, sz: 1, flick: 0 },
    hurt: { dx: -4, dy: 1, tilt: 4, sz: -2, flick: 1 },
};

function wisp(g, p, pose) {
    const P = WISP[pose];
    const cx = 24 + P.dx,
        cy = 30 + P.dy;
    const rx = 9 + P.sz,
        ry = 10 + P.sz;
    const mid = p.G,
        dark = p.g,
        lite = lighten(p.G, 0.35);
    // trailing tail (three tapering puffs behind the body)
    g.ell(cx - 10 + P.tilt * 0.5, cy + 6, 6, 5, dark);
    g.ell(cx - 15 + P.tilt, cy + 9, 4, 3, dark);
    g.ell(cx - 19 + P.tilt, cy + 11, 2, 2, dark);
    // flame crown (flickers between two shapes)
    const f = P.flick;
    g.poly(
        [
            [cx - 6, cy - ry + 4],
            [cx - 5 + P.tilt, cy - ry - 9 - f * 2],
            [cx - 1, cy - ry + 2],
        ],
        dark,
    );
    g.poly(
        [
            [cx - 2, cy - ry + 2],
            [cx + 1 + P.tilt, cy - ry - 13 + f * 2],
            [cx + 5, cy - ry + 2],
        ],
        mid,
    );
    g.poly(
        [
            [cx + 3, cy - ry + 3],
            [cx + 8 + P.tilt, cy - ry - 8 - f * 3],
            [cx + 8, cy - ry + 5],
        ],
        dark,
    );
    // body
    g.ell(cx, cy, rx + 1, ry + 1, dark);
    g.ell(cx, cy, rx, ry, mid);
    g.ell(cx + 1, cy - 2, rx - 3, ry - 4, lite); // bright core
    g.rect(cx - rx + 2, cy + 2, 3, 5, dark); // shaded side
    // face
    const ey = cy - 2;
    if (pose === "hurt") {
        [cx + 1, cx + 7].forEach((ex) => {
            g.rect(ex, ey, 4, 1, OUT);
            g.rect(ex + 1, ey + 1, 2, 1, OUT);
        });
    } else {
        [cx + 1, cx + 7].forEach((ex) => {
            g.rect(ex, ey - 1, 4, 5, "#1a1020");
            g.rect(ex + 1, ey, 3, 4, p.Y);
            g.set(ex + 1, ey, "#ffffff");
        });
    }
    g.rect(
        cx + 3,
        cy + 5,
        pose === "strike" ? 7 : 4,
        pose === "strike" ? 3 : 1,
        OUT,
    );
    if (pose === "strike") g.rect(cx + 4, cy + 5, 5, 1, lite);
    // side flames act as little arms
    g.ell(cx - rx - 1, cy + 1 - P.flick * 2, 3, 4, mid);
    g.ell(cx + rx + 1, cy + 2 + P.flick * 2, 3, 4, mid);
    if (p.crown) {
        const y = cy - ry - 6;
        g.poly(
            [
                [cx - 6, y + 5],
                [cx - 6, y],
                [cx - 3, y + 3],
                [cx, y - 2],
                [cx + 3, y + 3],
                [cx + 6, y],
                [cx + 6, y + 5],
            ],
            "#ffd23f",
        );
        g.rect(cx - 6, y + 4, 13, 1, "#c99a14");
        g.set(cx, y + 1, "#ff3b3b");
    }
}

// humanoid brutes: oni (horns + club), giant (wide stone body + fists) and samurai (armour + katana)
const BRUTE = {
    idle0: {
        dx: 0,
        dy: 0,
        feet: [
            [18, 46],
            [30, 46],
        ],
        hand: [35, 31],
        ang: -60,
    },
    idle1: {
        dx: 0,
        dy: 1,
        feet: [
            [18, 46],
            [30, 46],
        ],
        hand: [35, 32],
        ang: -55,
    },
    run0: {
        dx: 2,
        dy: 0,
        feet: [
            [13, 44],
            [35, 46],
        ],
        hand: [36, 27],
        ang: -40,
    },
    run1: {
        dx: 2,
        dy: -1,
        feet: [
            [21, 46],
            [29, 42],
        ],
        hand: [33, 29],
        ang: -45,
    },
    wind: {
        dx: -2,
        dy: 0,
        feet: [
            [15, 46],
            [32, 46],
        ],
        hand: [21, 12],
        ang: -140,
    },
    strike: {
        dx: 3,
        dy: 1,
        feet: [
            [12, 46],
            [37, 46],
        ],
        hand: [40, 28],
        ang: 20,
    },
    hurt: {
        dx: -3,
        dy: 0,
        feet: [
            [17, 46],
            [27, 46],
        ],
        hand: [27, 19],
        ang: -100,
    },
};

function brute(g, p, pose, kind) {
    const P = BRUTE[pose];
    const x = P.dx,
        y = P.dy;
    const wide = kind === "giant" ? 3 : 0;
    const dark = p.g,
        mid = p.G,
        lite = lighten(p.G, 0.18);
    // back arm
    g.line(14 + x - wide, 25 + y, 11 + x - wide, 34 + y, 5, shade(mid, 0.78));
    g.ell(11 + x - wide, 35 + y, 3, 3, shade(dark, 0.9));
    // legs + feet
    g.line(20 + x, 36 + y, P.feet[0][0], P.feet[0][1] - 3, 6, shade(mid, 0.8));
    g.line(28 + x, 36 + y, P.feet[1][0], P.feet[1][1] - 3, 6, mid);
    g.rect(P.feet[0][0] - 3, P.feet[0][1] - 3, 8, 4, shade(dark, 0.85));
    g.rect(P.feet[1][0] - 3, P.feet[1][1] - 3, 9, 4, dark);
    g.rect(P.feet[1][0] + 3, P.feet[1][1] - 3, 3, 1, lighten(dark, 0.3));
    // torso
    g.ell(24 + x, 29 + y, 10 + wide, 9, mid);
    g.ell(26 + x, 27 + y, 6 + wide, 5, lite); // lit chest
    g.rect(14 + x - wide, 26 + y, 3, 8, dark); // back shade
    g.rect(16 + x - wide, 36 + y, 17 + wide * 2, 1, dark);
    if (kind === "oni") {
        g.rect(16 + x, 34 + y, 18, 5, p.C);
        g.rect(16 + x, 34 + y, 18, 1, lighten(p.C, 0.3)); // loincloth
        g.rect(22 + x, 38 + y, 3, 4, p.C);
        g.rect(28 + x, 38 + y, 3, 3, p.C);
        g.line(18 + x, 22 + y, 30 + x, 34 + y, 1, shade(dark, 0.8)); // scar
    }
    if (kind === "samurai") {
        g.rect(16 + x, 34 + y, 18, 5, p.C);
        g.rect(16 + x, 34 + y, 18, 1, lighten(p.C, 0.3)); // armour skirt
        for (let i = 0; i < 4; i++) g.rect(17 + x + i * 4, 38 + y, 3, 4, p.C);
        for (let i = 0; i < 4; i++) g.rect(17 + x, 22 + y + i * 3, 14, 1, dark); // lamellar plates
        g.rect(22 + x, 22 + y, 2, 12, p.C); // chest cord
        g.ell(16 + x, 22 + y, 5, 3, shade(dark, 0.9));
        g.rect(12 + x, 22 + y, 8, 1, lite); // shoulder guard
    }
    if (kind === "giant") {
        g.rect(19 + x, 24 + y, 2, 5, dark);
        g.rect(30 + x, 28 + y, 2, 5, dark);
        g.rect(24 + x, 33 + y, 4, 1, dark); // cracks
        g.rect(21 + x, 23 + y, 8, 1, lite);
        g.rect(14 + x, 31 + y, 4, 3, lite); // mossy plates
    }
    // head
    const hx = 26 + x,
        hy = 14 + y;
    g.ell(hx, hy, 7, 7, mid);
    g.ell(hx + 1, hy - 1, 5, 4, lite);
    g.rect(hx - 7, hy - 2, 2, 6, dark);
    g.rect(hx - 4, hy + 6, 9, 1, dark);
    if (kind === "oni") {
        g.poly(
            [
                [hx - 5, hy - 5],
                [hx - 2, hy - 6],
                [hx - 6, hy - 14],
            ],
            p.W,
        );
        g.poly(
            [
                [hx + 2, hy - 6],
                [hx + 5, hy - 5],
                [hx + 7, hy - 14],
            ],
            p.W,
        );
        g.rect(hx - 4, hy - 6, 1, 3, shade(p.W, 0.75));
        g.rect(hx + 3, hy - 6, 1, 3, shade(p.W, 0.75));
        g.rect(hx + 4, hy + 4, 5, 2, OUT);
        g.rect(hx + 4, hy + 3, 1, 2, p.W);
        g.rect(hx + 8, hy + 3, 1, 2, p.W); // fangs
        g.rect(hx - 4, hy - 4, 12, 1, dark); // heavy brow
    } else if (kind === "samurai") {
        g.ell(hx, hy - 1, 8, 7, shade(dark, 0.9));
        g.rect(hx - 8, hy - 2, 17, 2, lite); // kabuto helmet
        g.rect(hx - 9, hy + 1, 3, 7, dark); // neck guard
        g.rect(hx - 3, hy + 1, 11, 6, shade(mid, 0.55));
        g.rect(hx + 2, hy + 5, 6, 1, OUT); // face mask
        g.poly(
            [
                [hx - 1, hy - 5],
                [hx + 1, hy - 14],
                [hx + 3, hy - 5],
            ],
            p.W,
        ); // crest blade
        g.poly(
            [
                [hx - 5, hy - 5],
                [hx - 8, hy - 11],
                [hx - 3, hy - 6],
            ],
            p.C,
        );
        g.poly(
            [
                [hx + 7, hy - 5],
                [hx + 10, hy - 11],
                [hx + 5, hy - 6],
            ],
            p.C,
        );
    } else {
        g.rect(hx - 5, hy - 6, 12, 3, dark);
        g.rect(hx - 5, hy - 6, 12, 1, lite); // stone brow
        g.rect(hx + 3, hy + 4, 6, 1, OUT);
        g.rect(hx - 2, hy - 8, 3, 2, lite); // moss tuft
    }
    g.rect(hx + 1, hy - 2, 4, 3, p.Y);
    g.rect(hx + 7, hy - 2, 2, 3, p.Y);
    g.set(hx + 2, hy - 2, "#ffffff"); // glowing eyes
    if (p.crown) {
        g.poly(
            [
                [hx - 5, hy - 8],
                [hx - 5, hy - 13],
                [hx - 2, hy - 10],
                [hx + 1, hy - 14],
                [hx + 4, hy - 10],
                [hx + 7, hy - 13],
                [hx + 7, hy - 8],
            ],
            "#ffd23f",
        );
        g.rect(hx - 5, hy - 9, 13, 1, "#c99a14");
        g.set(hx + 1, hy - 12, "#ff3b3b");
    }
    // front arm + weapon
    const sh = [33 + x + wide, 25 + y];
    const elbow = [(sh[0] + P.hand[0]) / 2, (sh[1] + P.hand[1]) / 2 + 2];
    if (kind === "oni") {
        const end = g.ray(P.hand[0], P.hand[1], P.ang, 14, 3, "#8a5a2b");
        g.ray(P.hand[0], P.hand[1], P.ang, 14, 1, "#b07a43");
        g.ell(end[0], end[1], 4, 4, "#6b4421");
        g.ell(end[0] - 1, end[1] - 1, 2, 2, "#8a5a2b");
        const r = (P.ang * Math.PI) / 180;
        [1.1, -1.1, 0].forEach((a) =>
            g.rect(
                end[0] + Math.cos(r + a) * 4 - 1,
                end[1] + Math.sin(r + a) * 4 - 1,
                2,
                2,
                p.W,
            ),
        ); // studs
    }
    if (kind === "samurai") {
        // katana
        const end = g.ray(P.hand[0], P.hand[1], P.ang, 17, 3, "#aab6c6");
        g.ray(P.hand[0], P.hand[1], P.ang, 17, 1, p.W);
        const r = (P.ang * Math.PI) / 180;
        g.rect(
            P.hand[0] + Math.cos(r) * 2 - 2,
            P.hand[1] + Math.sin(r) * 2 - 2,
            4,
            4,
            p.C,
        ); // guard
        g.rect(end[0] - 1, end[1] - 1, 2, 2, "#ffffff");
    }
    g.line(sh[0], sh[1], elbow[0], elbow[1], 5, mid);
    g.line(elbow[0], elbow[1], P.hand[0], P.hand[1], 4, shade(mid, 0.92));
    g.line(sh[0], sh[1] - 1, elbow[0], elbow[1] - 1, 1, lite);
    const f = kind === "giant" ? 7 : 5;
    g.rect(P.hand[0] - 2, P.hand[1] - 2, f, f, kind === "giant" ? dark : mid);
    g.rect(P.hand[0] - 2, P.hand[1] - 2, f, 1, lite);
}

export function drawEnemy(def, pose = "idle0") {
    const raw = makeBuf(SIZE);
    const g = scaled(raw, def.pal.crown ? 1 : 0.7);
    if (def.grid === "slime") slime(g, def.pal, pose);
    else if (def.grid === "wolf") wolf(g, def.pal, pose);
    else if (def.grid === "wisp") wisp(g, def.pal, pose);
    else brute(g, def.pal, pose, def.grid);
    smooth(raw);
    outline(raw, def.pal.aura, true);
    return toDataURL(raw);
}
