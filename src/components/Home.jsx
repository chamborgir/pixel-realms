import { heroById, HEROES, RARITY } from "../game/data.js";
import { heroSprite } from "../game/sprites.js";
import { background } from "../game/bg.js";

// Title screen shown every time the game opens. New players get a gift banner and START; returning players see
// their team on the stage and a PLAY button.
export default function Home({
    save,
    onPlay,
    onSettings,
    onCloud,
    cloudLabel,
    muted,
    onMute,
    onLeaders,
}) {
    const team = save.team.map((id) => (id ? heroById(id) : null));
    const owned = Object.keys(save.owned).length;
    const isNew = owned === 0;
    return (
        <div className="home">
            <img
                className="home-bg px"
                src={background(Math.max(1, save.wave))}
                alt=""
            />
            <div className="home-shade" />
            <button className="btn gray home-mute" onClick={onMute}>
                {muted ? "♪ OFF" : "♪ ON"}
            </button>
            <div className="home-sparks">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
            </div>

            <div className="home-title">
                <small>A PIXEL ANIME AUTO-BATTLER</small>
                <h1>
                    <span>PIXEL</span> REALMS
                </h1>
            </div>

            <div className="home-stage">
                {team.map((h, i) => (
                    <div
                        key={i}
                        className={`home-hero s${i} ${h ? "" : "empty"}`}
                        style={
                            h ? { "--r": RARITY[h.rarity].color } : undefined
                        }
                    >
                        {h ? (
                            <img
                                className="px"
                                src={heroSprite(h)}
                                alt={h.alias}
                            />
                        ) : (
                            <span>?</span>
                        )}
                    </div>
                ))}
            </div>

            <div className="home-menu">
                {isNew && (
                    <div className="home-gift">
                        🎁 {save.freePulls} FREE SUMMONS WAITING
                    </div>
                )}
                <button className="btn green home-play" onClick={onPlay}>
                    {isNew ? "START ADVENTURE" : "PLAY"}
                </button>
                <div className="home-row">
                    <button className="btn gold" onClick={onLeaders}>
                        ♛ LEADERBOARD
                    </button>
                    <button className="btn blue" onClick={onSettings}>
                        ⚙ SETTINGS
                    </button>
                    <button className="btn purple" onClick={onCloud}>
                        {cloudLabel}
                    </button>
                </div>
                {!isNew && (
                    <div className="home-stats">
                        <span>{save.name.toUpperCase()}</span>
                        <span>LV {save.level}</span>
                        <span>BEST WAVE {save.bestWave}</span>
                        <span>
                            HEROES {owned}/{HEROES.length}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
