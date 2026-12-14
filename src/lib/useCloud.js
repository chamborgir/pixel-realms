// Cloud save for Pixel Realms: login state + automatic sync of the save object to Supabase.
//
// Rules
//  - The save lives in localStorage as before. When logged in it is also uploaded to table `saves` (one row per user).
//  - Upload: every PUSH_EVERY ms if something changed, when the tab is hidden, and on "SYNC NOW".
//  - On login / app start the cloud row and this device are compared:
//      no cloud row .......................... upload this device
//      same data ............................. nothing to do
//      this device is brand new .............. load the cloud save
//      cloud unchanged since our last sync ... this device is ahead, upload
//      this device unchanged since last sync . the cloud is ahead (other device), load it
//      both changed .......................... ask the player: USE CLOUD or USE THIS DEVICE
//  - Nothing is uploaded until that first comparison is settled, so an empty device can never wipe a cloud save.
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase, cloudEnabled } from "./supabase.js";

const SYNC_KEY = "pixel-realms-sync"; // { uid, savedAt } of the last save this device pushed or pulled
const PUSH_EVERY = 20000;

const strip = (s) => {
    const { savedAt, ...rest } = s || {};
    return JSON.stringify(rest);
}; // compare saves ignoring the timestamp
export const isFresh = (s) =>
    !s ||
    (Object.keys(s.owned || {}).length === 0 &&
        !(s.pulls > 0) &&
        (s.bestWave || 1) <= 1);
const readSync = (uid) => {
    try {
        const v = JSON.parse(localStorage.getItem(SYNC_KEY));
        return v && v.uid === uid ? v : null;
    } catch {
        return null;
    }
};
const writeSync = (uid, savedAt) => {
    try {
        localStorage.setItem(SYNC_KEY, JSON.stringify({ uid, savedAt }));
    } catch {
        /* ignore */
    }
};
const msg = (e) => (e && e.message) || "Something went wrong";

export function useCloud({ save, saveKey, applyRemote }) {
    const [user, setUser] = useState(null);
    const [status, setStatus] = useState(cloudEnabled ? "signedout" : "off"); // off | signedout | syncing | synced | error | paused
    const [lastSync, setLastSync] = useState(null);
    const [conflict, setConflict] = useState(null); // { cloud, local, cloudAt }
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const saveRef = useRef(save);
    saveRef.current = save;
    const applyRef = useRef(applyRemote);
    applyRef.current = applyRemote; // App makes a new function every frame: keep effects independent of it
    const userRef = useRef(null);
    const readyRef = useRef(false); // true once the first comparison is settled
    const lastPushed = useRef("");
    const pushing = useRef(false);
    const syncedUid = useRef(null);

    const localStored = () => {
        try {
            return JSON.parse(localStorage.getItem(saveKey));
        } catch {
            return null;
        }
    };

    const push = useCallback(async (force = false) => {
        const u = userRef.current;
        if (!supabase || !u || !readyRef.current || pushing.current)
            return true;
        const s = saveRef.current;
        const str = strip(s);
        if (!force && str === lastPushed.current) return true;
        pushing.current = true;
        setStatus("syncing");
        const savedAt = Date.now();
        const { error: e } = await supabase
            .from("saves")
            .upsert(
                { user_id: u.id, data: { ...s, savedAt } },
                { onConflict: "user_id" },
            );
        pushing.current = false;
        if (e) {
            setStatus("error");
            setError(msg(e));
            return false;
        }
        lastPushed.current = str;
        writeSync(u.id, savedAt);
        setLastSync(savedAt);
        setStatus("synced");
        setError("");
        return true;
    }, []);

    const initialSync = useCallback(
        async (u) => {
            readyRef.current = false;
            setStatus("syncing");
            setError("");
            const { data: row, error: e } = await supabase
                .from("saves")
                .select("data")
                .eq("user_id", u.id)
                .maybeSingle();
            if (e) {
                setStatus("error");
                setError(msg(e));
                return;
            }
            const local = saveRef.current;
            if (!row) {
                readyRef.current = true;
                await push(true);
                return;
            } // first time on this account: upload this device
            const remote = row.data;
            if (strip(remote) === strip(local)) {
                lastPushed.current = strip(local);
                writeSync(u.id, remote.savedAt || 0);
                readyRef.current = true;
                setLastSync(remote.savedAt || Date.now());
                setStatus("synced");
                return;
            }
            if (isFresh(local)) {
                writeSync(u.id, remote.savedAt || 0);
                applyRef.current(remote);
                return;
            }
            const sync = readSync(u.id);
            const localAt = (localStored() || {}).savedAt || 0;
            if (sync && sync.savedAt === remote.savedAt) {
                readyRef.current = true;
                await push(true);
                return;
            } // cloud untouched: we are ahead
            if (sync && localAt <= sync.savedAt) {
                writeSync(u.id, remote.savedAt || 0);
                applyRef.current(remote);
                return;
            } // we are unchanged: cloud is ahead
            setConflict({ cloud: remote, local, cloudAt: remote.savedAt || 0 });
            setStatus("paused");
        },
        [push],
    );

    // login state
    useEffect(() => {
        if (!supabase) return undefined;
        const handle = (session) => {
            const u = session ? session.user : null;
            userRef.current = u;
            setUser((prev) => (prev && u && prev.id === u.id ? prev : u));
            if (!u) {
                readyRef.current = false;
                syncedUid.current = null;
                setStatus("signedout");
                return;
            }
            if (syncedUid.current === u.id) return; // token refresh, not a new login
            syncedUid.current = u.id;
            initialSync(u);
        };
        supabase.auth.getSession().then(({ data }) => handle(data.session));
        const { data: sub } = supabase.auth.onAuthStateChange(
            (event, session) => {
                if (event !== "TOKEN_REFRESHED")
                    setTimeout(() => handle(session), 0);
            },
        );
        return () => sub.subscription.unsubscribe();
    }, [initialSync]);

    // upload on a timer and when the tab is hidden
    useEffect(() => {
        if (!supabase) return undefined;
        const id = setInterval(() => push(), PUSH_EVERY);
        const vis = () => {
            if (document.visibilityState === "hidden") push();
        };
        document.addEventListener("visibilitychange", vis);
        return () => {
            clearInterval(id);
            document.removeEventListener("visibilitychange", vis);
        };
    }, [push]);

    const run = async (fn) => {
        setBusy(true);
        setError("");
        try {
            return await fn();
        } finally {
            setBusy(false);
        }
    };

    const signIn = (email, password) =>
        run(async () => {
            const { error: e } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            });
            if (e) {
                setError(msg(e));
                return false;
            }
            return true;
        });
    const signUp = (email, password) =>
        run(async () => {
            const { data, error: e } = await supabase.auth.signUp({
                email: email.trim(),
                password,
            });
            if (e) {
                setError(msg(e));
                return false;
            }
            if (!data.session) {
                setError(
                    "Account created. Check your email to confirm it, then log in.",
                );
                return false;
            }
            return true;
        });
    // upload the latest progress, forget this device's copy and reload, so the next player on this device starts clean
    const signOut = (force = false) =>
        run(async () => {
            if (!force && readyRef.current && !(await push())) {
                setError(
                    "Could not upload your latest progress. Try again, or log out anyway.",
                );
                return false;
            }
            await supabase.auth.signOut();
            try {
                localStorage.removeItem(saveKey);
                localStorage.removeItem(SYNC_KEY);
            } catch {
                /* ignore */
            }
            window.location.reload();
            return true;
        });
    const syncNow = () =>
        run(async () => {
            if (!readyRef.current) {
                await initialSync(userRef.current);
                return;
            }
            await push(true);
        });
    const chooseCloud = () => {
        if (!conflict) return;
        writeSync(user.id, conflict.cloudAt);
        applyRef.current(conflict.cloud);
    };
    const chooseLocal = () =>
        run(async () => {
            setConflict(null);
            readyRef.current = true;
            await push(true);
        });
    const deleteCloud = async () => {
        if (supabase && userRef.current)
            await supabase
                .from("saves")
                .delete()
                .eq("user_id", userRef.current.id);
    };

    return {
        enabled: cloudEnabled,
        user,
        status,
        lastSync,
        conflict,
        error,
        busy,
        signIn,
        signUp,
        signOut,
        syncNow,
        chooseCloud,
        chooseLocal,
        deleteCloud,
        clearError: () => setError(""),
    };
}
