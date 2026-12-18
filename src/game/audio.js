// Sound + music for Pixel Realms, 100% synthesised with the Web Audio API (no audio files to download or license).
//
//  - Music: a small chiptune sequencer. Every world has its own track (scale, tempo, instruments), plus a faster
//    boss version of each world track, a calm home theme and a mystic summon theme.
//  - SFX: hits, crits, kills, skills, wave clear, defeat, chests, level up and the summon reveal (rises with the rarity).
//  - Browsers only allow sound after a click or key press, so the first press "unlocks" audio and the music starts then.
//  - The note/sound code only needs a context + a destination, so tests can render it offline (renderTrack / renderSfx).

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));

// ---------- musical material ----------
const SCALES = {
    minor: [0, 2, 3, 5, 7, 8, 10],
    major: [0, 2, 4, 5, 7, 9, 11],
    lydian: [0, 2, 4, 6, 7, 9, 11],
    phrygian: [0, 1, 3, 5, 7, 8, 10],
    phrygDom: [0, 1, 4, 5, 7, 8, 10],
    harmMinor: [0, 2, 3, 5, 7, 8, 11],
    hirajoshi: [0, 2, 3, 7, 8],
    dorian: [0, 2, 3, 5, 7, 9, 10],
    wholeTone: [0, 2, 4, 6, 8, 10],
};

// bpm, root (midi note), scale, prog (scale degrees of the 4 chords), pad/arp/lead/bass volumes, drums 0 none / 1 light / 2 driving
const BASE = {
    home: {
        bpm: 88,
        root: 57,
        scale: "minor",
        prog: [0, 5, 3, 4],
        pad: 0.05,
        arp: 0.045,
        arpEvery: 2,
        arpType: "triangle",
        lead: "triangle",
        leadVol: 0.12,
        density: 0.35,
        bass: "triangle",
        bassVol: 0.16,
        drums: 0,
        seed: 1,
    },
    summon: {
        bpm: 76,
        root: 52,
        scale: "lydian",
        prog: [0, 4, 5, 3],
        pad: 0.07,
        arp: 0.05,
        arpEvery: 1,
        arpType: "sine",
        lead: "sine",
        leadVol: 0.1,
        density: 0.3,
        bass: "sine",
        bassVol: 0.14,
        drums: 0,
        seed: 2,
    },
    w0: {
        bpm: 112,
        root: 50,
        scale: "hirajoshi",
        prog: [0, 2, 3, 1],
        pad: 0,
        arp: 0.035,
        arpEvery: 4,
        arpType: "pulse",
        lead: "pulse",
        leadVol: 0.1,
        density: 0.55,
        bass: "triangle",
        bassVol: 0.2,
        drums: 1,
        seed: 10,
    }, // Ember Village
    w1: {
        bpm: 104,
        root: 48,
        scale: "minor",
        prog: [0, 5, 2, 4],
        pad: 0,
        arp: 0,
        arpEvery: 4,
        arpType: "square",
        lead: "square",
        leadVol: 0.09,
        density: 0.5,
        bass: "square",
        bassVol: 0.12,
        drums: 1,
        seed: 11,
    }, // Great Wall
    w2: {
        bpm: 126,
        root: 53,
        scale: "major",
        prog: [0, 4, 5, 3],
        pad: 0,
        arp: 0.04,
        arpEvery: 2,
        arpType: "triangle",
        lead: "square",
        leadVol: 0.08,
        density: 0.7,
        bass: "triangle",
        bassVol: 0.16,
        drums: 1,
        seed: 12,
    }, // Sky Arena
    w3: {
        bpm: 98,
        root: 55,
        scale: "lydian",
        prog: [0, 4, 1, 5],
        pad: 0.06,
        arp: 0.06,
        arpEvery: 2,
        arpType: "sine",
        lead: "sine",
        leadVol: 0.14,
        density: 0.4,
        bass: "triangle",
        bassVol: 0.16,
        drums: 1,
        dv: 0.6,
        seed: 13,
    }, // Frozen Peaks
    w4: {
        bpm: 82,
        root: 43,
        scale: "phrygian",
        prog: [0, 1, 3, 0],
        pad: 0.07,
        arp: 0,
        arpEvery: 4,
        arpType: "sine",
        lead: "sawtooth",
        leadVol: 0.06,
        density: 0.3,
        bass: "sawtooth",
        bassVol: 0.12,
        drums: 1,
        dv: 0.7,
        seed: 14,
    }, // Haunted Marsh
    w5: {
        bpm: 108,
        root: 50,
        scale: "phrygDom",
        prog: [0, 1, 0, 3],
        pad: 0,
        arp: 0.035,
        arpEvery: 2,
        arpType: "pulse",
        lead: "pulse",
        leadVol: 0.1,
        density: 0.6,
        bass: "triangle",
        bassVol: 0.2,
        drums: 1,
        seed: 15,
    }, // Crimson Dunes
    w6: {
        bpm: 138,
        root: 45,
        scale: "harmMinor",
        prog: [0, 5, 3, 4],
        pad: 0,
        arp: 0,
        arpEvery: 4,
        arpType: "square",
        lead: "sawtooth",
        leadVol: 0.075,
        density: 0.75,
        bass: "sawtooth",
        bassVol: 0.14,
        drums: 2,
        seed: 16,
    }, // Volcano Core
    w7: {
        bpm: 92,
        root: 52,
        scale: "dorian",
        prog: [0, 3, 5, 4],
        pad: 0.06,
        arp: 0.05,
        arpEvery: 2,
        arpType: "sine",
        lead: "triangle",
        leadVol: 0.1,
        density: 0.45,
        bass: "triangle",
        bassVol: 0.15,
        drums: 1,
        dv: 0.6,
        seed: 17,
    }, // Crystal Caverns
    w8: {
        bpm: 78,
        root: 46,
        scale: "wholeTone",
        prog: [0, 2, 4, 1],
        pad: 0.08,
        arp: 0.04,
        arpEvery: 4,
        arpType: "sine",
        lead: "sine",
        leadVol: 0.11,
        density: 0.35,
        bass: "sine",
        bassVol: 0.17,
        drums: 0,
        seed: 18,
    }, // Sunken Abyss
    w9: {
        bpm: 144,
        root: 43,
        scale: "phrygDom",
        prog: [0, 1, 5, 4],
        pad: 0.03,
        arp: 0.04,
        arpEvery: 2,
        arpType: "square",
        lead: "sawtooth",
        leadVol: 0.08,
        density: 0.8,
        bass: "sawtooth",
        bassVol: 0.15,
        drums: 2,
        seed: 19,
    }, // Void Citadel
};
export const TRACK_IDS = [
    ...Object.keys(BASE),
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `boss${i}`),
];

// a boss track is the world's track played faster, with driving drums and a busier lead
export function trackFor(id) {
    const m = /^boss(\d)$/.exec(id);
    const t = m
        ? {
              ...BASE[`w${m[1]}`],
              bpm: Math.round(BASE[`w${m[1]}`].bpm * 1.22),
              drums: 2,
              dv: 1,
              density: Math.min(0.9, BASE[`w${m[1]}`].density + 0.25),
              arp: 0.045,
              arpEvery: 1,
              leadVol: BASE[`w${m[1]}`].leadVol * 1.2,
              seed: BASE[`w${m[1]}`].seed + 100,
          }
        : BASE[id] || BASE.home;
    return { ...t, notes: SCALES[t.scale] };
}

const mulberry32 = (a) => () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------- low level voices ----------
const noiseBufs = new WeakMap();
const pulseWaves = new WeakMap();
function noiseBuffer(ctx) {
    let b = noiseBufs.get(ctx);
    if (!b) {
        b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        noiseBufs.set(ctx, b);
    }
    return b;
}
function pulseWave(ctx, duty) {
    let m = pulseWaves.get(ctx);
    if (!m) {
        m = {};
        pulseWaves.set(ctx, m);
    }
    if (!m[duty]) {
        const N = 32,
            real = new Float32Array(N),
            imag = new Float32Array(N);
        for (let n = 1; n < N; n++)
            real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
        m[duty] = ctx.createPeriodicWave(real, imag);
    }
    return m[duty];
}

// one oscillator note: o = { f, to, dur, type, vol, a, r, duty, lp }
function voice(ctx, dest, t, o) {
    const dur = Math.max(0.02, o.dur),
        a = Math.min(o.a ?? 0.005, dur * 0.8),
        r = o.r ?? 0.04,
        vol = o.vol ?? 0.2;
    const osc = ctx.createOscillator();
    if (o.type === "pulse") osc.setPeriodicWave(pulseWave(ctx, o.duty || 0.25));
    else osc.type = o.type || "square";
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to)
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + r);
    let node = osc;
    if (o.lp) {
        const f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.setValueAtTime(o.lp, t);
        osc.connect(f);
        node = f;
    }
    node.connect(g);
    g.connect(dest);
    osc.start(t);
    osc.stop(t + dur + r + 0.03);
}

// filtered noise burst: o = { dur, vol, type, f, to, q, a }
function noise(ctx, dest, t, o) {
    const dur = Math.max(0.02, o.dur),
        vol = o.vol ?? 0.2;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = o.type || "lowpass";
    f.Q.value = o.q ?? 0.7;
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.to)
        f.frequency.exponentialRampToValueAtTime(Math.max(30, o.to), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (o.a ?? 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.03);
}

// ---------- music: one bar at a time ----------
export const barSeconds = (tr) => (60 / tr.bpm) * 4;

export function scheduleBar(ctx, dest, tr, bar, t0) {
    const sd = 60 / tr.bpm / 4; // one 16th note
    const n = tr.notes.length;
    const deg = (d) =>
        tr.root + tr.notes[((d % n) + n) % n] + 12 * Math.floor(d / n);
    const cd = tr.prog[bar % tr.prog.length];
    const chord = [deg(cd), deg(cd + 2), deg(cd + 4)];
    const rng = mulberry32(tr.seed * 1000 + (bar % 16));
    const dv = tr.dv ?? 1;

    if (tr.pad)
        chord.forEach((m) =>
            voice(ctx, dest, t0, {
                f: mtof(m),
                dur: 16 * sd,
                type: "triangle",
                vol: tr.pad,
                a: 0.35,
                r: 0.5,
            }),
        );

    // bass
    const root = deg(cd) - 12;
    if (tr.drums === 2) {
        for (let s = 0; s < 16; s += 2)
            voice(ctx, dest, t0 + s * sd, {
                f: mtof(s % 8 === 6 ? chord[2] - 12 : root),
                dur: sd * 1.7,
                type: tr.bass,
                vol: tr.bassVol,
                lp: 900,
                r: 0.03,
            });
    } else if (tr.drums === 1) {
        [0, 6, 8, 12].forEach((s) =>
            voice(ctx, dest, t0 + s * sd, {
                f: mtof(s === 12 ? chord[1] - 12 : root),
                dur: sd * 3.2,
                type: tr.bass,
                vol: tr.bassVol,
                lp: 900,
                r: 0.05,
            }),
        );
    } else {
        [0, 8].forEach((s) =>
            voice(ctx, dest, t0 + s * sd, {
                f: mtof(root),
                dur: sd * 7,
                type: tr.bass,
                vol: tr.bassVol,
                a: 0.02,
                r: 0.2,
            }),
        );
    }

    // arpeggio on the chord tones
    if (tr.arp) {
        for (let s = 0; s < 16; s += tr.arpEvery) {
            const k = (s / tr.arpEvery) | 0;
            const m = chord[k % 3] + 12 + (k % 6 >= 3 ? 12 : 0);
            voice(ctx, dest, t0 + s * sd, {
                f: mtof(m),
                dur: sd * tr.arpEvery * 0.8,
                type: tr.arpType,
                vol: tr.arp,
                duty: 0.125,
                r: 0.06,
            });
        }
    }

    // lead melody: a seeded random walk that lands on chord tones on the strong beats
    let d = cd + n + [0, 2, 4][(rng() * 3) | 0];
    for (let s = 0; s < 16; s++) {
        const strong = s % 8 === 0,
            beat = s % 4 === 0;
        const p = strong
            ? 0.95
            : beat
              ? 0.8 * tr.density + 0.15
              : s % 2 === 0
                ? 0.55 * tr.density
                : 0.28 * tr.density;
        if (rng() > p) continue;
        if (strong) d = cd + n + [0, 2, 4][(rng() * 3) | 0];
        else d += [-2, -1, -1, 0, 1, 1, 2][(rng() * 7) | 0];
        d = Math.max(cd + n - 3, Math.min(cd + n + 6, d));
        const len = [1, 1, 2, 2, 3][(rng() * 5) | 0];
        voice(ctx, dest, t0 + s * sd, {
            f: mtof(deg(d)),
            dur: sd * len * 0.9,
            type: tr.lead,
            vol: tr.leadVol,
            duty: 0.25,
            r: 0.06,
            a: tr.lead === "sine" || tr.lead === "triangle" ? 0.012 : 0.004,
        });
        s += len - 1;
    }

    // drums
    if (tr.drums) {
        const kick = tr.drums === 2 ? [0, 3, 8, 10] : [0, 8],
            snare = tr.drums === 2 ? [4, 12, 15] : [4, 12];
        kick.forEach((s) =>
            voice(ctx, dest, t0 + s * sd, {
                f: 150,
                to: 45,
                dur: 0.11,
                type: "sine",
                vol: 0.4 * dv,
                a: 0.002,
                r: 0.05,
            }),
        );
        snare.forEach((s, i) => {
            const ghost = s === 15 ? 0.45 : 1;
            noise(ctx, dest, t0 + s * sd, {
                dur: 0.12,
                vol: 0.17 * dv * ghost,
                type: "bandpass",
                f: 1800,
                q: 0.8,
            });
            if (i < 2)
                voice(ctx, dest, t0 + s * sd, {
                    f: 200,
                    to: 120,
                    dur: 0.07,
                    type: "triangle",
                    vol: 0.14 * dv,
                    r: 0.03,
                });
        });
        for (let s = 0; s < 16; s += tr.drums === 2 ? 1 : 2)
            noise(ctx, dest, t0 + s * sd, {
                dur: s === 14 ? 0.08 : 0.03,
                vol: (s % 2 ? 0.045 : 0.075) * dv,
                type: "highpass",
                f: 7000,
            });
    }
}

// ---------- sound effects ----------
const NOTE = {
    C4: 60,
    E4: 64,
    G4: 67,
    A4: 69,
    C5: 72,
    D5: 74,
    E5: 76,
    G5: 79,
    A5: 81,
    C6: 84,
    E6: 88,
    G6: 91,
};
const arp = (ctx, dest, t, notes, step, o) =>
    notes.forEach((m, i) =>
        voice(ctx, dest, t + i * step, {
            f: mtof(m),
            dur: o.dur ?? step * 1.2,
            type: o.type || "square",
            vol: o.vol ?? 0.15,
            r: o.r ?? 0.08,
            a: 0.004,
        }),
    );
const chordAt = (ctx, dest, t, notes, dur, o) =>
    notes.forEach((m) =>
        voice(ctx, dest, t, {
            f: mtof(m),
            dur,
            type: o.type || "sawtooth",
            vol: o.vol ?? 0.07,
            a: o.a ?? 0.01,
            r: o.r ?? 0.4,
            lp: o.lp ?? 2400,
        }),
    );

export const SFX_NAMES = [
    "click",
    "hit",
    "crit",
    "hurt",
    "kill",
    "bossKill",
    "heroDown",
    "ultCast",
    "ultAoe",
    "ultSlam",
    "ultHeal",
    "ultFinale",
    "bossAppear",
    "waveClear",
    "bossClear",
    "waveFail",
    "chest",
    "levelup",
    "upgrade",
    "summonCharge",
    "reveal",
];
const MIN_GAP = {
    hit: 40,
    crit: 60,
    hurt: 90,
    kill: 70,
    ultAoe: 200,
    ultSlam: 200,
    ultHeal: 200,
    click: 30,
}; // ms between two plays of the same sound

export function playSfx(ctx, dest, name, t, arg = 0) {
    switch (name) {
        case "click":
            voice(ctx, dest, t, {
                f: 660,
                to: 990,
                dur: 0.035,
                type: "square",
                vol: 0.1,
                r: 0.03,
            });
            break;
        case "hit":
            noise(ctx, dest, t, {
                dur: 0.06,
                vol: 0.2,
                type: "bandpass",
                f: 2200,
                q: 0.9,
            });
            voice(ctx, dest, t, {
                f: 190,
                to: 70,
                dur: 0.09,
                type: "sine",
                vol: 0.3,
                r: 0.03,
            });
            break;
        case "crit":
            playSfx(ctx, dest, "hit", t);
            voice(ctx, dest, t + 0.01, {
                f: 1320,
                dur: 0.045,
                type: "square",
                vol: 0.1,
                r: 0.03,
            });
            voice(ctx, dest, t + 0.055, {
                f: 1760,
                dur: 0.07,
                type: "square",
                vol: 0.1,
                r: 0.05,
            });
            break;
        case "hurt":
            voice(ctx, dest, t, {
                f: 130,
                to: 48,
                dur: 0.14,
                type: "sine",
                vol: 0.36,
                r: 0.04,
            });
            noise(ctx, dest, t, {
                dur: 0.1,
                vol: 0.14,
                type: "lowpass",
                f: 700,
            });
            break;
        case "kill":
            voice(ctx, dest, t, {
                f: 520,
                to: 150,
                dur: 0.14,
                type: "square",
                vol: 0.15,
                r: 0.04,
            });
            noise(ctx, dest, t, {
                dur: 0.07,
                vol: 0.12,
                type: "highpass",
                f: 4000,
            });
            break;
        case "bossKill":
            playSfx(ctx, dest, "kill", t);
            voice(ctx, dest, t, {
                f: 95,
                to: 28,
                dur: 0.7,
                type: "sine",
                vol: 0.55,
                r: 0.2,
            });
            noise(ctx, dest, t, {
                dur: 0.7,
                vol: 0.3,
                type: "lowpass",
                f: 1500,
                to: 150,
            });
            break;
        case "heroDown":
            voice(ctx, dest, t, {
                f: 440,
                to: 110,
                dur: 0.5,
                type: "triangle",
                vol: 0.22,
                r: 0.1,
            });
            break;
        case "ultCast":
            voice(ctx, dest, t, {
                f: 220,
                to: 880,
                dur: 0.32,
                type: "sawtooth",
                vol: 0.12,
                lp: 2600,
                r: 0.05,
            });
            arp(
                ctx,
                dest,
                t + 0.05,
                [NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6],
                0.07,
                { type: "triangle", vol: 0.12 },
            );
            break;
        case "ultAoe":
            noise(ctx, dest, t, {
                dur: 0.7,
                vol: 0.34,
                type: "lowpass",
                f: 3500,
                to: 250,
                q: 1.2,
            });
            voice(ctx, dest, t, {
                f: 90,
                to: 35,
                dur: 0.55,
                type: "sine",
                vol: 0.5,
                r: 0.1,
            });
            break;
        case "ultSlam":
            voice(ctx, dest, t, {
                f: 150,
                to: 32,
                dur: 0.55,
                type: "sine",
                vol: 0.62,
                r: 0.12,
            });
            noise(ctx, dest, t, {
                dur: 0.4,
                vol: 0.32,
                type: "lowpass",
                f: 1400,
                to: 120,
            });
            voice(ctx, dest, t, {
                f: 1100,
                to: 110,
                dur: 0.09,
                type: "square",
                vol: 0.12,
                r: 0.03,
            });
            break;
        case "ultHeal":
            arp(
                ctx,
                dest,
                t,
                [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6],
                0.075,
                { type: "triangle", vol: 0.15, dur: 0.14 },
            );
            voice(ctx, dest, t + 0.1, {
                f: 1568,
                dur: 0.5,
                type: "sine",
                vol: 0.07,
                a: 0.1,
                r: 0.3,
            });
            break;
        case "ultFinale":
            voice(ctx, dest, t, {
                f: 70,
                to: 26,
                dur: 1.0,
                type: "sine",
                vol: 0.5,
                r: 0.25,
            });
            noise(ctx, dest, t, {
                dur: 1.0,
                vol: 0.28,
                type: "lowpass",
                f: 4000,
                to: 120,
            });
            chordAt(ctx, dest, t, [45, 52, 57, 64], 0.9, {
                vol: 0.06,
                lp: 1800,
            });
            break;
        case "bossAppear":
            voice(ctx, dest, t, {
                f: 98,
                to: 82,
                dur: 0.9,
                type: "sawtooth",
                vol: 0.22,
                lp: 700,
                a: 0.12,
                r: 0.2,
            });
            voice(ctx, dest, t + 0.32, {
                f: 73,
                to: 65,
                dur: 0.9,
                type: "sawtooth",
                vol: 0.22,
                lp: 600,
                a: 0.12,
                r: 0.3,
            });
            noise(ctx, dest, t, {
                dur: 1.2,
                vol: 0.28,
                type: "lowpass",
                f: 220,
                a: 0.3,
            });
            break;
        case "waveClear":
            arp(ctx, dest, t, [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6], 0.11, {
                type: "square",
                vol: 0.12,
                dur: 0.12,
            });
            chordAt(ctx, dest, t + 0.33, [NOTE.C5, NOTE.E5, NOTE.G5], 0.45, {
                type: "triangle",
                vol: 0.1,
                r: 0.3,
            });
            break;
        case "bossClear":
            arp(
                ctx,
                dest,
                t,
                [NOTE.G4, NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6],
                0.1,
                { type: "square", vol: 0.12, dur: 0.12 },
            );
            chordAt(
                ctx,
                dest,
                t + 0.6,
                [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6],
                1.0,
                { type: "sawtooth", vol: 0.06, r: 0.6 },
            );
            noise(ctx, dest, t + 0.6, {
                dur: 1.2,
                vol: 0.08,
                type: "highpass",
                f: 6000,
            });
            break;
        case "waveFail":
            arp(ctx, dest, t, [69, 65, 62, 57], 0.22, {
                type: "sawtooth",
                vol: 0.12,
                dur: 0.22,
                r: 0.12,
            });
            voice(ctx, dest, t + 0.66, {
                f: mtof(45),
                dur: 0.9,
                type: "sawtooth",
                vol: 0.12,
                lp: 600,
                r: 0.4,
            });
            break;
        case "chest":
            arp(
                ctx,
                dest,
                t,
                [NOTE.E5, NOTE.G5, NOTE.A5, NOTE.C6, NOTE.E6, NOTE.G6],
                0.06,
                { type: "triangle", vol: 0.14, dur: 0.1 },
            );
            voice(ctx, dest, t + 0.36, {
                f: 2637,
                dur: 0.3,
                type: "sine",
                vol: 0.08,
                r: 0.2,
            });
            break;
        case "levelup":
            arp(
                ctx,
                dest,
                t,
                [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6],
                0.075,
                { type: "square", vol: 0.11, dur: 0.1 },
            );
            chordAt(ctx, dest, t + 0.4, [NOTE.C5, NOTE.G5, NOTE.C6], 0.5, {
                type: "triangle",
                vol: 0.1,
                r: 0.35,
            });
            break;
        case "upgrade":
            arp(ctx, dest, t, [NOTE.G4, NOTE.C5, NOTE.E5], 0.06, {
                type: "square",
                vol: 0.1,
                dur: 0.07,
            });
            break;
        case "summonCharge":
            voice(ctx, dest, t, {
                f: 120,
                to: 1400,
                dur: 1.1,
                type: "sawtooth",
                vol: 0.13,
                lp: 2200,
                a: 0.2,
                r: 0.1,
            });
            noise(ctx, dest, t, {
                dur: 1.15,
                vol: 0.12,
                type: "highpass",
                f: 1000,
                to: 9000,
                a: 0.3,
            });
            arp(
                ctx,
                dest,
                t,
                [
                    NOTE.E5,
                    NOTE.G5,
                    NOTE.A5,
                    NOTE.C6,
                    NOTE.E6,
                    NOTE.G6,
                    NOTE.C6,
                    NOTE.E6,
                ],
                0.12,
                { type: "sine", vol: 0.06, dur: 0.1 },
            );
            break;
        case "reveal": {
            // arg = rarity rank 0 C, 1 UC, 2 R, 3 SR, 4 SSR, 5 SSSR, 6 SSSR+
            const k = Math.max(0, Math.min(6, arg | 0));
            if (k <= 2) {
                arp(ctx, dest, t, [NOTE.E5, NOTE.A5], 0.1, {
                    type: "triangle",
                    vol: 0.14,
                    dur: 0.12,
                });
                break;
            }
            if (k === 3) {
                arp(ctx, dest, t, [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6], 0.08, {
                    type: "triangle",
                    vol: 0.15,
                    dur: 0.12,
                });
                chordAt(ctx, dest, t + 0.3, [NOTE.C5, NOTE.G5], 0.5, {
                    type: "triangle",
                    vol: 0.08,
                });
                break;
            }
            if (k === 4) {
                arp(
                    ctx,
                    dest,
                    t,
                    [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6, NOTE.G6],
                    0.07,
                    { type: "square", vol: 0.11, dur: 0.1 },
                );
                chordAt(
                    ctx,
                    dest,
                    t + 0.4,
                    [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6],
                    0.8,
                    { vol: 0.06 },
                );
                noise(ctx, dest, t + 0.4, {
                    dur: 0.7,
                    vol: 0.07,
                    type: "highpass",
                    f: 6000,
                });
                break;
            }
            voice(ctx, dest, t, {
                f: 80,
                to: 30,
                dur: 0.8,
                type: "sine",
                vol: 0.6,
                r: 0.2,
            });
            noise(ctx, dest, t, {
                dur: 0.9,
                vol: 0.2,
                type: "lowpass",
                f: 5000,
                to: 200,
            });
            arp(
                ctx,
                dest,
                t + 0.1,
                [
                    NOTE.C5,
                    NOTE.E5,
                    NOTE.G5,
                    NOTE.C6,
                    NOTE.E6,
                    NOTE.G6,
                    NOTE.C6 + 12,
                    NOTE.E6 + 12,
                ],
                0.07,
                { type: "square", vol: 0.11, dur: 0.1 },
            );
            chordAt(
                ctx,
                dest,
                t + 0.5,
                [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6],
                1.2,
                { vol: 0.065, r: 0.7 },
            );
            if (k === 6) {
                // mythic: fanfare melody, cymbal and a rainbow of sparkles
                arp(
                    ctx,
                    dest,
                    t + 0.75,
                    [
                        NOTE.G5,
                        NOTE.A5,
                        NOTE.C6,
                        NOTE.A5,
                        NOTE.C6,
                        NOTE.E6,
                        NOTE.G6,
                    ],
                    0.13,
                    { type: "square", vol: 0.1, dur: 0.14, r: 0.1 },
                );
                noise(ctx, dest, t + 0.5, {
                    dur: 2.0,
                    vol: 0.13,
                    type: "highpass",
                    f: 5500,
                    a: 0.05,
                });
                arp(
                    ctx,
                    dest,
                    t + 1.2,
                    [
                        NOTE.C6,
                        NOTE.E6,
                        NOTE.G6,
                        NOTE.C6 + 12,
                        NOTE.G6,
                        NOTE.E6,
                        NOTE.C6 + 12,
                        NOTE.E6 + 12,
                    ],
                    0.05,
                    { type: "sine", vol: 0.07, dur: 0.1 },
                );
            }
            break;
        }
        default:
            break;
    }
}

// ---------- live engine ----------
let ctx = null,
    master = null,
    musicBus = null,
    sfxBus = null;
let vols = { music: 0.5, sfx: 0.7, muted: false };
let wanted = null; // track id the game asked for before audio was unlocked
const music = { id: null, gain: null, timer: null, bar: 0, next: 0 };
const lastPlayed = {};

function applyVolumes() {
    if (!ctx) return;
    const t = ctx.currentTime;
    musicBus.gain.setTargetAtTime(
        vols.muted ? 0 : clamp01(vols.music) * 0.8,
        t,
        0.05,
    );
    sfxBus.gain.setTargetAtTime(vols.muted ? 0 : clamp01(vols.sfx), t, 0.05);
}

export function setVolumes(v) {
    vols = { ...vols, ...v };
    applyVolumes();
}

function ensure() {
    if (ctx) return ctx;
    const AC =
        typeof window !== "undefined" &&
        (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); // keeps loud moments (summons, finales) from clipping
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    master = ctx.createGain();
    master.gain.value = 0.9;
    musicBus = ctx.createGain();
    sfxBus = ctx.createGain();
    musicBus.connect(master);
    sfxBus.connect(master);
    master.connect(comp);
    comp.connect(ctx.destination);
    applyVolumes();
    return ctx;
}

function tick() {
    if (!ctx || !music.id) return;
    const tr = trackFor(music.id),
        bs = barSeconds(tr);
    while (music.next < ctx.currentTime + 0.5) {
        scheduleBar(ctx, music.gain, tr, music.bar, music.next);
        music.next += bs;
        music.bar++;
    }
}

function startTrack(id) {
    const old = { gain: music.gain, timer: music.timer };
    if (old.timer) clearInterval(old.timer);
    if (old.gain) {
        // fade the old track out, then drop it
        const g = old.gain,
            t = ctx.currentTime;
        g.gain.cancelScheduledValues(t);
        g.gain.setValueAtTime(g.gain.value, t);
        g.gain.linearRampToValueAtTime(0, t + 0.6);
        setTimeout(() => {
            try {
                g.disconnect();
            } catch {
                /* already gone */
            }
        }, 1500);
    }
    music.id = id;
    music.bar = 0;
    music.gain = ctx.createGain();
    music.gain.connect(musicBus);
    music.gain.gain.setValueAtTime(0, ctx.currentTime);
    music.gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.5);
    music.next = ctx.currentTime + 0.12;
    tick();
    music.timer = setInterval(tick, 120);
}

export function playMusic(id) {
    wanted = id;
    if (!ctx || ctx.state !== "running" || music.id === id) return;
    startTrack(id);
}

export function stopMusic() {
    wanted = null;
    if (music.timer) clearInterval(music.timer);
    music.timer = null;
    music.id = null;
    if (music.gain && ctx) {
        const g = music.gain;
        g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4);
        setTimeout(() => {
            try {
                g.disconnect();
            } catch {
                /* gone */
            }
        }, 800);
    }
    music.gain = null;
}

export function sfx(name, arg = 0) {
    if (!ctx || ctx.state !== "running" || vols.muted || vols.sfx <= 0) return;
    const now = performance.now();
    if (lastPlayed[name] && now - lastPlayed[name] < (MIN_GAP[name] || 30))
        return;
    lastPlayed[name] = now;
    playSfx(ctx, sfxBus, name, ctx.currentTime + 0.005, arg);
}

// the first click / key press unlocks audio (browser rule), then the wanted music starts
export function unlock() {
    const c = ensure();
    if (!c) return;
    const go = () => {
        if (c.state === "running" && wanted && music.id !== wanted)
            startTrack(wanted);
    };
    if (c.state === "running") go();
    else
        c.resume()
            .then(go)
            .catch(() => {});
}

let installed = false;
export function install() {
    if (installed || typeof document === "undefined") return;
    installed = true;
    const first = (e) => {
        unlock();
        const b = e.target && e.target.closest && e.target.closest("button");
        if (b && !b.disabled && e.type === "pointerdown")
            setTimeout(() => sfx("click"), 0);
    };
    document.addEventListener("pointerdown", first, true);
    document.addEventListener("keydown", unlock, true);
    document.addEventListener("visibilitychange", () => {
        // no sound while the tab is hidden
        if (!ctx) return;
        if (document.visibilityState === "hidden")
            ctx.suspend().catch(() => {});
        else ctx.resume().catch(() => {});
    });
}

// ---------- offline rendering (used by tests to check the sounds are not silent or clipping) ----------
export async function renderTrack(id, bars = 4, rate = 22050) {
    const tr = trackFor(id),
        bs = barSeconds(tr);
    const oc = new OfflineAudioContext(
        1,
        Math.ceil(rate * (bars * bs + 0.6)),
        rate,
    );
    const g = oc.createGain();
    g.gain.value = 0.8;
    g.connect(oc.destination); // 0.8 = the live music bus gain at full volume
    for (let b = 0; b < bars; b++) scheduleBar(oc, g, tr, b, b * bs);
    return (await oc.startRendering()).getChannelData(0);
}
export async function renderSfx(name, arg = 0, rate = 22050) {
    const oc = new OfflineAudioContext(1, Math.ceil(rate * 3.5), rate);
    const g = oc.createGain();
    g.connect(oc.destination);
    playSfx(oc, g, name, 0.02, arg);
    return (await oc.startRendering()).getChannelData(0);
}

// for tests: what the live engine is doing right now
export const _debug = () => ({
    state: ctx && ctx.state,
    music: music.id,
    wanted,
    vols: { ...vols },
    musicGain: musicBus ? +musicBus.gain.value.toFixed(3) : null,
    sfxGain: sfxBus ? +sfxBus.gain.value.toFixed(3) : null,
});
