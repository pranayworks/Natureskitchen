"use client";
import { useOwner, useShop } from "@/components/owner/useOwner";
import ShopTabs from "@/components/owner/ShopTabs";
import PlanNotice from "@/components/owner/PlanNotice";
import AgreementGate from "@/components/owner/AgreementGate";

// Loads the shop for the signed-in owner, shows the tabs, then renders children(shop, reload).
export default function ShopFrame({ shopId, children }) {
  const user = useOwner();
  const [shop, reload] = useShop(shopId, user);
  if (shop === undefined) return <p className="muted">Loading…</p>;
  if (!shop) return <p>This shop was not found, or it isn't yours.</p>;
  return (
    <AgreementGate shop={shop}>
      <ShopTabs shop={shop} />
      <PlanNotice shop={shop} />
      {children(shop, reload)}
    </AgreementGate>
  );
}
