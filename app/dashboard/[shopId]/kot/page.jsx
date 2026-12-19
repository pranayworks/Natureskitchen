"use client";
import { use } from "react";
import ShopFrame from "@/components/owner/ShopFrame";
import KotBoard from "@/components/kot/KotBoard";

export default function KotPage({ params }) {
  const { shopId } = use(params);
  return <ShopFrame shopId={shopId} page="kot">{(shop) => <KotBoard shop={shop} />}</ShopFrame>;
}
