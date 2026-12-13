"use client";
import { createClient } from "@supabase/supabase-js";

// Browser client for shop owners (dashboard). Row level security applies.
let client;
export function supabaseBrowser() {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  }
  return client;
}
