import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Battle from "./components/Battle.jsx";
const Heroes = lazy(() => import("./components/Heroes.jsx"));
const Store = lazy(() => import("./components/Store.jsx"));
const Profile = lazy(() => import("./components/Profile.jsx"));
const Settings = lazy(() => import("./components/Settings.jsx"));
import { TopBar, Controls, HeroCards, xpNeeded } from "./components/Hud.jsx";
import Menu from "./components/Menu.jsx";
import { useFullscreen } from "./lib/fullscreen.js";
const Leaderboard = lazy(() => import("./components/Leaderboard.jsx"));
import {
    createBattle,
    step,
    drainEvents,
    castUlt,
    refreshStats,
    advanceWave,
    reviveTeam,
    hasFallen,
    reviveCost,
    AUTO_MODES,
    MAX_TEAM,
} from "./game/engine.js";
import { heroById, TIERS, RARITY, worldOf } from "./game/data.js";
import DefeatModal from "./components/DefeatModal.jsx";
import Home from "./components/Home.jsx";
import { CFG } from "./game/config.js";
import { useCloud } from "./lib/useCloud.js";
import * as audio from "./game/audio.js";
import { Account, SyncConflict } from "./components/Account.jsx";
import {
    summon,
    starUp,
    levelCost,
    MAX_LEVEL,
    FREE_PULLS,
} from "./game/economy.js";
import { rebirth, rebirthMult } from "./game/rebirth.js";
import {
    refreshShop,
    buyShopItem,
    normalizeShop,
    needsRefresh,
} from "./game/shop.js";
import { addSeen, backfillSeen } from "./game/seen.js";

import {
    addItem,
    equipItem,
    unequipSlot,
    levelUpItem,
    sellItem,
    gearedOwned,
    normalizeGear,
    waveDrops,
    itemById,
} from "./game/items.js";

const SAVE_KEY = "pixel-realms-save";

// A brand-new player starts with NOTHING: no heroes, no gems, no gold, only FREE_PULLS free normal summons. The first
// heroes come from those pulls and fill the team by themselves. The team lives in the save (save.team) and the player
// edits it on the Heroes screen. Part 5 syncs this same object to Supabase.
const NEW_SAVE = {
    version: 4,
    name: "Adventurer",
    rebirth: 0,
    level: 1,
    xp: 0,
    gold: CFG.START_GOLD,
    gems: CFG.START_GEMS,
    wave: 1,
    bestWave: 1,
    pity: 0,
    pity2: 0,
    pulls: 0,
    gpity: { normal: 0, super: 0, ultra: 0 },
    freePulls: FREE_PULLS,
    stats: { kills: 0, bosses: 0 },
    owned: {},
    inv: [],
    equip: {},
    found: {},
    seen: {},
    uidN: 1,
    shop: null,
    team: [null, null, null, null],
    settings: {
        speed: 1,
        auto: "full",
        target: "focus",
        musicVol: CFG.MUSIC_VOL,
        sfxVol: CFG.SFX_VOL,
        muted: false,
    },
};

// Merge a stored save with defaults and repair it (older saves are upgraded, team is checked).
// any missing / NaN / negative number becomes the fallback, so one bad event can never poison the save
const n = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? v : d);

// shown only when a screen takes a moment to load (the chunk is fetched the first time it is opened)
function LazyLoader() {
    const [show, setShow] = useState(false);
    useEffect(() => {
        const t = setTimeout(() => setShow(true), 250);
        return () => clearTimeout(t);
    }, []);
    return (
        <div className={`loader ${show ? "show" : ""}`}>
            <div className="loader-box">
                <b>LOADING</b>
                <div className="loader-dots">
                    <i />
                    <i />
                    <i />
                    <i />
                </div>
                <div className="loader-bar">
                    <span />
                </div>
            </div>
        </div>
    );
}

// small pop-up when a cleared wave drops items (stays 2.4s, newer drops replace it)
function ItemToast({ drop, k }) {
    const [show, setShow] = useState(false);
    useEffect(() => {
        if (!k) return;
        setShow(true);
        const t = setTimeout(() => setShow(false), 2400);
        return () => clearTimeout(t);
    }, [k]);
    if (!show || !drop) return null;
    return (
        <div className="item-toast">
            <small>ITEM FOUND</small>
            {drop.items.slice(0, 3).map((id, i) => {
                const it = itemById(id);
                return (
                    <b key={i} style={{ color: RARITY[it.rarity].color }}>
                        {it.name} <em>{it.rarity}</em>
                    </b>
                );
            })}
            {drop.items.length > 3 && (
                <small>+{drop.items.length - 3} more</small>
            )}
        </div>
    );
}

function normalize(raw) {
    const s = { ...NEW_SAVE, ...raw };
    if (raw && raw.freePulls === undefined) s.freePulls = 0; // players from before the free pulls existed do not get them
    for (const k of [
        "gold",
        "gems",
        "xp",
        "pity",
        "pity2",
        "pulls",
        "freePulls",
    ])
        s[k] = Math.floor(n(s[k], k === "gems" ? 0 : NEW_SAVE[k]));
    s.rebirth = Math.floor(n(s.rebirth, 0));
    for (const k of ["level", "wave", "bestWave"])
        s[k] = Math.max(1, Math.floor(n(s[k], 1)));
    s.name =
        typeof s.name === "string" && s.name.trim()
            ? s.name.trim().slice(0, 16)
            : NEW_SAVE.name;
    s.gpity = Object.fromEntries(
        ["normal", "super", "ultra"].map((k) => [
            k,
            Math.min(9, Math.floor(n(s.gpity && s.gpity[k], 0))),
        ]),
    );
    s.stats = { ...NEW_SAVE.stats, ...(s.stats || {}) };
    s.settings = { ...NEW_SAVE.settings, ...(s.settings || {}) };
    // old saves stored auto as true/false: true = skills + next wave, false = off
    s.settings.auto =
        s.settings.auto === true
            ? "full"
            : s.settings.auto === false
              ? "off"
              : AUTO_MODES.includes(s.settings.auto)
                ? s.settings.auto
                : "full";
    s.settings.musicVol = Math.min(1, n(s.settings.musicVol, CFG.MUSIC_VOL));
    s.settings.sfxVol = Math.min(1, n(s.settings.sfxVol, CFG.SFX_VOL));
    s.settings.muted = s.settings.muted === true;
    s.owned = Object.fromEntries(
        Object.entries(s.owned).map(([k, v]) => [
            k,
            { cards: 0, ...v, lvl: Math.min(v.lvl || 1, MAX_LEVEL) },
        ]),
    );
    const seen = new Set();
    const team = [...(s.team || []), null, null, null, null]
        .slice(0, MAX_TEAM)
        .map((id) => {
            if (!id || !s.owned[id] || seen.has(id)) return null;
            seen.add(id);
            return id;
        });
    if (!team.some(Boolean)) team[0] = Object.keys(s.owned)[0] || null;
    s.team = team;
    s.shop = normalizeShop(s.shop);
    s.seen =
        raw && raw.seen && typeof raw.seen === "object"
            ? raw.seen
            : raw
              ? backfillSeen(s.bestWave)
              : {}; // monster index: old saves get the worlds they already reached
    return normalizeGear(s);
}

function loadSave() {
    try {
        return normalize(JSON.parse(localStorage.getItem(SAVE_KEY)));
    } catch {
        return normalize(null);
    }
}

export default function App() {
    const [save, setSave] = useState(loadSave);
    const [paused, setPaused] = useState(false);
    const [menu, setMenu] = useState("battle");
    const [back, setBack] = useState("battle");
    const fs = useFullscreen();
    const [screen, setScreen] = useState("home"); // the title screen comes first, every time the game opens
    const [homeLeaders, setHomeLeaders] = useState(false); // leaderboard opened from the home screen
    const [homeSettings, setHomeSettings] = useState(false); // settings opened from the home screen: shown on top of it, never over the battle
    const [showAccount, setShowAccount] = useState(false);
    const [, setFrame] = useState(0);
    const battleRef = useRef(null);
    const floatersRef = useRef([]);
    const effectsRef = useRef([]);
    const bannerRef = useRef(null);
    const chestRef = useRef(null);
    const dropRef = useRef(null); // items that just dropped (shown as a small pop-up)
    const [dropShow, setDropShow] = useState(0);
    const [lvlToast, setLvlToast] = useState(null); // account level-up pop-up
    const prevLevel = useRef(save.level);
    useEffect(() => {
        if (save.level > prevLevel.current) {
            audio.sfx("levelup");
            setLvlToast(save.level);
            const t = setTimeout(() => setLvlToast(null), 2200);
            prevLevel.current = save.level;
            return () => clearTimeout(t);
        }
        prevLevel.current = save.level;
    }, [save.level]);
    const uid = useRef(0);

    const makeBattle = (s) =>
        createBattle({
            team: s.team.filter(Boolean),
            owned: gearedOwned(s),
            wave: s.wave,
            auto: s.settings.auto,
            target: s.settings.target,
            mult: rebirthMult(s.rebirth),
        });
    if (!battleRef.current) battleRef.current = makeBattle(save);
    const b = battleRef.current;
    b.auto = save.settings.auto;
    b.target = save.settings.target;
    b.mult = rebirthMult(save.rebirth); // permanent gold / gem / XP bonus from rebirths

    // turn engine events into floaters, banners and rewards
    const handleEvents = (events) => {
        const now = performance.now();
        let gold = 0,
            xp = 0,
            gems = 0,
            wave = null,
            kills = 0,
            bosses = 0;
        const drops = [];
        const metFoes = []; // enemies that appeared this frame (monster index)
        for (const e of events) {
            if (e.type === "hit")
                audio.sfx(e.side === "hero" ? "hurt" : e.crit ? "crit" : "hit");
            if (e.type === "kill") audio.sfx(e.boss ? "bossKill" : "kill");
            if (e.type === "heroDown") audio.sfx("heroDown");
            if (e.type === "ult") audio.sfx("ultCast");
            if (e.type === "ultFx") {
                if (e.fx === "aoe") audio.sfx("ultAoe");
                else if (e.fx === "slam") audio.sfx("ultSlam");
                else if (e.fx === "heal" || e.fx === "buff")
                    audio.sfx("ultHeal");
                else if (e.fx === "finale" && e.last) audio.sfx("ultFinale");
            }
            if (e.type === "waveStart" && e.boss) audio.sfx("bossAppear");
            if (e.type === "waveStart" && e.foes) metFoes.push(...e.foes);
            if (e.type === "waveClear")
                audio.sfx(e.boss ? "bossClear" : "waveClear");
            if (e.type === "chest") audio.sfx("chest");
            if (e.type === "foeSkill") {
                audio.sfx("ultCast");
                bannerRef.current = {
                    who: e.boss ? `BOSS · ${e.who}` : e.who,
                    name: e.name,
                    color: e.color,
                    finale: false,
                    foe: true,
                    small: !e.boss,
                    style: "",
                    born: now,
                };
            }
            if (e.type === "text")
                floatersRef.current.push({
                    id: ++uid.current,
                    x: e.x,
                    y: e.y,
                    text: e.text,
                    color: e.color,
                    big: true,
                    born: now,
                });
            if (e.type === "waveFail") audio.sfx("waveFail");
            if (e.type === "hit")
                floatersRef.current.push({
                    id: ++uid.current,
                    x: e.x + (Math.random() * 6 - 3),
                    y: e.y - 22,
                    text: e.dmg.toLocaleString(),
                    color:
                        e.side === "hero"
                            ? "#ff6b6b"
                            : e.crit
                              ? "#ffd23f"
                              : "#ffffff",
                    big: e.crit,
                    born: now,
                });
            if (e.type === "heal")
                floatersRef.current.push({
                    id: ++uid.current,
                    x: e.x,
                    y: e.y - 22,
                    text: `+${e.amount}`,
                    color: "#7dff8a",
                    born: now,
                });
            if (e.type === "impact")
                effectsRef.current.push({
                    id: ++uid.current,
                    x: e.x,
                    y: e.y,
                    color: e.color,
                    big: e.big,
                    kind: e.kind,
                    born: now,
                });
            if (e.type === "ultFx")
                effectsRef.current.push({
                    id: ++uid.current,
                    x: e.x,
                    y: e.y,
                    color: e.color,
                    fx: e.fx,
                    last: e.last,
                    style: e.style,
                    life: e.life || 800,
                    born: now,
                });
            if (e.type === "kill") {
                gold += n(e.gold);
                xp += n(e.xp);
                gems += n(e.gems);
                kills++;
                if (e.boss) bosses++;
                // rewards come from kills only, and show up right where the enemy fell
                floatersRef.current.push({
                    id: ++uid.current,
                    x: e.x - 3,
                    y: e.y - 34,
                    text: `+${e.gold}C`,
                    color: "#ffd23f",
                    born: now,
                });
                floatersRef.current.push({
                    id: ++uid.current,
                    x: e.x + 4,
                    y: e.y - 30,
                    text: `+${e.gems}G`,
                    color: "#7fd3ff",
                    born: now,
                });
            }
            if (e.type === "chest") {
                gems += n(e.gems);
                chestRef.current = { gems: n(e.gems), boss: e.boss, born: now };
            }
            if (e.type === "waveClear") {
                gems += n(e.gems);
                wave = e.wave + 1;
                drops.push(...waveDrops(e.wave, e.boss));
            }
            if (e.type === "ult")
                bannerRef.current = {
                    who: heroById(e.id).alias,
                    name: e.name,
                    color: e.color,
                    finale: e.finale,
                    style: e.style,
                    born: now,
                };
        }
        floatersRef.current = floatersRef.current.filter(
            (f) => now - f.born < 900,
        );
        effectsRef.current = effectsRef.current.filter(
            (f) => now - f.born < (f.life || 350),
        );
        if (metFoes.length)
            setSave((s) => {
                const seen = addSeen(s.seen, metFoes);
                return seen === s.seen ? s : { ...s, seen };
            });
        if (drops.length) {
            dropRef.current = { items: drops, born: now };
            setDropShow((k) => k + 1);
        }
        if (gold || xp || gems || wave || kills || drops.length) {
            setSave((s) => {
                let level = s.level,
                    x = s.xp + xp;
                while (x >= xpNeeded(level)) {
                    x -= xpNeeded(level);
                    level++;
                }
                let t = { ...s };
                for (const id of drops) t = addItem(t, id);
                return {
                    ...t,
                    gold: s.gold + gold,
                    gems: s.gems + gems,
                    xp: x,
                    level,
                    stats: {
                        kills: s.stats.kills + kills,
                        bosses: s.stats.bosses + bosses,
                    },
                    wave: wave ?? s.wave,
                    bestWave: Math.max(s.bestWave, wave ?? s.wave),
                };
            });
        }
    };

    // game loop (the battle is frozen while a menu screen is open)
    const speedRef = useRef(save.settings.speed);
    speedRef.current = save.settings.speed;
    const pausedRef = useRef(false);
    pausedRef.current =
        paused ||
        menu !== "battle" ||
        screen !== "game" ||
        b.heroes.length === 0;
    useEffect(() => {
        let raf,
            last = performance.now();
        const loop = (t) => {
            raf = requestAnimationFrame(loop); // schedule the next frame FIRST, so one error can never stop the game loop (a frozen battle)
            const dt = Math.min(100, t - last);
            last = t;
            try {
                if (!pausedRef.current)
                    step(battleRef.current, dt * speedRef.current);
                handleEvents(drainEvents(battleRef.current));
            } catch (err) {
                console.error("battle loop error:", err);
            }
            setFrame((f) => f + 1);
        };
        raf = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(raf);
    }, []);

    // team changed -> rebuild the fight with the new lineup; levels/stars changed -> refresh stats in place
    const teamKey = save.team.join(",");
    const firstRun = useRef(true);
    useEffect(() => {
        if (firstRun.current) {
            firstRun.current = false;
            return;
        }
        battleRef.current = makeBattle(save);
    }, [teamKey]);
    useEffect(() => {
        refreshStats(battleRef.current, gearedOwned(save));
    }, [save.owned, save.inv, save.equip]);

    // local autosave (cloud save comes in Part 5)
    useEffect(() => {
        const id = setTimeout(
            () =>
                localStorage.setItem(
                    SAVE_KEY,
                    JSON.stringify({ ...save, savedAt: Date.now() }),
                ),
            800,
        );
        return () => clearTimeout(id);
    }, [save]);

    // ---------- player actions ----------
    const setSetting = (k, v) =>
        setSave((s) => ({ ...s, settings: { ...s.settings, [k]: v } }));
    const rename = (name) =>
        setSave((s) => ({ ...s, name: name.trim().slice(0, 16) || s.name }));

    const levelUp = (id) =>
        setSave((s) => {
            const h = s.owned[id];
            if (!h || h.lvl >= MAX_LEVEL) return s;
            const cost = levelCost(h.lvl);
            if (s.gold < cost) return s;
            audio.sfx("upgrade");
            return {
                ...s,
                gold: s.gold - cost,
                owned: { ...s.owned, [id]: { ...h, lvl: h.lvl + 1 } },
            };
        });

    // equipment: one item copy is worn by one hero only (equipItem takes it off the previous hero)
    const doEquip = (heroId, uid) =>
        setSave((s) => {
            const r = equipItem(s, heroId, uid);
            if (r) audio.sfx("upgrade");
            return r || s;
        });
    const doUnequip = (heroId, slot) =>
        setSave((s) => unequipSlot(s, heroId, slot) || s);
    const doItemStar = (uid) =>
        setSave((s) => {
            const r = levelUpItem(s, uid);
            if (r) audio.sfx("upgrade");
            return r || s;
        });
    const doSell = (uid) => setSave((s) => sellItem(s, uid) || s);
    // item shop: a new stock when the timer runs out (free) or on request (costs a share of the gems)
    const doShopRefresh = (manual) =>
        setSave((s) => {
            const now = Date.now();
            if (!manual && !needsRefresh(s, now)) return s; // already refreshed (the timer effect can fire twice)
            return refreshShop(s, now, manual) || s;
        });
    const doShopBuy = (idx) =>
        setSave((s) => {
            const r = buyShopItem(s, idx);
            if (r) audio.sfx("chest");
            return r || s;
        });
    const doStarUp = (id) =>
        setSave((s) => {
            const r = starUp(s, id);
            if (r) audio.sfx("upgrade");
            return r || s;
        });

    // drag & drop result: validate the new line-up (owned heroes only, no duplicates, at least one hero)
    const setTeam = (next) => {
        if (hasFallen(battleRef.current)) return; // a hero is down: the line-up is locked until the next wave
        setSave((s) => {
            const seen = new Set();
            const team = [...next, null, null, null, null]
                .slice(0, MAX_TEAM)
                .map((id) => {
                    if (!id || !s.owned[id] || seen.has(id)) return null;
                    seen.add(id);
                    return id;
                });
            return team.some(Boolean) ? { ...s, team } : s;
        });
    };

    // ---------- defeat: pay a share of the gems to revive, or start over from wave 1
    const revive = () => {
        const cost = reviveCost(save.gems);
        if (battleRef.current.phase !== "defeated" || save.gems < cost) return;
        reviveTeam(battleRef.current);
        setSave((s) => ({ ...s, gems: s.gems - cost }));
    };
    const restart = () => {
        if (battleRef.current.phase !== "defeated") return;
        const next = { ...save, wave: 1 };
        battleRef.current = makeBattle(next);
        setSave(next);
    };

    // rebirth: back to wave 1 with level 1 heroes (stars, cards, gems and the team stay) for a permanent reward bonus
    const doRebirth = () => {
        const next = rebirth(save);
        if (!next) return false;
        audio.sfx("levelup");
        battleRef.current = makeBattle(next);
        setSave(next);
        setMenu("battle");
        return true;
    };

    const doSummon = (count, banner = "normal", free = false) => {
        const r = summon(save, count, banner, Math.random, free);
        if (!r) return null;
        let next = r.save;
        // early game: while the team still holds EVERY hero the player owns, new heroes join the free slots by themselves
        const wasAll = Object.keys(save.owned).every((id) =>
            save.team.includes(id),
        );
        if (wasAll && save.team.some((x) => !x)) {
            const fresh = [...new Set(r.results.map((x) => x.id))]
                .filter((id) => !next.team.includes(id))
                .sort(
                    (a, c) =>
                        TIERS.indexOf(heroById(c).rarity) -
                        TIERS.indexOf(heroById(a).rarity),
                );
            const team = [...next.team];
            for (const id of fresh) {
                const i = team.indexOf(null);
                if (i >= 0) team[i] = id;
            }
            next = { ...next, team };
        }
        setSave(next);
        return r.results;
    };

    // cloud save: a downloaded save replaces the local one and the page reloads, so the battle starts from it cleanly
    const applyRemote = (data) => {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        } catch {
            /* ignore */
        }
        window.location.reload();
    };
    const cloud = useCloud({ save, saveKey: SAVE_KEY, applyRemote });
    const cloudLabel = !cloud.enabled
        ? "☁ CLOUD SAVE"
        : cloud.user
          ? `☁ ${cloud.status === "synced" ? "SYNCED" : cloud.status === "error" ? "SYNC ERROR" : "SYNCING"}`
          : "☁ LOG IN / SAVE";
    const openCloud = () => setShowAccount(true);

    // ---- sound: music follows the screen (home / summon / world / boss), volumes follow the settings ----
    useEffect(() => {
        audio.install();
    }, []);
    useEffect(() => {
        audio.setVolumes({
            music: save.settings.musicVol,
            sfx: save.settings.sfxVol,
            muted: save.settings.muted,
        });
    }, [save.settings.musicVol, save.settings.sfxVol, save.settings.muted]);
    const world = worldOf(b.wave);
    const bossFight = b.phase === "fight" && b.enemies.some((e) => e.boss);
    const trackId =
        screen === "home"
            ? "home"
            : menu === "summon"
              ? "summon"
              : bossFight
                ? `boss${world}`
                : `w${world}`;
    useEffect(() => {
        audio.playMusic(trackId);
    }, [trackId]);
    const toggleMute = () => setSetting("muted", !save.settings.muted);

    const resetAll = async () => {
        await cloud.deleteCloud(); // a reset also clears the cloud copy, otherwise logging in again would bring everything back
        try {
            localStorage.removeItem(SAVE_KEY);
            localStorage.removeItem("pixel-realms-sync");
        } catch {
            /* ignore */
        }
        window.location.reload();
    };

    const close = () => setMenu("battle");
    const play = () => {
        setMenu(Object.keys(save.owned).length ? "battle" : "summon");
        setScreen("game");
    };
    const openSettings = () => setHomeSettings(true);
    const pick = (id) => {
        setBack("battle");
        if (id === "home") setScreen("home");
        else setMenu(id);
    };
    const closeLeaders = () => {
        setMenu(back);
        setBack("battle");
    };

    if (screen === "home")
        return (
            <>
                <Home
                    save={save}
                    onPlay={play}
                    onSettings={openSettings}
                    onCloud={openCloud}
                    cloudLabel={cloudLabel}
                    muted={save.settings.muted}
                    onMute={toggleMute}
                    onLeaders={() => setHomeLeaders(true)}
                />
                <div className="over-home">
                    <Suspense fallback={<LazyLoader />}>
                        {homeLeaders && (
                            <Leaderboard
                                cloud={cloud}
                                onClose={() => setHomeLeaders(false)}
                                onLogin={openCloud}
                            />
                        )}
                        {homeSettings && (
                            <Settings
                                fs={fs}
                                onReset={resetAll}
                                onClose={() => setHomeSettings(false)}
                                onCloud={openCloud}
                                cloudLabel={cloudLabel}
                                settings={save.settings}
                                onSetting={setSetting}
                            />
                        )}
                    </Suspense>
                    {showAccount && (
                        <Account
                            cloud={cloud}
                            onClose={() => setShowAccount(false)}
                        />
                    )}
                    <SyncConflict cloud={cloud} />
                </div>
            </>
        );

    return (
        <div className="game">
            <Battle
                battle={b}
                floaters={floatersRef.current}
                effects={effectsRef.current}
                banner={bannerRef.current}
                chest={chestRef.current}
                now={performance.now()}
            />
            <ItemToast drop={dropRef.current} k={dropShow} />
            {lvlToast && (
                <div className="lvl-toast">
                    <span>LEVEL UP!</span>
                    <b>LV {lvlToast}</b>
                </div>
            )}
            <div className="hud-top">
                <TopBar
                    save={save}
                    wave={b.wave}
                    onProfile={() => setMenu("profile")}
                />
                <Controls
                    paused={paused}
                    speed={save.settings.speed}
                    auto={save.settings.auto}
                    target={save.settings.target}
                    muted={save.settings.muted}
                    onMute={toggleMute}
                    fs={fs}
                    onPause={() => setPaused((p) => !p)}
                    onSpeed={() =>
                        setSetting(
                            "speed",
                            save.settings.speed === 3
                                ? 1
                                : save.settings.speed + 1,
                        )
                    }
                    onAuto={() =>
                        setSetting(
                            "auto",
                            AUTO_MODES[
                                (AUTO_MODES.indexOf(save.settings.auto) + 1) %
                                    AUTO_MODES.length
                            ],
                        )
                    }
                    onTarget={() =>
                        setSetting(
                            "target",
                            save.settings.target === "focus"
                                ? "random"
                                : "focus",
                        )
                    }
                />
            </div>
            <Menu active={menu} onSelect={pick} />
            <HeroCards battle={b} onUlt={(id, slot) => castUlt(b, id, slot)} />
            {paused && <div className="center-msg pause">PAUSED</div>}
            {menu === "battle" && b.heroes.length === 0 && (
                <div className="empty-team">
                    <b>NO HEROES YET</b>
                    <span>Summon your first heroes to start fighting.</span>
                    <button
                        className="btn green"
                        onClick={() => setMenu("summon")}
                    >
                        SUMMON ▶
                    </button>
                </div>
            )}
            {menu === "battle" && b.phase === "hold" && (
                <button
                    className="btn green next-wave"
                    onClick={() => advanceWave(b)}
                >
                    NEXT WAVE ▶
                    {hasFallen(b) && (
                        <small>fallen heroes return at 30% HP</small>
                    )}
                </button>
            )}
            {menu === "battle" && b.phase === "defeated" && (
                <DefeatModal
                    wave={b.wave}
                    gems={save.gems}
                    cost={reviveCost(save.gems)}
                    onRevive={revive}
                    onRestart={restart}
                />
            )}

            <Suspense fallback={<LazyLoader />}>
                {menu === "heroes" && (
                    <Heroes
                        save={save}
                        teamLocked={hasFallen(b)}
                        onLevel={levelUp}
                        onSetTeam={setTeam}
                        onStarUp={doStarUp}
                        gear={{
                            equip: doEquip,
                            unequip: doUnequip,
                            star: doItemStar,
                            sell: doSell,
                        }}
                        onClose={close}
                    />
                )}
                {menu === "summon" && (
                    <Store
                        save={save}
                        onSummon={doSummon}
                        onRefresh={doShopRefresh}
                        onBuy={doShopBuy}
                        onClose={close}
                    />
                )}
                {menu === "profile" && (
                    <Profile
                        save={save}
                        onRename={rename}
                        onRebirth={doRebirth}
                        onClose={close}
                        onLeaders={() => {
                            setBack("profile");
                            setMenu("leaders");
                        }}
                    />
                )}
                {menu === "leaders" && (
                    <Leaderboard
                        cloud={cloud}
                        onClose={closeLeaders}
                        onLogin={openCloud}
                    />
                )}
                {menu === "settings" && (
                    <Settings
                        fs={fs}
                        onReset={resetAll}
                        onClose={close}
                        onCloud={openCloud}
                        cloudLabel={cloudLabel}
                        settings={save.settings}
                        onSetting={setSetting}
                    />
                )}
            </Suspense>
            {showAccount && (
                <div className="over-home">
                    <Account
                        cloud={cloud}
                        onClose={() => setShowAccount(false)}
                    />
                </div>
            )}
            <div className="over-home">
                <SyncConflict cloud={cloud} />
            </div>
        </div>
    );
}
