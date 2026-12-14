// 48x48 hero sprites with poses. Faces right. Shown at 2x (96px) in lists and 3x (144px) in battle/modal.
// Poses: idle0, idle1, run0, run1, wind, strike, hurt
import {
    makeBuf,
    shade,
    lighten,
    smooth,
    outline,
    toDataURL,
    OUT,
} from "./pixbuf.js";
import { STYLE_OF } from "./data.js";

const SKIN = "#f6cba3";
const SKIN_L = "#ffe3c4";
const SKIN_D = "#d99a73";
const WRAP = "#e8e0d0";
const IRIS = { ninja: "#3a6ea5", legion: "#3f7f5f", ki: "#3a2a5a" };
export const HERO_SIZE = 48;

// per pose: body shift (dx, dy), feet [back, front], hands [back, front], weapon angle, cape swing
const POSES = {
    idle0: {
        dx: 0,
        dy: 0,
        feet: [
            [18, 46],
            [30, 46],
        ],
        hands: [
            [17, 34],
            [33, 32],
        ],
        ang: -50,
    },
    idle1: {
        dx: 0,
        dy: 1,
        feet: [
            [18, 46],
            [30, 46],
        ],
        hands: [
            [17, 35],
            [33, 33],
        ],
        ang: -45,
    },
    run0: {
        dx: 2,
        dy: 0,
        feet: [
            [13, 44],
            [34, 46],
        ],
        hands: [
            [15, 29],
            [33, 28],
        ],
        ang: -25,
        cape: 4,
    },
    run1: {
        dx: 2,
        dy: -1,
        feet: [
            [23, 46],
            [30, 42],
        ],
        hands: [
            [20, 32],
            [32, 33],
        ],
        ang: -30,
        cape: 4,
    },
    wind: {
        dx: -2,
        dy: 0,
        feet: [
            [16, 46],
            [32, 46],
        ],
        hands: [
            [16, 31],
            [22, 13],
        ],
        ang: -150,
        cape: 2,
    },
    strike: {
        dx: 3,
        dy: 1,
        feet: [
            [12, 46],
            [37, 46],
        ],
        hands: [
            [16, 28],
            [41, 27],
        ],
        ang: 10,
        cape: 3,
    },
    hurt: {
        dx: -3,
        dy: 0,
        feet: [
            [17, 46],
            [28, 46],
        ],
        hands: [
            [12, 23],
            [27, 21],
        ],
        ang: -100,
    },
};
export const HERO_POSES = Object.keys(POSES);

function leg(g, hip, foot, c, dark) {
    const kx = (hip[0] + foot[0]) / 2 + (foot[0] > hip[0] ? -1 : 1),
        ky = (hip[1] + foot[1]) / 2;
    g.line(hip[0], hip[1], kx, ky, 5, c);
    g.line(kx, ky, foot[0], foot[1] - 2, 4, c);
    g.line(hip[0] - 1, hip[1], kx - 1, ky, 1, dark);
    g.line(kx - 1, ky, foot[0] - 1, foot[1] - 2, 1, dark);
}

function legs(g, p, f, P) {
    const [bk, fr] = P.feet;
    const hipB = [21 + P.dx, 34 + P.dy],
        hipF = [27 + P.dx, 34 + P.dy];
    leg(g, hipB, bk, shade(p.P, 0.78), shade(p.P, 0.55));
    leg(g, hipF, fr, p.P, shade(p.P, 0.72));
    const boot = (x, y, c, back) => {
        const tall = f === "legion";
        g.rect(x - 3, y - (tall ? 8 : 4), 6, tall ? 8 : 4, c); // shaft
        g.rect(x - 3, y - 2, 9, 3, c); // foot
        g.rect(x + 3, y - 2, 3, 1, lighten(c, 0.25)); // toe cap highlight
        g.rect(x - 3, y + 1, 9, 1, shade(c, 0.6)); // sole
        if (tall) {
            g.rect(x - 3, y - 6, 6, 1, back ? shade(p.A, 0.7) : p.A);
            g.rect(x - 3, y - 3, 6, 1, back ? shade(p.A, 0.7) : p.A);
        }
        if (f === "ninja") {
            g.rect(x - 3, y - 4, 6, 1, WRAP);
            g.rect(x - 3, y - 6, 6, 1, back ? shade(WRAP, 0.8) : WRAP);
        }
    };
    boot(bk[0], bk[1], shade(p.B, 0.8), true);
    boot(fr[0], fr[1], p.B, false);
}

function back(g, p, f, P) {
    const x = P.dx,
        y = P.dy,
        fl = P.cape || 0;
    if (f === "legion" && p.K) {
        // cape flows further back when running
        g.poly(
            [
                [19 + x, 24 + y],
                [25 + x, 24 + y],
                [20 + x - fl, 42],
                [8 + x - fl * 2, 44],
                [12 + x - fl, 33],
            ],
            p.K,
        );
        g.poly(
            [
                [16 + x - fl, 36],
                [20 + x - fl, 42],
                [8 + x - fl * 2, 44],
                [11 + x - fl, 38],
            ],
            shade(p.K, 0.7),
        );
        g.line(21 + x, 26 + y, 17 + x - fl, 40, 1, lighten(p.K, 0.22));
    }
    if (f === "ninja") {
        // scarf tails (tapered, wave with movement)
        g.poly(
            [
                [19 + x, 22 + y],
                [22 + x, 25 + y],
                [14 + x - fl * 2, 28 + y + 1],
                [9 + x - fl * 2, 26 + y],
            ],
            p.A,
        );
        g.poly(
            [
                [16 + x, 24 + y],
                [20 + x, 25 + y],
                [12 + x - fl * 2, 31 + y],
                [9 + x - fl * 2, 30 + y],
            ],
            shade(p.A, 0.75),
        );
        g.line(19 + x, 23 + y, 11 + x - fl * 2, 26 + y, 1, lighten(p.A, 0.3));
    }
}

function torso(g, p, f, P) {
    const x = P.dx,
        y = P.dy;
    g.poly(
        [
            [20 + x, 24 + y],
            [30 + x, 24 + y],
            [31 + x, 34 + y],
            [19 + x, 34 + y],
        ],
        p.C,
    );
    g.rect(19 + x, 25 + y, 2, 9, shade(p.C, 0.78)); // back-side shade
    g.rect(29 + x, 25 + y, 1, 8, lighten(p.C, 0.2)); // rim light
    g.rect(22 + x, 29 + y, 1, 3, shade(p.C, 0.85)); // cloth folds
    g.rect(26 + x, 30 + y, 1, 3, shade(p.C, 0.85));
    if (f === "ninja") {
        g.rect(22 + x, 25 + y, 7, 7, p.c);
        g.rect(22 + x, 25 + y, 7, 1, lighten(p.c, 0.25)); // flak vest
        g.rect(24 + x, 27 + y, 3, 3, p.G);
        g.rect(24 + x, 27 + y, 3, 1, lighten(p.G, 0.35)); // plate
        g.rect(21 + x, 22 + y, 9, 3, p.A);
        g.rect(21 + x, 22 + y, 9, 1, lighten(p.A, 0.3)); // scarf
        g.rect(29 + x, 33 + y, 3, 3, p.c);
        g.rect(29 + x, 33 + y, 3, 1, lighten(p.c, 0.2)); // pouch
    }
    if (f === "legion") {
        g.rect(24 + x, 25 + y, 3, 9, WRAP);
        g.line(20 + x, 25 + y, 30 + x, 33 + y, 1, p.A);
        g.line(30 + x, 25 + y, 20 + x, 33 + y, 1, p.A); // harness
        g.rect(21 + x, 36 + y - 1, 4, 3, p.G);
        g.rect(21 + x, 35 + y, 4, 1, lighten(p.G, 0.3)); // hip gear box
        g.rect(28 + x, 36 + y - 1, 4, 3, shade(p.G, 0.8));
        g.rect(21 + x, 23 + y, 9, 2, lighten(p.C, 0.15)); // collar
    }
    if (f === "ki") {
        g.poly(
            [
                [23 + x, 24 + y],
                [28 + x, 24 + y],
                [25 + x, 30 + y],
            ],
            p.c,
        ); // open V neck
        g.poly(
            [
                [25 + x, 24 + y],
                [27 + x, 24 + y],
                [25 + x, 27 + y],
            ],
            SKIN,
        );
        g.rect(21 + x, 23 + y, 9, 1, lighten(p.C, 0.2));
    }
    g.rect(19 + x, 33 + y, 13, 2, p.A);
    g.rect(19 + x, 33 + y, 13, 1, lighten(p.A, 0.3)); // belt / sash
    if (f === "ki") {
        g.line(21 + x, 35 + y, 18 + x - (P.cape || 0), 41, 2, p.A);
        g.line(20 + x, 36 + y, 17 + x - (P.cape || 0), 41, 1, shade(p.A, 0.7));
    }
}

function arm(g, p, f, from, to, isBack) {
    const sleeve = isBack ? shade(p.C, 0.78) : p.C;
    const ex = (from[0] + to[0]) / 2 + (to[0] > from[0] ? -1 : 1),
        ey = (from[1] + to[1]) / 2 + 2; // elbow
    g.line(from[0], from[1], ex, ey, 4, sleeve);
    g.line(from[0], from[1] - 1, ex, ey - 1, 1, lighten(sleeve, 0.2));
    const skin = isBack ? SKIN_D : SKIN;
    if (f === "ki") {
        g.line(ex, ey, to[0], to[1], 3, skin);
        g.rect(
            to[0] - 3 + (to[0] > ex ? 1 : 0),
            to[1] - 2,
            3,
            2,
            isBack ? shade(p.A, 0.75) : p.A,
        ); // wristband
    } else if (f === "ninja") {
        g.line(ex, ey, to[0], to[1], 3, isBack ? shade(WRAP, 0.8) : WRAP);
        g.line(ex, ey + 1, to[0], to[1] + 1, 1, shade(WRAP, 0.65));
    } else g.line(ex, ey, to[0], to[1], 3, sleeve);
    g.rect(to[0] - 1, to[1] - 2, 4, 4, skin); // hand
    g.rect(to[0] + 1, to[1] - 2, 2, 1, isBack ? skin : SKIN_L);
}

function head(g, p, f, cx, cy, style, band) {
    const H = p.H,
        h = p.h,
        hl = lighten(p.H, 0.32);
    const strand = (x0, y0, x1, y1) =>
        g.line(cx + x0, cy + y0, cx + x1, cy + y1, 1, hl);
    const cap = () => {
        g.ell(cx - 1, cy - 3, 8, 6, H);
        g.rect(cx - 9, cy - 3, 5, 10, H);
        g.rect(cx - 9, cy + 2, 2, 6, h);
        g.poly(
            [
                [cx - 2, cy - 6],
                [cx + 9, cy - 5],
                [cx + 8, cy - 1],
                [cx + 6, cy - 4],
                [cx + 5, cy],
                [cx + 3, cy - 4],
                [cx, cy - 1],
            ],
            H,
        );
        g.rect(cx - 6, cy - 4, 8, 1, h);
        strand(-4, -7, 2, -8);
        strand(3, -7, 7, -5);
    };
    const spikes = (list) =>
        list.forEach(([x, y, tx, ty]) => {
            g.poly(
                [
                    [cx + x - 3, cy + y + 3],
                    [cx + x + 3, cy + y + 2],
                    [cx + tx, cy + ty],
                ],
                H,
            );
            g.line(cx + x, cy + y + 1, cx + tx, cy + ty + 1, 1, hl);
        });

    if (style !== "hood") {
        g.ell(cx + 1, cy + 1, 7, 7, SKIN);
        g.rect(cx - 6, cy + 2, 1, 4, SKIN_D);
        g.rect(cx - 3, cy + 7, 8, 1, SKIN_D); // jaw shade
        g.ell(cx - 4, cy + 2, 1, 2, SKIN_D); // ear
        const iris = p.E || IRIS[f];
        g.rect(cx + 2, cy + 1, 3, 4, "#ffffff");
        g.rect(cx + 3, cy + 1, 2, 4, iris);
        g.rect(cx + 4, cy + 2, 1, 2, OUT); // near eye
        g.set(cx + 3, cy + 2, lighten(iris, 0.6));
        g.rect(cx + 2, cy, 4, 1, shade(h, 0.7)); // highlight + lash line
        g.rect(cx + 7, cy + 1, 2, 3, "#ffffff");
        g.rect(cx + 8, cy + 1, 1, 3, iris);
        g.set(cx + 8, cy + 2, OUT); // far eye
        g.rect(cx + 2, cy - 2, 4, 1, shade(h, 0.8));
        g.rect(cx + 7, cy - 2, 2, 1, shade(h, 0.8)); // brows
        g.set(cx + 9, cy + 4, SKIN_D); // nose
        g.rect(cx + 6, cy + 6, 2, 1, "#b5605a"); // mouth
        g.rect(cx + 2, cy + 5, 2, 1, "#f0a496"); // blush
    }
    if (style === "spiky") {
        cap();
        spikes([
            [-7, -5, -14, -11],
            [-3, -8, -6, -14],
            [2, -9, 4, -15],
            [7, -7, 13, -12],
            [-8, 0, -15, -2],
        ]);
    }
    if (style === "short") {
        cap();
        spikes([
            [-6, -6, -10, -10],
            [-1, -8, 0, -12],
            [5, -7, 9, -10],
        ]);
    }
    if (style === "pony") {
        cap();
        g.poly(
            [
                [cx - 8, cy - 5],
                [cx - 14, cy - 4],
                [cx - 17, cy + 3],
                [cx - 14, cy + 11],
                [cx - 10, cy + 3],
            ],
            H,
        );
        g.poly(
            [
                [cx - 12, cy],
                [cx - 10, cy + 3],
                [cx - 14, cy + 10],
                [cx - 15, cy + 5],
            ],
            h,
        );
        g.rect(cx - 9, cy - 6, 3, 3, p.A);
    }
    if (style === "long") {
        cap();
        g.poly(
            [
                [cx - 9, cy - 3],
                [cx - 3, cy],
                [cx - 3, cy + 14],
                [cx - 8, cy + 17],
                [cx - 12, cy + 12],
            ],
            H,
        );
        g.poly(
            [
                [cx - 9, cy + 4],
                [cx - 6, cy + 6],
                [cx - 8, cy + 16],
                [cx - 11, cy + 12],
            ],
            h,
        );
        strand(-6, 3, -6, 14);
        spikes([
            [-3, -8, -6, -13],
            [4, -8, 7, -13],
        ]);
    }
    if (style === "bun") {
        cap();
        g.ell(cx - 5, cy - 10, 4, 3, H);
        g.rect(cx - 7, cy - 9, 6, 1, p.A);
        strand(-7, -12, -3, -12);
    }
    if (style === "mohawk") {
        g.ell(cx - 1, cy - 3, 7, 4, SKIN_D);
        g.poly(
            [
                [cx - 7, cy - 4],
                [cx - 4, cy - 12],
                [cx + 1, cy - 15],
                [cx + 7, cy - 11],
                [cx + 4, cy - 5],
            ],
            H,
        );
        g.poly(
            [
                [cx - 3, cy - 11],
                [cx, cy - 13],
                [cx, cy - 7],
            ],
            h,
        );
        strand(-2, -13, 4, -10);
    }
    if (style === "hood") {
        g.ell(cx - 1, cy, 10, 10, H);
        g.rect(cx - 11, cy, 5, 10, h);
        g.ell(cx + 3, cy + 2, 5, 5, SKIN);
        g.ell(cx + 3, cy - 1, 5, 2, shade(H, 0.7));
        const iris = p.E || "#ff3b3b";
        g.rect(cx + 2, cy + 1, 3, 2, iris);
        g.set(cx + 7, cy + 1, iris);
        g.set(cx + 3, cy + 1, "#ffffff");
        g.rect(cx + 1, cy + 4, 9, 4, p.A);
        g.rect(cx + 1, cy + 4, 9, 1, lighten(p.A, 0.3)); // face mask
    }
    if (band) {
        g.rect(cx - 8, cy - 4, 17, 2, p.A);
        g.rect(cx - 8, cy - 4, 17, 1, lighten(p.A, 0.3));
        g.rect(cx + 1, cy - 5, 5, 4, p.G);
        g.rect(cx + 1, cy - 5, 5, 1, lighten(p.G, 0.4));
        g.rect(cx + 3, cy - 4, 1, 2, p.c);
        g.poly(
            [
                [cx - 8, cy - 4],
                [cx - 14, cy],
                [cx - 13, cy + 2],
                [cx - 8, cy - 2],
            ],
            p.A,
        );
    }
}

function weapon(g, p, w, hand, backHand, ang, pose) {
    const [hx, hy] = hand;
    const dx = Math.cos((ang * Math.PI) / 180),
        dy = Math.sin((ang * Math.PI) / 180);
    if (w === "kunai") {
        g.ray(hx, hy, ang, 3, 2, OUT);
        const t = [hx + dx * 3, hy + dy * 3];
        g.ray(t[0], t[1], ang, 7, 2, p.W);
        g.ray(t[0], t[1], ang, 7, 1, "#ffffff");
        g.set(hx - dx * 2, hy - dy * 2 + 1, p.A);
        g.set(hx - dx * 3, hy - dy * 3 + 1, p.A);
    }
    if (w === "twin") {
        g.ray(hx, hy, ang, 13, 2, p.W);
        g.ray(hx, hy, ang, 13, 1, "#ffffff");
        g.ray(hx, hy, ang, 2, 3, p.G);
        g.ray(backHand[0], backHand[1], ang + 160, 10, 2, p.W);
        g.ray(backHand[0], backHand[1], ang + 160, 10, 1, "#ffffff");
    }
    if (w === "lance") {
        g.ray(hx, hy, ang + 180, 8, 2, shade(p.W, 0.8));
        const tip = g.ray(hx, hy, ang, 16, 2, p.W);
        g.poly(
            [
                [tip[0] - 2, tip[1] + 2],
                [tip[0] + 2, tip[1] + 2],
                [tip[0] + dx * 5, tip[1] + dy * 5],
            ],
            p.G,
        );
        g.ray(hx, hy, ang, 16, 1, "#ffffff");
    }
    if (w === "hammer") {
        const end = g.ray(hx, hy, ang, 12, 2, p.B);
        g.rect(end[0] - 4, end[1] - 4, 9, 7, p.G);
        g.rect(end[0] - 4, end[1] - 4, 9, 2, p.W);
        g.rect(end[0] - 4, end[1] + 2, 9, 1, shade(p.G, 0.6));
    }
    if (w === "staff") {
        g.ray(hx, hy, ang + 180, 10, 2, p.G);
        const end = g.ray(hx, hy, ang, 12, 2, p.G);
        g.ell(end[0], end[1], 2, 2, p.W);
        g.set(end[0], end[1] - 1, "#ffffff");
    }
    if (w === "fist" && (pose === "strike" || pose === "wind")) {
        const ox = pose === "strike" ? 4 : 0;
        g.ell(hx + ox, hy, 3, 3, p.G);
        g.ell(hx + ox, hy, 1, 1, "#ffffff");
    }
}

// ---- top-tier decoration (by rarity): SSR gold circlet, SSSR + red wings, SSSR+ crown and big rainbow-tipped wings ----
const TIER_OF = { SSR: 4, SSSR: 5, "SSSR+": 6 };
const RAINBOW = [
    "#ff4d4d",
    "#ffa63d",
    "#ffee3d",
    "#4dff7a",
    "#3dc8ff",
    "#b04dff",
];
function wings(g, P, tier) {
    const big = tier === 6;
    const sx = 20 + P.dx,
        sy = 25 + P.dy; // shoulder joint
    const body = big ? "#fff4c9" : "#c93a4b",
        edge = big ? "#ffd23f" : "#7d1626",
        lite = big ? "#ffffff" : "#ff8a96";
    const n = big ? 5 : 3,
        reach = big ? 17 : 11,
        rise = big ? 18 : 12;
    for (let i = 0; i < n; i++) {
        // feathers fan out, from the top one down
        const k = i / (n - 1);
        const ex = sx - reach + k * (big ? 7 : 4),
            ey = sy - rise + k * (rise + (big ? 4 : 2));
        const tip = big ? RAINBOW[(i + 1) % 6] : edge;
        g.poly(
            [
                [sx, sy - 2 + k * 3],
                [sx - 3, sy + k * 5],
                [ex, ey + 2],
                [ex - 2, ey],
            ],
            body,
        );
        g.line(sx - 1, sy - 1 + k * 3, ex, ey, 1, lite);
        g.set(ex, ey, tip);
        g.set(ex - 1, ey, tip);
        g.set(ex, ey + 1, tip);
    }
    g.poly(
        [
            [sx + 1, sy - 3],
            [sx - 4, sy - 2],
            [sx - 4, sy + 5],
            [sx + 1, sy + 4],
        ],
        body,
    ); // wing base
    g.line(sx - 4, sy - 2, sx - 4, sy + 5, 1, edge);
}
function crown(g, hx, hy, tier) {
    const gold = "#ffd23f",
        gl = "#fff2a6",
        gd = "#b07d12";
    if (tier === 4) {
        g.rect(hx - 5, hy - 6, 11, 1, gold);
        g.set(hx + 1, hy - 7, "#7ff0ff");
        g.rect(hx - 5, hy - 5, 11, 1, gd);
        return;
    }
    if (tier === 5) {
        g.rect(hx - 5, hy - 6, 11, 1, gold);
        g.rect(hx - 5, hy - 5, 11, 1, gd);
        g.set(hx - 3, hy - 7, gold);
        g.set(hx + 1, hy - 8, gold);
        g.set(hx + 1, hy - 7, gold);
        g.set(hx + 5, hy - 7, gold);
        g.set(hx + 1, hy - 7, "#ff4d6d");
        return;
    }
    // SSSR+: a tall five-point crown with rainbow gems
    g.rect(hx - 5, hy - 7, 11, 2, gold);
    g.rect(hx - 5, hy - 5, 11, 1, gd);
    for (const x of [-5, -2, 1, 4, 6]) {
        g.set(hx + x, hy - 8, gold);
        g.set(hx + x, hy - 9, gl);
    }
    RAINBOW.slice(0, 5).forEach((c, i) => g.set(hx - 4 + i * 2, hy - 6, c));
}

const rgb = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
// basic style: flat colours. Every shaded or highlighted tone snaps back to the hero's base colours, so there is no
// shading, no glints and no soft outline: a simple, clean, older look shared by all C, UC and R heroes.
function flatten(g, p) {
    const base = [
        ...Object.values(p).filter(
            (v) => typeof v === "string" && v[0] === "#",
        ),
        SKIN,
        WRAP,
        "#ffffff",
    ].map((h) => [h, rgb(h)]);
    const cache = new Map();
    g.b.forEach((c, i) => {
        if (!c || c[0] !== "#") return;
        if (!cache.has(c)) {
            const [r, gr, b] = rgb(c);
            let best = null,
                bd = 1e9;
            for (const [h, [R, G, B]] of base) {
                const d = (r - R) ** 2 + (gr - G) ** 2 + (b - B) ** 2;
                if (d < bd) {
                    bd = d;
                    best = h;
                }
            }
            cache.set(c, bd < 80 * 80 ? best : c);
        }
        g.b[i] = cache.get(c);
    });
}

// improved style (SR, SSR): cel shading with a bright rim light on top edges and a deeper shadow on the bottom edges,
// a shoulder guard, and for SSR gold trim and a gold belt buckle
function polish(g) {
    const { S } = g,
        src = g.b.slice();
    const at = (x, y) =>
        x >= 0 && y >= 0 && x < S && y < S ? src[y * S + x] : null;
    for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
            const c = src[y * S + x];
            if (!c || c[0] !== "#") continue;
            if (!at(x, y - 1) || !at(x + 1, y - 1))
                g.b[y * S + x] = lighten(c, 0.26); // rim light
            else if (!at(x, y + 1) || !at(x - 1, y + 1))
                g.b[y * S + x] = shade(c, 0.8); // core shadow
        }
}

// best style (SSSR, SSSR+): everything the improved style has, plus a stronger rim light, armour on both shoulders,
// a gold chest emblem and a ring of sparkles floating around the hero (white-gold for SSSR, rainbow for SSSR+)
function seeded(str) {
    let h = 2166136261;
    for (const ch of str) {
        h ^= ch.charCodeAt(0);
        h = Math.imul(h, 16777619);
    }
    return () => {
        h ^= h << 13;
        h ^= h >>> 17;
        h ^= h << 5;
        return ((h >>> 0) % 10000) / 10000;
    };
}
function brilliance(g, hero, p, P) {
    const bx = 21 + P.dx,
        by = 25 + P.dy; // back shoulder
    g.ell(bx, by, 3, 2, shade(p.A, 0.8));
    g.rect(bx - 2, by - 1, 4, 1, lighten(p.A, 0.2));
    g.rect(bx - 3, by + 2, 6, 1, "#d9a21b");
    const cx = 25 + P.dx,
        cy = 29 + P.dy; // chest emblem: a small gold diamond
    g.set(cx, cy - 1, "#fff2a6");
    g.rect(cx - 1, cy, 3, 1, "#ffd23f");
    g.set(cx, cy + 1, "#b07d12");
}
function sparkles(g, hero) {
    const { S } = g,
        rnd = seeded(hero.id + "s"),
        rainbow = hero.rarity === "SSSR+";
    const taken = (x, y) => {
        for (let j = -3; j <= 3; j++)
            for (let i = -3; i <= 3; i++) {
                const xx = x + i,
                    yy = y + j;
                if (xx >= 0 && yy >= 0 && xx < S && yy < S && g.b[yy * S + xx])
                    return true;
            }
        return false;
    };
    const cols = rainbow
        ? ["#ff4d4d", "#ffa63d", "#ffee3d", "#4dff7a", "#3dc8ff", "#b04dff"]
        : ["#ffffff", "#fff2a6", "#ff9aa8"];
    let placed = 0;
    for (let tries = 0; tries < 200 && placed < 7; tries++) {
        const x = 2 + Math.floor(rnd() * (S - 4)),
            y = 2 + Math.floor(rnd() * (S - 4));
        if (g.b[y * S + x] || taken(x, y) || (x < 12 && y > 18)) continue; // keep clear of the body, and of the wings' corner
        const c = cols[placed % cols.length];
        g.set(x, y, "#fff");
        g.set(x - 1, y, c);
        g.set(x + 1, y, c);
        g.set(x, y - 1, c);
        g.set(x, y + 1, c);
        placed++;
    }
}

function gear(g, p, P, tier) {
    const sx = 29 + P.dx,
        sy = 25 + P.dy; // front shoulder
    g.ell(sx, sy, 3, 2, p.A);
    g.rect(sx - 2, sy - 1, 4, 1, lighten(p.A, 0.35));
    g.rect(sx - 3, sy + 1, 6, 1, shade(p.A, 0.7));
    if (tier >= 4) {
        // SSR: gold trim
        g.rect(sx - 3, sy + 2, 6, 1, "#ffd23f");
        g.set(sx, sy - 2, "#fff2a6");
        g.rect(24 + P.dx, 33 + P.dy, 3, 2, "#ffd23f");
        g.set(25 + P.dx, 33 + P.dy, "#fff2a6"); // belt buckle
    }
}

export function drawHero(hero, pose = "idle0") {
    const { look, faction: f } = hero;
    const p = look.pal;
    const P = POSES[pose];
    const g = makeBuf(HERO_SIZE);
    const hx = 25 + P.dx,
        hy = 14 + P.dy;
    const tier = TIER_OF[hero.rarity] || 0;
    if (tier >= 5) wings(g, P, tier);
    back(g, p, f, P);
    arm(g, p, f, [21 + P.dx, 26 + P.dy], P.hands[0], true);
    legs(g, p, f, P);
    torso(g, p, f, P);
    head(g, p, f, hx, hy, look.head, look.band);
    if (tier >= 4) crown(g, hx, hy + 2, tier);
    if (look.weapon !== "fist" || pose === "idle0" || pose === "idle1")
        weapon(g, p, look.weapon, P.hands[1], P.hands[0], P.ang, pose);
    arm(g, p, f, [29 + P.dx, 26 + P.dy], P.hands[1], false);
    if (look.weapon === "fist")
        weapon(g, p, "fist", P.hands[1], P.hands[0], P.ang, pose);
    smooth(g);
    const style = STYLE_OF[hero.rarity];
    if (style !== "basic") {
        gear(g, p, P, tier);
        polish(g);
    }
    if (style === "best") {
        brilliance(g, hero, p, P);
        polish(g);
    } // a second pass makes the rim light stronger
    smooth(g);
    if (style === "basic") {
        flatten(g, p);
        outline(g, null, false);
    } // flat colours, plain dark outline
    else outline(g, look.aura, true);
    if (style === "best") sparkles(g, hero); // drawn after the outline so they stay crisp
    return toDataURL(g);
}
