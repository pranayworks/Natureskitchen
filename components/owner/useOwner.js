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
    const sb = supabaseBrowser();
    sb.from("shops").select("*").eq("id", shopId).maybeSingle().then(async ({ data }) => {
      if (!data) return setShop(null);
      // Owner, or a staff member with a role (manager, cashier, waiter, kitchen).
      let role = "owner";
      if (data.owner_id !== user.id) {
        const { data: m } = await sb.from("shop_members").select("role").eq("shop_id", shopId).eq("user_id", user.id).maybeSingle();
        role = m?.role || "none";
      }
      setShop({ ...data, role });
    });
  }, [shopId, user, version]);
  return [shop, () => setVersion((v) => v + 1)];
}
