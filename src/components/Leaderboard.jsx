import { useCallback, useEffect, useRef, useState } from "react";
import { BOARDS, fetchLeaderboard } from "../lib/leaderboard.js";
import PlayerProfile from "./PlayerProfile.jsx";

const fmt = (n) => Math.floor(n).toLocaleString();
const MEDAL = ["#ffd23f", "#d5dbe8", "#d98a4a"];

// what the big number of a row shows for each board
const main = (kind, r) =>
    kind === "rebirth"
        ? `↻ ${fmt(r.rebirths)}`
        : kind === "kills"
          ? fmt(r.kills)
          : `WAVE ${fmt(r.wave)}`;
const sub = (kind, r) =>
    kind === "rebirth"
        ? `WAVE ${fmt(r.wave)} · ${fmt(r.kills)} DEFEATED`
        : kind === "kills"
          ? `${fmt(r.bosses)} BOSSES · ↻ ${fmt(r.rebirths)}`
          : `↻ ${fmt(r.rebirths)} · ${fmt(r.kills)} DEFEATED`;

export default function Leaderboard({ cloud, onClose, onLogin }) {
    const [kind, setKind] = useState("wave");
    const [state, setState] = useState({
        rows: [],
        error: "",
        loading: cloud.enabled,
    });
    const [view, setView] = useState(null); // the leaderboard row whose player profile is open
    const seq = useRef(0);

    const load = useCallback(
        async (k, push) => {
            if (!cloud.enabled) return;
            const id = ++seq.current;
            setState((s) => ({ ...s, loading: true }));
            if (push && cloud.user) {
                try {
                    await cloud.syncNow();
                } catch {
                    /* the board still loads */
                }
            } // so your own row is up to date
            const res = await fetchLeaderboard(k);
            if (id === seq.current)
                setState({ rows: res.rows, error: res.error, loading: false });
        },
        [cloud.enabled, cloud.user],
    ); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        load(kind, kind === "wave" && !state.rows.length);
    }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps

    const { rows, error, loading } = state;
    const top = rows.filter((r) => r.pos <= 100);
    const mine = rows.find((r) => r.me);
    const shown = rows.filter((r) => !r.me || r.pos <= 50);
    const apart = mine && mine.pos > 50; // your own row, when you are outside the top 50

    const open = (r) => setView(r);
    const rowProps = (r) => ({
        role: "button",
        tabIndex: 0,
        title: "View player profile",
        onClick: () => open(r),
        onKeyDown: (e) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                open(r);
            }
        },
    });

    return (
        <div className="screen lb">
            <div className="screen-head">
                <h2>♛ LEADERBOARD</h2>
                <button
                    className="btn gray"
                    disabled={loading || !cloud.enabled}
                    onClick={() => load(kind, true)}
                >
                    {loading ? "..." : "↻ REFRESH"}
                </button>
                <button className="btn purple" onClick={onClose}>
                    CLOSE
                </button>
            </div>

            <div className="lb-tabs">
                {BOARDS.map((b) => (
                    <button
                        key={b.id}
                        className={`lb-tab ${kind === b.id ? "on" : ""}`}
                        onClick={() => setKind(b.id)}
                    >
                        {b.label}
                    </button>
                ))}
            </div>

            {!cloud.enabled && (
                <div className="lb-msg">
                    The leaderboard needs the online save.
                    <small>
                        Add your Supabase keys to .env (see the cloud save
                        setup), then restart the game.
                    </small>
                </div>
            )}
            {cloud.enabled && !cloud.user && (
                <div className="lb-msg lb-login">
                    Log in to appear on the leaderboard.
                    <button className="btn green" onClick={onLogin}>
                        ☁ LOG IN / SIGN UP
                    </button>
                </div>
            )}
            {cloud.enabled && error && (
                <div className="lb-msg err">
                    Could not load the leaderboard.<small>{error}</small>
                </div>
            )}

            {cloud.enabled && !error && (
                <div className="lb-list">
                    {!loading && !rows.length && (
                        <div className="lb-msg">
                            No players yet. Be the first!
                        </div>
                    )}
                    {shown.map((r) => (
                        <div
                            key={r.pos}
                            className={`lb-row click ${r.me ? "me" : ""} ${r.pos <= 3 ? "podium" : ""}`}
                            style={
                                r.pos <= 3
                                    ? { "--m": MEDAL[r.pos - 1] }
                                    : undefined
                            }
                            {...rowProps(r)}
                        >
                            <div className="lb-pos">
                                {r.pos <= 3 ? "♛" : ""}
                                <b>{r.pos}</b>
                            </div>
                            <div className="lb-who">
                                <b>
                                    {r.player.toUpperCase()}
                                    {r.me && <em>YOU</em>}
                                </b>
                                <small>{sub(kind, r)}</small>
                            </div>
                            <div className="lb-val">
                                {main(kind, r)}
                                <i className="lb-go">›</i>
                            </div>
                        </div>
                    ))}
                    {apart && (
                        <>
                            <div className="lb-gap">· · ·</div>
                            <div
                                className="lb-row click me"
                                {...rowProps(mine)}
                            >
                                <div className="lb-pos">
                                    <b>{mine.pos}</b>
                                </div>
                                <div className="lb-who">
                                    <b>
                                        {mine.player.toUpperCase()}
                                        <em>YOU</em>
                                    </b>
                                    <small>{sub(kind, mine)}</small>
                                </div>
                                <div className="lb-val">
                                    {main(kind, mine)}
                                    <i className="lb-go">›</i>
                                </div>
                            </div>
                        </>
                    )}
                    {top.length > 0 && (
                        <div className="lb-note">
                            Top 50 players. Tap a player to see their profile.
                            Scores update when a player's save syncs (about
                            every 20 seconds). DEFEATED counts every enemy,
                            bosses included.
                        </div>
                    )}
                </div>
            )}
            {view && <PlayerProfile row={view} onClose={() => setView(null)} />}
        </div>
    );
}
