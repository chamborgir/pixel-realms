import { useState } from "react";

const fmtTime = (t) =>
    t
        ? new Date(t).toLocaleString([], {
              dateStyle: "medium",
              timeStyle: "short",
          })
        : "-";
const STATUS = {
    off: "CLOUD OFF",
    signedout: "NOT LOGGED IN",
    syncing: "SYNCING...",
    synced: "SYNCED",
    error: "SYNC ERROR",
    paused: "CHOOSE A SAVE",
};

// Login / sign up / account window. Opened from the home screen and from Settings.
export function Account({ cloud, onClose }) {
    const [mode, setMode] = useState("login"); // login | signup
    const [email, setEmail] = useState("");
    const [pw, setPw] = useState("");
    const [confirmOut, setConfirmOut] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        if (!email.trim() || pw.length < 6) return;
        const ok =
            mode === "login"
                ? await cloud.signIn(email, pw)
                : await cloud.signUp(email, pw);
        if (ok) onClose();
    };

    return (
        <div className="modal" onClick={onClose}>
            <div
                className="modal-box account"
                onClick={(e) => e.stopPropagation()}
            >
                <button className="x" onClick={onClose}>
                    ✕
                </button>
                <h2>☁ CLOUD SAVE</h2>

                {!cloud.enabled && (
                    <p className="warn">
                        Cloud save is not set up. Put VITE_SUPABASE_URL and
                        VITE_SUPABASE_ANON_KEY in the .env file and restart the
                        game.
                    </p>
                )}

                {cloud.enabled && !cloud.user && (
                    <form className="acc-form" onSubmit={submit}>
                        <p className="acc-note">
                            Log in to keep your heroes safe and play on any
                            device.
                        </p>
                        <div className="acc-tabs">
                            <button
                                type="button"
                                className={`btab ${mode === "login" ? "on" : ""}`}
                                onClick={() => {
                                    setMode("login");
                                    cloud.clearError();
                                }}
                            >
                                LOG IN
                            </button>
                            <button
                                type="button"
                                className={`btab ${mode === "signup" ? "on" : ""}`}
                                onClick={() => {
                                    setMode("signup");
                                    cloud.clearError();
                                }}
                            >
                                NEW ACCOUNT
                            </button>
                        </div>
                        <input
                            className="field"
                            type="email"
                            placeholder="EMAIL"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <input
                            className="field"
                            type="password"
                            placeholder="PASSWORD (6+ CHARACTERS)"
                            autoComplete={
                                mode === "login"
                                    ? "current-password"
                                    : "new-password"
                            }
                            value={pw}
                            onChange={(e) => setPw(e.target.value)}
                        />
                        {cloud.error && (
                            <div className="acc-error">{cloud.error}</div>
                        )}
                        <button
                            className="btn green"
                            type="submit"
                            disabled={
                                cloud.busy || !email.trim() || pw.length < 6
                            }
                        >
                            {cloud.busy
                                ? "PLEASE WAIT..."
                                : mode === "login"
                                  ? "LOG IN"
                                  : "CREATE ACCOUNT"}
                        </button>
                    </form>
                )}

                {cloud.enabled && cloud.user && (
                    <div className="acc-info">
                        <div className="acc-row">
                            <span>ACCOUNT</span>
                            <b>{cloud.user.email}</b>
                        </div>
                        <div className="acc-row">
                            <span>STATUS</span>
                            <b className={`acc-st ${cloud.status}`}>
                                {STATUS[cloud.status]}
                            </b>
                        </div>
                        <div className="acc-row">
                            <span>LAST SYNC</span>
                            <b>{fmtTime(cloud.lastSync)}</b>
                        </div>
                        {cloud.error && (
                            <div className="acc-error">{cloud.error}</div>
                        )}
                        <p className="acc-note">
                            Your progress uploads by itself about every 20
                            seconds while you play.
                        </p>
                        {!confirmOut ? (
                            <div className="set-btns row">
                                <button
                                    className="btn blue"
                                    disabled={cloud.busy}
                                    onClick={cloud.syncNow}
                                >
                                    SYNC NOW
                                </button>
                                <button
                                    className="btn red"
                                    disabled={cloud.busy}
                                    onClick={() => setConfirmOut(true)}
                                >
                                    LOG OUT
                                </button>
                            </div>
                        ) : (
                            <>
                                <p className="warn">
                                    Log out? Your latest progress is uploaded
                                    first, then this device is cleared. Log in
                                    again any time to get it back.
                                </p>
                                <div className="set-btns row">
                                    <button
                                        className="btn gray"
                                        onClick={() => setConfirmOut(false)}
                                    >
                                        CANCEL
                                    </button>
                                    <button
                                        className="btn red"
                                        disabled={cloud.busy}
                                        onClick={() => cloud.signOut(false)}
                                    >
                                        YES, LOG OUT
                                    </button>
                                </div>
                                {cloud.error && (
                                    <button
                                        className="btn gray"
                                        onClick={() => cloud.signOut(true)}
                                    >
                                        LOG OUT ANYWAY (SKIP UPLOAD)
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                )}

                <button className="btn purple" onClick={onClose}>
                    CLOSE
                </button>
            </div>
        </div>
    );
}

const card = (title, s, at) => (
    <div className="cf-card">
        <h3>{title}</h3>
        <div className="acc-row">
            <span>LEVEL</span>
            <b>{s.level}</b>
        </div>
        <div className="acc-row">
            <span>BEST WAVE</span>
            <b>{s.bestWave}</b>
        </div>
        <div className="acc-row">
            <span>HEROES</span>
            <b>{Object.keys(s.owned || {}).length}</b>
        </div>
        <div className="acc-row">
            <span>GEMS</span>
            <b>{Math.floor(s.gems || 0).toLocaleString()}</b>
        </div>
        <div className="acc-row">
            <span>SAVED</span>
            <b>{fmtTime(at)}</b>
        </div>
    </div>
);

// Shown when the cloud save and this device both have different progress: the player must pick one.
export function SyncConflict({ cloud }) {
    const c = cloud.conflict;
    if (!c) return null;
    return (
        <div className="modal conflict">
            <div className="modal-box">
                <h2>WHICH SAVE DO YOU WANT?</h2>
                <p className="acc-note">
                    This device and your cloud account have different progress.
                    The one you do not pick is replaced.
                </p>
                <div className="cf-cards">
                    {card("☁ CLOUD", c.cloud, c.cloudAt)}
                    {card(
                        "THIS DEVICE",
                        c.local,
                        (() => {
                            try {
                                return JSON.parse(
                                    localStorage.getItem("pixel-realms-save"),
                                ).savedAt;
                            } catch {
                                return 0;
                            }
                        })(),
                    )}
                </div>
                <div className="set-btns row">
                    <button
                        className="btn blue"
                        disabled={cloud.busy}
                        onClick={cloud.chooseCloud}
                    >
                        USE CLOUD
                    </button>
                    <button
                        className="btn green"
                        disabled={cloud.busy}
                        onClick={cloud.chooseLocal}
                    >
                        USE THIS DEVICE
                    </button>
                </div>
            </div>
        </div>
    );
}
