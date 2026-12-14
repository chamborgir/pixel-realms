// Supabase client. The URL and the ANON key come from .env (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).
// The anon key is meant to be public; the data is protected by Row Level Security (supabase/schema.sql).
// NEVER put the service_role key in this project. Without the two values the game simply runs offline.
import { createClient } from "@supabase/supabase-js";

const URL = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();

export const cloudEnabled = Boolean(URL && KEY);
export const supabase = cloudEnabled
    ? createClient(URL, KEY, {
          auth: {
              persistSession: true,
              autoRefreshToken: true,
              detectSessionInUrl: true,
          },
      })
    : null;
