// Tiny pixel icons for the 6 equipment types, drawn with a canvas and tinted by the item's tier.
// o = outline, # = body, l = light, d = dark, L = gem shine, . = empty
const ART = {
    weapon: [
        "..........oo",
        ".........olo.",
        "........olo..",
        ".......olo...",
        "......olo....",
        ".o...olo.....",
        ".oo.olo......",
        "..oolo.......",
        "...ooo.......",
        "..odo........",
        ".odo.........",
        "oo...........",
    ].map((r) => r.slice(0, 12).padEnd(12, ".")),
    helmet: [
        "............",
        "...oooooo...",
        "..o######o..",
        ".o##llll##o.",
        ".o#l####l#o.",
        ".o########o.",
        ".o########o.",
        ".o#oo##oo#o.",
        ".oo#o..o#oo.",
        ".o#o....o#o.",
        ".oo......oo.",
        "............",
    ],
    armor: [
        "oo........oo",
        "o##o....o##o",
        "o###oooo###o",
        ".o########o.",
        ".o###ll###o.",
        ".o###ll###o.",
        ".o########o.",
        ".o###dd###o.",
        ".o########o.",
        "..oo####oo..",
        "....oooo....",
        "............",
    ],
    boots: [
        "............",
        "..oooo......",
        "..o##o......",
        "..o##o......",
        "..o#lo......",
        "..o##o......",
        "..o###oooo..",
        "..o#######o.",
        ".o#########o",
        ".o#l#######o",
        ".oooooooooo.",
        "............",
    ],
    ring: [
        "....oLLo....",
        "....oLLo....",
        "...oooooo...",
        "..o######o..",
        ".o##oooo##o.",
        ".o#o....o#o.",
        ".o#o....o#o.",
        ".o#o....o#o.",
        ".o##oooo##o.",
        "..o######o..",
        "...oooooo...",
        "............",
    ],
    pendant: [
        "o..........o",
        ".o........o.",
        "..o......o..",
        "...o....o...",
        "....o..o....",
        ".....oo.....",
        "....o##o....",
        "...o#LL#o...",
        "...o#LL#o...",
        "....o##o....",
        ".....oo.....",
        "............",
    ],
};
const mix = (hex, to, k) => {
    const a = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
        b = [1, 3, 5].map((i) => parseInt(to.slice(i, i + 2), 16));
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;
};
const cache = {};
/** data URL of the icon of a slot tinted with a colour ('#rrggbb', or 'rainbow'). */
export function itemIcon(slot, color) {
    const key = `${slot}|${color}`;
    if (cache[key]) return cache[key];
    const c = document.createElement("canvas");
    c.width = 12;
    c.height = 12;
    const g = c.getContext("2d");
    ART[slot].forEach((row, y) => {
        const base = color === "rainbow" ? null : color;
        const hue = Math.round((y / 12) * 300);
        for (let x = 0; x < 12; x++) {
            const ch = row[x];
            if (ch === ".") continue;
            let fill;
            if (ch === "o") fill = "#15112d";
            else if (base)
                fill =
                    ch === "l"
                        ? mix(base, "#ffffff", 0.5)
                        : ch === "d"
                          ? mix(base, "#000000", 0.45)
                          : ch === "L"
                            ? mix(base, "#ffffff", 0.8)
                            : base;
            else
                fill =
                    ch === "l"
                        ? `hsl(${hue},90%,78%)`
                        : ch === "d"
                          ? `hsl(${hue},80%,35%)`
                          : ch === "L"
                            ? "#fff"
                            : `hsl(${hue},90%,60%)`;
            g.fillStyle = fill;
            g.fillRect(x, y, 1, 1);
        }
    });
    return (cache[key] = c.toDataURL());
}
