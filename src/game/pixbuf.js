// Tiny pixel-buffer toolkit shared by hero and enemy art.
export const OUT = "#1a1020";

export function makeBuf(S = 32) {
    const b = new Array(S * S).fill(null);
    const set = (x, y, c) => {
        x = Math.round(x);
        y = Math.round(y);
        if (c && x >= 0 && y >= 0 && x < S && y < S) b[y * S + x] = c;
    };
    const rect = (x, y, w, h, c) => {
        for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) set(x + i, y + j, c);
    };
    const ell = (cx, cy, rx, ry, c) => {
        for (let y = -ry; y <= ry; y++)
            for (let x = -rx; x <= rx; x++)
                if ((x * x) / (rx * rx + 0.5) + (y * y) / (ry * ry + 0.5) <= 1)
                    set(cx + x, cy + y, c);
    };
    const poly = (pts, c) => {
        const ys = pts.map((p) => p[1]);
        for (
            let y = Math.floor(Math.min(...ys));
            y <= Math.ceil(Math.max(...ys));
            y++
        ) {
            const xs = [];
            for (let i = 0; i < pts.length; i++) {
                const [x0, y0] = pts[i],
                    [x1, y1] = pts[(i + 1) % pts.length];
                if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y))
                    xs.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0));
            }
            xs.sort((a, c2) => a - c2);
            for (let k = 0; k < xs.length; k += 2)
                for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++)
                    set(x, y, c);
        }
    };
    const line = (x0, y0, x1, y1, w, c) => {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let i = 0; i <= n; i++) {
            const x = x0 + ((x1 - x0) * i) / n,
                y = y0 + ((y1 - y0) * i) / n;
            rect(
                Math.round(x - (w - 1) / 2),
                Math.round(y - (w - 1) / 2),
                w,
                w,
                c,
            );
        }
    };
    // a line from (x,y) going `len` pixels at `deg` degrees (0 = right, -90 = up)
    const ray = (x, y, deg, len, w, c) => {
        const r = (deg * Math.PI) / 180;
        line(x, y, x + Math.cos(r) * len, y + Math.sin(r) * len, w, c);
        return [x + Math.cos(r) * len, y + Math.sin(r) * len];
    };
    return { S, b, set, rect, ell, poly, line, ray };
}

export function shade(hex, amt = 0.72) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * amt),
        g = Math.round(((n >> 8) & 255) * amt),
        b = Math.round((n & 255) * amt);
    return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function outline(g, aura, soft = false) {
    const { S } = g;
    const ring = (src, color, dither) => {
        const at = (x, y) =>
            x >= 0 && y >= 0 && x < S && y < S ? src[y * S + x] : null;
        for (let y = 0; y < S; y++)
            for (let x = 0; x < S; x++) {
                if (at(x, y) || (dither && (x + y) % 2 !== 0)) continue;
                const n =
                    at(x - 1, y) ||
                    at(x + 1, y) ||
                    at(x, y - 1) ||
                    at(x, y + 1);
                if (n) g.set(x, y, soft && !dither ? shade(n, 0.38) : color);
            }
    };
    ring(g.b.slice(), OUT, false);
    if (aura) ring(g.b.slice(), aura, true); // dithered energy aura
}

export function toDataURL(g) {
    const cv = document.createElement("canvas");
    cv.width = g.S;
    cv.height = g.S;
    const ctx = cv.getContext("2d");
    g.b.forEach((c, i) => {
        if (c) {
            ctx.fillStyle = c;
            ctx.fillRect(i % g.S, Math.floor(i / g.S), 1, 1);
        }
    });
    return cv.toDataURL();
}
export function lighten(hex, amt = 0.25) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.min(255, Math.round(v + (255 - v) * amt));
    const r = f((n >> 16) & 255),
        g = f((n >> 8) & 255),
        b = f(n & 255);
    return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
export function smooth(g) {
    const { S } = g;
    const at = (src, x, y) =>
        x >= 0 && y >= 0 && x < S && y < S ? src[y * S + x] : null;
    const src = g.b.slice();
    for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
            const c = src[y * S + x];
            const L = at(src, x - 1, y),
                R = at(src, x + 1, y),
                U = at(src, x, y - 1),
                D = at(src, x, y + 1);
            if (c && !L && !R && !U && !D)
                g.b[y * S + x] = null; // isolated speck
            else if (!c && L && R)
                g.b[y * S + x] = L; // 1px horizontal gap
            else if (!c && U && D) g.b[y * S + x] = U; // 1px vertical gap
        }
}
