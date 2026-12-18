// Leaderboard data. Scores come from the get_leaderboard() database function (supabase/leaderboard.sql), which only
// returns name, level, best wave and defeated counts, never the saves themselves.
import { supabase } from "./supabase.js";

export const BOARDS = [
    { id: "wave", label: "BEST WAVE" },
    { id: "rebirth", label: "REBIRTHS" },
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
        pid: String(r.pid || ""),
        player: String(r.player),
        lvl: Number(r.lvl),
        rebirths: Number(r.rebirths) || 0,
        wave: Number(r.wave),
        kills: Number(r.kills),
        bosses: Number(r.bosses),
        me: r.me === true,
    }));
    return { rows, error: "" };
}

// Read-only profile of one player (get_player_profile in supabase/leaderboard.sql): name, level, best wave, defeated counts
// and the team (hero id, level, stars, optional equipment). Nothing else of the save is readable.
export async function fetchProfile(pid) {
    if (!supabase) return { profile: null, error: "off" };
    if (!pid)
        return {
            profile: null,
            error: "Run the updated supabase/leaderboard.sql to enable player profiles",
        };
    const { data, error } = await supabase.rpc("get_player_profile", { pid });
    if (error)
        return {
            profile: null,
            error: error.message || "Could not load this profile",
        };
    if (!data)
        return { profile: null, error: "This player could not be found" };
    const team = (Array.isArray(data.team) ? data.team : [])
        .slice(0, 4)
        .map((t) => ({
            id: String(t.id),
            lvl: Number(t.lvl) || 1,
            stars: Number(t.stars) || 0,
            equip:
                t.equip && typeof t.equip === "object"
                    ? Object.entries(t.equip)
                          .slice(0, 6)
                          .map(([k, v]) => [String(k), String(v)])
                    : [],
        }));
    return {
        profile: {
            player: String(data.player),
            lvl: Number(data.lvl),
            rebirths: Number(data.rebirths) || 0,
            wave: Number(data.wave),
            kills: Number(data.kills),
            bosses: Number(data.bosses),
            team,
        },
        error: "",
    };
}
