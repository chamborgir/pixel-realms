// Reward effects: a burst of particles + a pop-up word. Remount it (change its key) to replay.
const SPEC = {
    level: {
        text: "LEVEL UP!",
        color: "#7dff8a",
        glyph: "▲",
        count: 12,
        mode: "rise",
    },
    star: {
        text: "★ STAR UP!",
        color: "#ffd23f",
        glyph: "★",
        count: 18,
        mode: "radial",
    },
};

export function Burst({ kind = "level", text }) {
    const s = SPEC[kind];
    return (
        <div className={`burst ${kind}`} style={{ "--c": s.color }}>
            {kind === "star" && (
                <>
                    <div className="rays" />
                    <div className="flash" />
                </>
            )}
            {Array.from({ length: s.count }, (_, i) => {
                const a = (360 / s.count) * i;
                const d = 60 + ((i * 37) % 50);
                const rise = -(40 + ((i * 53) % 90));
                const x = ((i * 29) % 100) - 50;
                return (
                    <i
                        key={i}
                        style={
                            s.mode === "radial"
                                ? {
                                      "--a": `${a}deg`,
                                      "--d": `${d}px`,
                                      animationDelay: `${(i % 4) * 30}ms`,
                                  }
                                : {
                                      "--x": `${x}px`,
                                      "--y": `${rise}px`,
                                      animationDelay: `${(i % 5) * 60}ms`,
                                  }
                        }
                    >
                        {s.glyph}
                    </i>
                );
            })}
            <b className="fx-text">{text || s.text}</b>
        </div>
    );
}

const CONFETTI = [
    "#ffd23f",
    "#ff6b6b",
    "#7fd3ff",
    "#7dff8a",
    "#ff7bd5",
    "#ffffff",
];

// Shown during the "clear" phase: banner + falling confetti (boss wins are bigger, with rays and a flash)
// Shown during the "clear" phase: just the banner (boss wins add rays and a flash)
export function Victory({ boss }) {
    return (
        <div className={`victory ${boss ? "boss" : ""}`}>
            {boss && (
                <>
                    <div className="v-rays" />
                    <div className="v-flash" />
                </>
            )}
            <div className="v-banner">
                <span>{boss ? "BOSS DEFEATED" : "WAVE CLEAR"}</span>
                {boss && <small>★ VICTORY ★</small>}
            </div>
        </div>
    );
}

// Shown during the "fail" phase: dark vignette, drifting ash and a heavy banner
export function Defeat() {
    return (
        <div className="defeat-fx">
            <div className="d-vignette" />
            {Array.from({ length: 16 }, (_, i) => (
                <i
                    key={i}
                    style={{
                        left: `${(i * 53) % 100}%`,
                        animationDelay: `${(i % 7) * 180}ms`,
                        animationDuration: `${2 + (i % 4) * 0.5}s`,
                    }}
                />
            ))}
            <div className="d-banner">
                <span>DEFEATED</span>
            </div>
        </div>
    );
}
