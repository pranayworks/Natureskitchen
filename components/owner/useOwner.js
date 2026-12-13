"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

// Returns the signed-in shop owner, or sends them to /login.
export function useOwner() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getUser().then(({ data }) => {
      if (data.user) setUser(data.user);
      else router.replace("/login");
    });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      if (!session) router.replace("/login");
    });
    return () => sub.subscription.unsubscribe();
  }, [router]);
  return user;
}

// Loads one shop the owner can see (row level security hides others).
export function useShop(shopId, user) {
  const [shop, setShop] = useState(undefined);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!user) return;
    supabaseBrowser().from("shops").select("*").eq("id", shopId).maybeSingle().then(({ data }) => setShop(data || null));
  }, [shopId, user, version]);
  return [shop, () => setVersion((v) => v + 1)];
}
