import { useState, useEffect, useMemo } from "react";
import { HEROES, FACTIONS, RARITY, TIERS, heroById } from "../game/data.js";
import { heroStats, skillList } from "../game/engine.js";
import { heroSprite } from "../game/sprites.js";
import { Burst } from "./Fx.jsx";
import {
    levelCost,
    heroPower,
    MAX_LEVEL,
    MAX_STARS,
    starCost,
} from "../game/economy.js";
import { gearedOwned, gearBonus } from "../game/items.js";
import { GearPanel, ItemPicker } from "./Gear.jsx";
import { Bag, ItemIndex } from "./Items.jsx";
import FoeIndex from "./FoeIndex.jsx";
import { BUFF_LABEL } from "../game/balance.js";

const ORDER = Object.fromEntries([...TIERS].reverse().map((t, i) => [t, i])); // best tier first
const FKEYS = Object.keys(FACTIONS);
const fmt = (n) => Math.floor(n).toLocaleString();
const ULT_TEXT = {
    aoe: (m) => `Hits every enemy for ${m}x ATK`,
    single: (m) => `Hits the strongest enemy for ${m}x ATK`,
    heal: (m) => `Heals the team 35% and hits every enemy for ${m}x ATK`,
    finale: (m, d) =>
        `Hits every enemy ${d.hits} times for ${m}x ATK in total, and time stands still while it plays`,
    buff: (m, d) =>
        `Team buff: the whole team gets +${Math.round(d.pct * 100)}% ${BUFF_LABEL[d.stat]} for ${Math.round(d.dur / 1000)}s (no damage)`,
};
const SKILL_TITLE = ["SKILL I", "SKILL II", "ULTIMATE"];

const CMP = {
    rarity: (a, b) =>
        ORDER[a.rarity] - ORDER[b.rarity] ||
        FKEYS.indexOf(a.faction) - FKEYS.indexOf(b.faction) ||
        a.alias.localeCompare(b.alias),
    name: (a, b) => a.alias.localeCompare(b.alias),
    faction: (a, b) =>
        FKEYS.indexOf(a.faction) - FKEYS.indexOf(b.faction) ||
        ORDER[a.rarity] - ORDER[b.rarity] ||
        a.alias.localeCompare(b.alias),
};
const SORTS = [
    ["rarity", "RARITY"],
    ["name", "NAME"],
    ["faction", "FACTION"],
    ["power", "POWER"],
];

// Split an already-sorted list into headed sections (only when sorting by rarity or faction).
function groupBy(list, sort) {
    if (sort !== "rarity" && sort !== "faction")
        return [{ key: "all", title: null, items: list }];
    const out = [];
    list.forEach((h) => {
        const k = sort === "rarity" ? h.rarity : h.faction;
        let g = out[out.length - 1];
        if (!g || g.key !== k) {
            g = {
                key: k,
                title: sort === "rarity" ? k : FACTIONS[k].name,
                color: sort === "rarity" ? RARITY[k].color : FACTIONS[k].color,
                items: [],
            };
            out.push(g);
        }
        g.items.push(h);
    });
    return out;
}

const Stars = ({ n }) => (
    <div className="stars">
        {"★".repeat(n)}
        <span>{"★".repeat(MAX_STARS - n)}</span>
    </div>
);

// Full details live here, opened by clicking a hero card.
function HeroModal({
    hero: h,
    prog: rawProg,
    save,
    gear,
    gold,
    inTeam,
    teamCount,
    teamLocked,
    onToggleTeam,
    onLevel,
    onStarUp,
    onClose,
}) {
    const gb = gearBonus(save, h.id);
    const prog = { ...rawProg, gear: gb }; // stats and power include the equipment
    const cur = heroStats(h.id, prog);
    const nxt = heroStats(h.id, { ...prog, lvl: prog.lvl + 1 });
    const [view, setView] = useState("stats"); // stats | gear
    const [slot, setSlot] = useState(null); // equipment slot whose item list is open
    const cost = levelCost(prog.lvl);
    const maxed = prog.lvl >= MAX_LEVEL;
    const maxStars = prog.stars >= MAX_STARS;
    const cards = prog.cards || 0;
    const sc = starCost(h.rarity, prog.stars); // { cards, gold } of the next star, null at max stars
    const cardsOk = !!sc && cards >= sc.cards;
    const starReady = cardsOk && gold >= sc.gold;
    const [frame, setFrame] = useState(0); // idle animation: alternate the two idle poses
    const [fx, setFx] = useState(null); // { kind, n }: reward effect to play (n changes every time so it replays)
    const doLevel = () => {
        onLevel(h.id);
        setFx({ kind: "level", n: Date.now() });
    };
    const doStar = () => {
        onStarUp(h.id);
        setFx({ kind: "star", n: Date.now() });
    };
    useEffect(() => {
        const t = setInterval(() => setFrame((f) => 1 - f), 450);
        return () => clearInterval(t);
    }, []);
    return (
        <div className="modal" onClick={onClose}>
            <div
                className="modal-box hero-modal"
                style={{ "--r": RARITY[h.rarity].color }}
                onClick={(e) => e.stopPropagation()}
            >
                <button className="x" onClick={onClose} aria-label="Close">
                    ✕
                </button>
                <div className="mb-body">
                    <div className="hm-left">
                        {fx && <Burst key={`b${fx.n}`} kind={fx.kind} />}
                        <div
                            key={`s${fx?.n}`}
                            className={`hm-wrap ${fx ? `pop-${fx.kind}` : ""}`}
                        >
                            <img
                                className="px hm-idle"
                                src={heroSprite(h, frame ? "idle1" : "idle0")}
                                alt={h.alias}
                                style={
                                    h.look.aura
                                        ? {
                                              filter: `drop-shadow(0 0 6px ${h.look.aura})`,
                                          }
                                        : undefined
                                }
                            />
                        </div>
                        <div className="hm-name">
                            {h.alias.toUpperCase()} <em>{h.rarity}</em>
                        </div>
                        <div style={{ color: FACTIONS[h.faction].color }}>
                            {h.title}
                        </div>
                        <div className="muted">{FACTIONS[h.faction].name}</div>
                        <Stars n={prog.stars} />
                    </div>
                    <div
                        key={`r${fx?.n}`}
                        className={`hm-right ${fx ? `flash-${fx.kind}` : ""}`}
                    >
                        <div className="hm-tabs">
                            <button
                                className={view === "stats" ? "on" : ""}
                                onClick={() => setView("stats")}
                            >
                                STATS
                            </button>
                            <button
                                className={view === "gear" ? "on" : ""}
                                onClick={() => setView("gear")}
                            >
                                GEAR
                            </button>
                        </div>
                        {view === "gear" && (
                            <GearPanel
                                save={save}
                                heroId={h.id}
                                onSlot={setSlot}
                            />
                        )}
                        {view === "stats" && (
                            <>
                                <div className="srow">
                                    <span>LEVEL</span>
                                    <b>{prog.lvl}</b>
                                </div>
                                <div className="srow">
                                    <span>HP</span>
                                    <b>
                                        {fmt(cur.hp)}
                                        {!maxed && (
                                            <small>→ {fmt(nxt.hp)}</small>
                                        )}
                                    </b>
                                </div>
                                <div className="srow">
                                    <span>ATK</span>
                                    <b>
                                        {fmt(cur.atk)}
                                        {!maxed && (
                                            <small>→ {fmt(nxt.atk)}</small>
                                        )}
                                    </b>
                                </div>
                                <div className="srow">
                                    <span>ATTACKS EVERY</span>
                                    <b>{(h.spd / 1000).toFixed(1)}s</b>
                                </div>
                                <div className="srow">
                                    <span>POWER</span>
                                    <b>{fmt(heroPower(h.id, prog))}</b>
                                </div>
                                {(gb.crit > 0 || gb.def > 0) && (
                                    <div className="srow">
                                        <span>CRIT / DEF</span>
                                        <b>
                                            {Math.round(cur.crit * 100)}% /{" "}
                                            {Math.round(cur.def * 100)}%
                                        </b>
                                    </div>
                                )}
                                {skillList(h).map(({ slot, def, max }) => (
                                    <div key={slot} className="ultbox">
                                        <small>
                                            {SKILL_TITLE[slot]} · {max} ENERGY
                                        </small>
                                        <br />
                                        <b>{def.name}</b>
                                        <br />
                                        {ULT_TEXT[def.type](def.mult, def)}
                                    </div>
                                ))}
                            </>
                        )}
                        <div className={`cbar tall ${cardsOk ? "ready" : ""}`}>
                            <div
                                style={{
                                    width: `${maxStars ? 100 : Math.min(100, (cards / sc.cards) * 100)}%`,
                                }}
                            />
                            <span>
                                {maxStars
                                    ? "MAX STARS"
                                    : `CARDS ${cards}/${sc.cards}`}
                            </span>
                        </div>
                        <div className="hbtns">
                            {inTeam ? (
                                <button
                                    className="btn red"
                                    disabled={teamLocked || teamCount <= 1}
                                    onClick={onToggleTeam}
                                    title={
                                        teamCount <= 1
                                            ? "One hero must stay on the team"
                                            : ""
                                    }
                                >
                                    − REMOVE FROM TEAM
                                </button>
                            ) : (
                                <button
                                    className="btn blue"
                                    disabled={teamLocked}
                                    onClick={onToggleTeam}
                                    title={
                                        teamLocked
                                            ? "Team is locked until the next wave"
                                            : ""
                                    }
                                >
                                    + ADD TO TEAM
                                </button>
                            )}
                            {!maxStars && (
                                <button
                                    className="btn gold"
                                    disabled={!starReady}
                                    onClick={doStar}
                                    title={
                                        cardsOk ? "" : `Needs ${sc.cards} cards`
                                    }
                                >
                                    ★ STAR UP C {fmt(sc.gold)}
                                </button>
                            )}
                            <button
                                className="btn green"
                                disabled={maxed || gold < cost}
                                onClick={doLevel}
                            >
                                {maxed
                                    ? "MAX LEVEL"
                                    : `LEVEL UP C ${fmt(cost)}`}
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            {slot && (
                <ItemPicker
                    save={save}
                    heroId={h.id}
                    slot={slot}
                    onPick={(uid) => gear.equip(h.id, uid)}
                    onUnequip={() => gear.unequip(h.id, slot)}
                    onClose={() => setSlot(null)}
                />
            )}
        </div>
    );
}

// Shown when the team is full: pick which team hero the new one replaces.
function SwapModal({ hero: h, team, owned, onPick, onClose }) {
    return (
        <div className="modal swap-modal" onClick={onClose}>
            <div
                className="modal-box swap-box"
                onClick={(e) => e.stopPropagation()}
            >
                <button className="x" onClick={onClose} aria-label="Close">
                    ✕
                </button>
                <h2>TEAM IS FULL</h2>
                <p className="swap-sub">
                    Pick a hero to replace with{" "}
                    <b style={{ color: RARITY[h.rarity].color }}>
                        {h.alias.toUpperCase()}
                    </b>
                </p>
                <div className="swap-grid">
                    {team.map((id, i) => {
                        const t = id && heroById(id);
                        if (!t) return null;
                        const prog = owned[id];
                        return (
                            <button
                                key={id}
                                className="swap-slot"
                                style={{
                                    "--r": RARITY[t.rarity].color,
                                    "--f": FACTIONS[t.faction].color,
                                }}
                                onClick={() => onPick(i)}
                            >
                                <div className="tplate">
                                    <img
                                        className="px"
                                        src={heroSprite(t)}
                                        alt=""
                                    />
                                </div>
                                <b>{t.alias.toUpperCase()}</b>
                                <small>
                                    {t.rarity} · LV {prog.lvl}
                                </small>
                                <small>PWR {fmt(heroPower(id, prog))}</small>
                                <em>REPLACE</em>
                            </button>
                        );
                    })}
                </div>
                <button className="btn purple" onClick={onClose}>
                    CANCEL
                </button>
            </div>
        </div>
    );
}

export default function Heroes({
    save,
    teamLocked = false,
    onLevel,
    onSetTeam,
    onStarUp,
    gear,
    onClose,
}) {
    const [tab, setTab] = useState("mine"); // mine | bag | index | items
    const geared = useMemo(
        () => gearedOwned(save),
        [save.owned, save.inv, save.equip],
    );
    const [sort, setSort] = useState("rarity");
    const [sel, setSel] = useState(null); // hero id whose details are open
    const [q, setQ] = useState(""); // name search (only matches heroes you own: undiscovered ones stay hidden)
    const [tierF, setTierF] = useState(null); // null = all tiers
    const [shut, setShut] = useState({}); // collapsed sections, keyed by tab + section
    const [info, setInfo] = useState(false); // the collection details popup (index tab)
    const [drag, setDrag] = useState(null); // { id, from } while a hero is being dragged (from = slot index, or null when from the list)
    const [over, setOver] = useState(null); // slot index (or 'list') under the pointer
    const [swap, setSwap] = useState(null); // hero id waiting for the player to choose which team hero it replaces
    const [tools, setTools] = useState(() => {
        try {
            return localStorage.getItem("pixel-realms-heroes-tools") !== "0";
        } catch {
            return true;
        }
    }); // sort / search / tier filters visible
    const toggleTools = () =>
        setTools((v) => {
            const n = !v;
            try {
                localStorage.setItem(
                    "pixel-realms-heroes-tools",
                    n ? "1" : "0",
                );
            } catch {
                /* ignore */
            }
            return n;
        });

    // drop a hero on a slot: move / swap inside the team, or bring one in from the list
    const dropOnSlot = (to) => {
        if (!drag || teamLocked) {
            endDrag();
            return;
        }
        const t = [...save.team];
        const occupant = t[to];
        if (drag.from !== null) {
            t[drag.from] = occupant;
            t[to] = drag.id;
        } else {
            const idx = t.indexOf(drag.id);
            if (idx >= 0) t[idx] = occupant;
            t[to] = drag.id;
        }
        onSetTeam(t);
        setDrag(null);
        setOver(null);
    };
    // drop a team hero back on the list: take it off the team (one hero must stay)
    const dropOnList = () => {
        if (drag && !teamLocked && drag.from !== null && teamCount > 1) {
            const t = [...save.team];
            t[drag.from] = null;
            onSetTeam(t);
        }
        setDrag(null);
        setOver(null);
    };
    const endDrag = () => {
        setDrag(null);
        setOver(null);
    };
    // hero popup button: add to the first free slot, or (team full) ask which hero to replace. In the team already: take it off.
    const toggleTeam = (id) => {
        if (teamLocked) return;
        const t = [...save.team];
        const at = t.indexOf(id);
        if (at >= 0) {
            if (teamCount > 1) {
                t[at] = null;
                onSetTeam(t);
            }
            return;
        }
        const free = t.findIndex((x) => !x);
        if (free >= 0) {
            t[free] = id;
            onSetTeam(t);
        } else setSwap(id);
    };
    const replaceSlot = (slot) => {
        if (!swap || teamLocked) {
            setSwap(null);
            return;
        }
        const t = [...save.team];
        t[slot] = swap;
        onSetTeam(t);
        setSwap(null);
    };
    const teamCount = save.team.filter(Boolean).length;
    const power = (h) => heroPower(h.id, geared[h.id]);
    const eff = tab === "index" && sort === "power" ? "rarity" : sort; // power sort only makes sense for owned heroes
    const sorter = eff === "power" ? (a, b) => power(b) - power(a) : CMP[eff];
    const owned = HEROES.filter((h) => save.owned[h.id]).sort(sorter);
    const locked = HEROES.filter((h) => !save.owned[h.id]).sort(CMP.rarity);
    // Index sorted by faction or rarity: hidden heroes join their faction group (still shown only as "?")
    const merge = tab === "index" && (eff === "faction" || eff === "rarity");
    const query = q.trim().toLowerCase();
    const filtering = !!query || !!tierF;
    const byTier = (h) => !tierF || h.rarity === tierF;
    const ownedF = owned.filter(
        (h) => byTier(h) && (!query || h.alias.toLowerCase().includes(query)),
    );
    const lockedF = query ? [] : locked.filter(byTier);
    const shown = merge ? [...ownedF, ...lockedF].sort(CMP[eff]) : ownedF;
    const teamPower = owned
        .filter((h) => save.team.includes(h.id))
        .reduce((s, h) => s + power(h), 0);
    const rarityCount = (r) =>
        `${owned.filter((h) => h.rarity === r).length}/${HEROES.filter((h) => h.rarity === r).length}`;
    const selHero = sel && heroById(sel);
    const sorts = SORTS.filter(([k]) => tab === "mine" || k !== "power");

    const card = (h, showLevel) => {
        const prog = save.owned[h.id];
        const rc = RARITY[h.rarity].color;
        if (!prog) {
            return (
                <div
                    key={h.id}
                    className="hc locked"
                    style={{ "--r": rc, "--f": "#4a4380" }}
                >
                    <div className="plate">
                        <span className="qm">?</span>
                        <em className="pill">{h.rarity}</em>
                    </div>
                    <div className="hn">???</div>
                </div>
            );
        }
        const inTeam = save.team.includes(h.id);
        const sc = starCost(h.rarity, prog.stars);
        const ready =
            !!sc && (prog.cards || 0) >= sc.cards && save.gold >= sc.gold;
        return (
            <div
                key={h.id}
                className={`hc ${inTeam ? "inteam" : ""} ${drag?.id === h.id ? "dragging" : ""} ${RARITY[h.rarity].glow ? "glowing" : ""}`}
                style={{ "--r": rc, "--f": FACTIONS[h.faction].color }}
                onClick={() => setSel(h.id)}
                draggable={tab === "mine" && !teamLocked}
                onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", h.id);
                    setDrag({ id: h.id, from: null });
                }}
                onDragEnd={endDrag}
            >
                <div className="plate">
                    <img
                        className="px"
                        draggable={false}
                        src={heroSprite(h)}
                        alt=""
                        style={
                            h.look.aura
                                ? {
                                      filter: `drop-shadow(0 0 4px ${h.look.aura})`,
                                  }
                                : undefined
                        }
                    />
                    {inTeam && <span className="badge">TEAM</span>}
                    <em className="pill">{h.rarity}</em>
                    {ready && <i className="dot" />}
                </div>
                <div className="hn">{h.alias.toUpperCase()}</div>
                <div
                    className="hf"
                    style={{ color: FACTIONS[h.faction].color }}
                >
                    {FACTIONS[h.faction].name}
                </div>
                <div className="hrow">
                    <Stars n={prog.stars} />
                    {showLevel && <span className="clv">LV {prog.lvl}</span>}
                </div>
            </div>
        );
    };

    const anyShut = Object.entries(shut).some(
        ([k, v]) => v && k.startsWith(`${tab}:`),
    );
    const isShut = (k) => !filtering && !!shut[`${tab}:${k}`];
    const toggle = (k) =>
        setShut((o) => ({ ...o, [`${tab}:${k}`]: !o[`${tab}:${k}`] }));
    const sections = (list, showLevel) =>
        groupBy(list, eff).map((g) => (
            <section key={g.key}>
                {g.title && (
                    <button
                        className="hh"
                        style={{ "--c": g.color }}
                        onClick={() => toggle(g.key)}
                    >
                        <i>{isShut(g.key) ? "▶" : "▼"}</i>
                        <b>{g.title}</b>
                        <span>{g.items.length}</span>
                    </button>
                )}
                {!isShut(g.key) && (
                    <div className="hgrid">
                        {g.items.map((h) => card(h, showLevel))}
                    </div>
                )}
            </section>
        ));
    const inIndex = tab === "index" || tab === "items" || tab === "foes";

    const head = (
        <>
            <div className="screen-head">
                <h2 style={{ flex: 1 }}>HEROES</h2>
                <span className="coin">C {fmt(save.gold)}</span>
                <button className="btn purple" onClick={onClose}>
                    CLOSE
                </button>
            </div>
            <div className="tabs htabs">
                {[
                    ["mine", "MY HEROES"],
                    ["bag", "BAG"],
                    ["index", "INDEX"],
                ].map(([k, label]) => (
                    <button
                        key={k}
                        className={`tab ${(k === "index" ? inIndex : tab === k) ? "on" : ""}`}
                        onClick={() =>
                            setTab(k === "index" && inIndex ? tab : k)
                        }
                    >
                        {label}
                    </button>
                ))}
            </div>
            {inIndex && (
                <div className="tabs htabs subtabs">
                    {[
                        ["index", "HEROES"],
                        ["items", "ITEMS"],
                        ["foes", "MONSTERS"],
                    ].map(([k, label]) => (
                        <button
                            key={k}
                            className={`tab ${tab === k ? "on" : ""}`}
                            onClick={() => setTab(k)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            )}
        </>
    );
    if (tab === "bag" || tab === "items" || tab === "foes") {
        return (
            <div className="screen">
                {head}
                {tab === "bag" ? (
                    <Bag save={save} gear={gear} />
                ) : tab === "items" ? (
                    <ItemIndex save={save} />
                ) : (
                    <FoeIndex save={save} />
                )}
            </div>
        );
    }

    return (
        <div className={`screen ${selHero ? "locked" : ""}`}>
            {head}

            {tab === "mine" && teamLocked && (
                <div className="tlock">
                    🔒 A HERO HAS FALLEN · TEAM LOCKED UNTIL THE NEXT WAVE
                </div>
            )}
            {tab === "mine" && (
                <div className={`tstrip ${drag ? "dragging" : ""}`}>
                    <div className="tinfo">
                        <span>TEAM</span>
                        <b>{teamCount}/4</b>
                        <small>
                            <i>POWER </i>
                            {fmt(teamPower)}
                        </small>
                    </div>
                    {save.team.map((id, i) => {
                        const h = id && heroById(id);
                        const prog = h && save.owned[id];
                        return (
                            <div
                                key={i}
                                className={`tslot ${h ? "filled" : ""} ${over === i ? "over" : ""}`}
                                style={
                                    h
                                        ? {
                                              "--r": RARITY[h.rarity].color,
                                              "--f": FACTIONS[h.faction].color,
                                          }
                                        : undefined
                                }
                                onClick={() => h && setSel(id)}
                                draggable={!!h && !teamLocked}
                                onDragStart={(e) => {
                                    e.dataTransfer.effectAllowed = "move";
                                    e.dataTransfer.setData("text/plain", id);
                                    setDrag({ id, from: i });
                                }}
                                onDragEnd={endDrag}
                                onDragOver={(e) => {
                                    if (drag) {
                                        e.preventDefault();
                                        setOver(i);
                                    }
                                }}
                                onDragLeave={() =>
                                    setOver((o) => (o === i ? null : o))
                                }
                                onDrop={(e) => {
                                    e.preventDefault();
                                    dropOnSlot(i);
                                }}
                            >
                                {h ? (
                                    <>
                                        <div className="tplate">
                                            <img
                                                className="px"
                                                draggable={false}
                                                src={heroSprite(h)}
                                                alt=""
                                            />
                                        </div>
                                        <b>{h.alias.toUpperCase()}</b>
                                        <small>
                                            LV {prog.lvl} ·{" "}
                                            {"★".repeat(prog.stars)}
                                        </small>
                                        {drag && drag.id !== id && (
                                            <em className="dhint">
                                                {drag.from === null
                                                    ? "REPLACE"
                                                    : "SWAP"}
                                            </em>
                                        )}
                                    </>
                                ) : (
                                    <span className="empty">
                                        {drag ? "DROP HERE" : "EMPTY"}
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            <div className="tbar">
                <div className="tcount">
                    {tab === "mine" ? (
                        <span>
                            <b>{owned.length}</b> HEROES
                        </span>
                    ) : (
                        <>
                            <span>
                                COLLECTED{" "}
                                <b>
                                    {owned.length}/{HEROES.length}
                                </b>
                            </span>
                            <button
                                className={`ibtn ${info ? "on" : ""}`}
                                onClick={() => setInfo(!info)}
                                aria-label="Collection details"
                                title="Collection details"
                            >
                                i
                            </button>
                            {info && (
                                <div
                                    className="info-away"
                                    onClick={() => setInfo(false)}
                                />
                            )}
                            {info && (
                                <div className="infopop">
                                    {[...TIERS].reverse().map((r) => (
                                        <span
                                            key={r}
                                            style={{ color: RARITY[r].color }}
                                        >
                                            {r} {rarityCount(r)}
                                        </span>
                                    ))}
                                    {FKEYS.map((k) => (
                                        <span
                                            key={k}
                                            className="fchip"
                                            style={{ "--c": FACTIONS[k].color }}
                                        >
                                            <i />
                                            {FACTIONS[k].name}{" "}
                                            {
                                                owned.filter(
                                                    (h) => h.faction === k,
                                                ).length
                                            }
                                        </span>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
                <button
                    className={`sbtn tools-btn ${tools ? "on" : ""}`}
                    onClick={toggleTools}
                    aria-expanded={tools}
                >
                    FILTERS {tools ? "▲" : "▼"}
                    {!tools && filtering && <i className="fdot" />}
                </button>
                {tools && (
                    <>
                        <div className="sorts">
                            <span>SORT</span>
                            {sorts.map(([k, label]) => (
                                <button
                                    key={k}
                                    className={`sbtn ${eff === k ? "on" : ""}`}
                                    onClick={() => setSort(k)}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        <label className="m-sel sort-sel">
                            <span>SORT</span>
                            <select
                                value={eff}
                                onChange={(e) => setSort(e.target.value)}
                            >
                                {sorts.map(([k, label]) => (
                                    <option key={k} value={k}>
                                        {label}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </>
                )}
            </div>

            {tools && (
                <div className="filters">
                    <input
                        className="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="SEARCH NAME"
                        maxLength={20}
                    />
                    <select
                        className="m-sel tier-sel"
                        value={tierF || ""}
                        onChange={(e) => setTierF(e.target.value || null)}
                        aria-label="Filter by tier"
                    >
                        <option value="">ALL TIERS</option>
                        {[...TIERS].reverse().map((t) => (
                            <option key={t} value={t}>
                                {t}
                            </option>
                        ))}
                    </select>
                    <div className="tierchips">
                        <button
                            className={`tchip ${!tierF ? "on" : ""}`}
                            onClick={() => setTierF(null)}
                        >
                            ALL
                        </button>
                        {[...TIERS].reverse().map((t) => (
                            <button
                                key={t}
                                className={`tchip ${tierF === t ? "on" : ""}`}
                                style={{ "--c": RARITY[t].color }}
                                onClick={() => setTierF(tierF === t ? null : t)}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                    <button
                        className="sbtn"
                        onClick={() =>
                            setShut(
                                anyShut
                                    ? {}
                                    : Object.fromEntries(
                                          [
                                              ...TIERS,
                                              ...FKEYS,
                                              "undiscovered",
                                          ].map((k) => [`${tab}:${k}`, true]),
                                      ),
                            )
                        }
                    >
                        <span className="d-only">
                            {anyShut ? "EXPAND ALL" : "COLLAPSE ALL"}
                        </span>
                        <span className="m-only">
                            {anyShut ? "▶ ALL" : "▼ ALL"}
                        </span>
                    </button>
                </div>
            )}

            <div
                className={`hlist ${drag?.from !== null && drag ? "dropzone" : ""} ${over === "list" ? "over" : ""}`}
                onDragOver={(e) => {
                    if (drag && drag.from !== null) {
                        e.preventDefault();
                        setOver("list");
                    }
                }}
                onDragLeave={() => setOver((o) => (o === "list" ? null : o))}
                onDrop={(e) => {
                    e.preventDefault();
                    dropOnList();
                }}
            >
                {sections(shown, tab === "mine")}
                {filtering && shown.length === 0 && (
                    <div className="nores">NO HEROES MATCH</div>
                )}
                {tab === "index" && !merge && lockedF.length > 0 && (
                    <section>
                        <button
                            className="hh"
                            style={{ "--c": "#6b6a8a" }}
                            onClick={() => toggle("undiscovered")}
                        >
                            <i>{isShut("undiscovered") ? "▶" : "▼"}</i>
                            <b>UNDISCOVERED</b>
                            <span>
                                {lockedF.length}/{locked.length}
                            </span>
                        </button>
                        {!isShut("undiscovered") && (
                            <div className="hgrid">
                                {lockedF.map((h) => card(h, false))}
                            </div>
                        )}
                    </section>
                )}
            </div>

            {selHero && save.owned[sel] && (
                <HeroModal
                    hero={selHero}
                    prog={save.owned[sel]}
                    save={save}
                    gear={gear}
                    gold={save.gold}
                    inTeam={save.team.includes(sel)}
                    teamCount={teamCount}
                    teamLocked={teamLocked}
                    onToggleTeam={() => toggleTeam(sel)}
                    onLevel={onLevel}
                    onStarUp={onStarUp}
                    onClose={() => {
                        setSwap(null);
                        setSel(null);
                    }}
                />
            )}
            {swap && heroById(swap) && (
                <SwapModal
                    hero={heroById(swap)}
                    team={save.team}
                    owned={save.owned}
                    onPick={replaceSlot}
                    onClose={() => setSwap(null)}
                />
            )}
        </div>
    );
}
