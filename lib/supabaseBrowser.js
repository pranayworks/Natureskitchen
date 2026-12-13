"use client";
import { createClient } from "@supabase/supabase-js";

// Browser client for shop owners (dashboard). Row level security applies.
// Accepts the key under either name Supabase shows: the classic "anon" key or the newer "publishable" key.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;

export const supabaseConfigured = Boolean(URL && KEY);

let client;
export function supabaseBrowser() {
  if (!supabaseConfigured) {
    throw new Error("Supabase isn't set up for this site: add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel, then redeploy.");
  }
  if (!client) client = createClient(URL, KEY);
  return client;
}
