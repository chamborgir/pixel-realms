// Rebirth: when the team reaches the power target the player may start over for permanent reward bonuses.
//  - needs: TEAM POWER (the 4 heroes of the team added up) >= powerNeeded(rebirths so far). Every rebirth needs more power.
//  - resets: the wave (back to 1), gold, the account LEVEL and XP (back to 1) and every hero's LEVEL (back to 1).
//  - keeps: all heroes, their stars and cards, gems, the team, items, best wave and all records.
//  - gives: a permanent bonus to gold, gems and XP found in battle (adds up: 3 rebirths = 3x the bonus), and a small ATK / HP bonus for every hero.
// Pure functions, so they are easy to test and could move to a server later.
import { CFG } from "./config.js";
import { heroPower } from "./economy.js";
import { gearedOwned } from "./items.js";

export const REBIRTH_MAX = Math.max(0, Math.floor(CFG.REBIRTH_MAX)); // 0 = no limit
export const powerNeeded = (done) =>
    Math.round(
        CFG.REBIRTH_POWER_BASE *
            Math.pow(1 + done * CFG.REBIRTH_POWER_STEP, CFG.REBIRTH_POWER_EXP),
    );
export const rebirthMult = (n) => ({
    gold: 1 + CFG.REBIRTH_GOLD_BONUS * n,
    gems: 1 + CFG.REBIRTH_GEM_BONUS * n,
    xp: 1 + CFG.REBIRTH_XP_BONUS * n,
});
export const teamPower = (save) => {
    const g = gearedOwned(save);
    return save.team
        .filter((id) => id && g[id])
        .reduce((s, id) => s + heroPower(id, g[id]), 0);
}; // power counts equipment

export function rebirthStatus(save) {
    const done = save.rebirth || 0;
    const maxed = REBIRTH_MAX > 0 && done >= REBIRTH_MAX;
    const need = powerNeeded(done);
    const power = teamPower(save);
    return {
        done,
        maxed,
        need,
        power,
        ready: !maxed && power >= need,
        now: rebirthMult(done),
        next: rebirthMult(done + 1),
    };
}

/** Do the rebirth. Returns the new save, or null when the team is not strong enough yet. */
export function rebirth(save) {
    if (!rebirthStatus(save).ready) return null;
    return {
        ...save,
        rebirth: (save.rebirth || 0) + 1,
        gold: 0,
        wave: 1,
        level: 1,
        xp: 0,
        owned: Object.fromEntries(
            Object.entries(save.owned).map(([id, h]) => [id, { ...h, lvl: 1 }]),
        ),
    };
}
