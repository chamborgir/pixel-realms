import { useEffect, useState } from "react";

// Fullscreen for clear gameplay. Works on Android / desktop / iPad. iPhone Safari has no fullscreen API for web pages,
// so there the button is hidden (the "Add to Home Screen" install is fullscreen already, see index.html).
const root = () => document.documentElement;
const request = (el) =>
    el.requestFullscreen ||
    el.webkitRequestFullscreen ||
    el.msRequestFullscreen;
const exit = () =>
    document.exitFullscreen ||
    document.webkitExitFullscreen ||
    document.msExitFullscreen;
const current = () =>
    document.fullscreenElement || document.webkitFullscreenElement || null;

export const canFullscreen = () =>
    typeof document !== "undefined" &&
    !!request(root()) &&
    document.fullscreenEnabled !== false;

export function useFullscreen() {
    const [on, setOn] = useState(() => !!current());
    useEffect(() => {
        const h = () => setOn(!!current());
        document.addEventListener("fullscreenchange", h);
        document.addEventListener("webkitfullscreenchange", h);
        return () => {
            document.removeEventListener("fullscreenchange", h);
            document.removeEventListener("webkitfullscreenchange", h);
        };
    }, []);
    const toggle = async () => {
        try {
            if (current()) {
                await exit().call(document);
                try {
                    screen.orientation?.unlock?.();
                } catch {
                    /* ignore */
                }
            } else {
                await request(root()).call(root(), { navigationUI: "hide" });
                // on a phone, landscape gives the battlefield the most room (ignored where the browser does not allow it)
                try {
                    await screen.orientation?.lock?.("landscape");
                } catch {
                    /* ignore */
                }
            }
        } catch {
            /* the browser refused: nothing to do */
        }
    };
    return { supported: canFullscreen(), on, toggle };
}
