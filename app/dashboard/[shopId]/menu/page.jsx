"use client";
import { use } from "react";
import ShopFrame from "@/components/owner/ShopFrame";
import MenuEditor from "@/components/owner/MenuEditor";

export default function MenuPage({ params }) {
  const { shopId } = use(params);
  return <ShopFrame shopId={shopId} page="menu">{(shop, reload) => <MenuEditor shop={shop} onShopChange={reload} />}</ShopFrame>;
}
