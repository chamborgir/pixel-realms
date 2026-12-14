// Shown when every hero has fallen. The player pays a share of their gems to retry the wave, or starts over from wave 1.
// It does not block the side menu, so heroes can still be levelled up before choosing.
export default function DefeatModal({ wave, gems, cost, onRevive, onRestart }) {
    const can = gems >= cost;
    return (
        <div className="defeat-box">
            <h3>TEAM DEFEATED</h3>
            <p>
                Wave {wave}. Revive and fight it again at full HP, or start over
                from wave 1.
            </p>
            <div className="db-btns">
                <button className="btn gold" disabled={!can} onClick={onRevive}>
                    REVIVE · {cost} ◆
                    <small>
                        {can
                            ? `20% of your ${gems.toLocaleString()} gems`
                            : "not enough gems"}
                    </small>
                </button>
                <button className="btn red" onClick={onRestart}>
                    RESTART FROM WAVE 1
                    <small>keeps heroes, gold and gems</small>
                </button>
            </div>
        </div>
    );
}
