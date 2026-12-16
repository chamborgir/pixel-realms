import { useState } from "react";

const NAV = [
    { id: "battle", label: "BATTLE", icon: "⚔" },
    { id: "heroes", label: "HEROES", icon: "☺" },
    { id: "summon", label: "SUMMON", icon: "✦" },
    { id: "leaders", label: "RANKING", icon: "♛" },
    { id: "profile", label: "PROFILE", icon: "★" },
    { id: "settings", label: "SETTINGS", icon: "⚙" },
    { id: "home", label: "HOME", icon: "⌂" },
];

// Minimalist navigation. On a wide screen it is a slim icon rail on the left. When the screen gets narrow the rail
// disappears and the hamburger button (top right) opens the same list as a drawer.
export default function Menu({ active, onSelect, fs }) {
    const [open, setOpen] = useState(false);
    const go = (id) => {
        setOpen(false);
        onSelect(id);
    };
    return (
        <>
            <nav className="rail" aria-label="Menu">
                {NAV.map((m) => (
                    <button
                        key={m.id}
                        className={active === m.id ? "on" : ""}
                        title={m.label}
                        onClick={() => go(m.id)}
                    >
                        <span>{m.icon}</span>
                        <small>{m.label}</small>
                    </button>
                ))}
                {fs && fs.supported && (
                    <button
                        className={fs.on ? "on" : ""}
                        title="FULL SCREEN"
                        onClick={fs.toggle}
                    >
                        <span>{fs.on ? "⤡" : "⤢"}</span>
                        <small>FULL</small>
                    </button>
                )}
            </nav>

            <button
                className={`burger ${open ? "open" : ""}`}
                aria-label="Menu"
                aria-expanded={open}
                onClick={() => setOpen((o) => !o)}
            >
                <i />
                <i />
                <i />
            </button>
            {open && (
                <div className="drawer-back" onClick={() => setOpen(false)} />
            )}
            <aside
                className={`drawer ${open ? "open" : ""}`}
                aria-hidden={!open}
            >
                {NAV.map((m) => (
                    <button
                        key={m.id}
                        className={`drawer-item ${active === m.id ? "on" : ""}`}
                        tabIndex={open ? 0 : -1}
                        onClick={() => go(m.id)}
                    >
                        <span className="icon">{m.icon}</span>
                        {m.label}
                    </button>
                ))}
                {fs && fs.supported && (
                    <button
                        className={`drawer-item ${fs.on ? "on" : ""}`}
                        tabIndex={open ? 0 : -1}
                        onClick={() => {
                            setOpen(false);
                            fs.toggle();
                        }}
                    >
                        <span className="icon">{fs.on ? "⤡" : "⤢"}</span>
                        {fs.on ? "EXIT FULL SCREEN" : "FULL SCREEN"}
                    </button>
                )}
            </aside>
        </>
    );
}
