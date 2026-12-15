// Leaderboard data. Scores come from the get_leaderboard() database function (supabase/leaderboard.sql), which only
// returns name, level, best wave and defeated counts, never the saves themselves.
import { supabase } from "./supabase.js";

export const BOARDS = [
    { id: "wave", label: "BEST WAVE" },
    { id: "level", label: "LEVEL" },
    { id: "kills", label: "DEFEATED" },
];

export async function fetchLeaderboard(kind, lim = 50) {
    if (!supabase) return { rows: [], error: "off" };
    const { data, error } = await supabase.rpc("get_leaderboard", {
        kind,
        lim,
    });
    if (error)
        return {
            rows: [],
            error: error.message || "Could not load the leaderboard",
        };
    const rows = (data || []).map((r) => ({
        pos: Number(r.pos),
        player: String(r.player),
        lvl: Number(r.lvl),
        wave: Number(r.wave),
        kills: Number(r.kills),
        bosses: Number(r.bosses),
        me: r.me === true,
    }));
    return { rows, error: "" };
}
