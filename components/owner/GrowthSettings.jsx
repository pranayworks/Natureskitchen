"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

// Owner settings: the cart suggestion and the Google review link.
export default function GrowthSettings({ shop, items, onChange }) {
  const [url, setUrl] = useState(shop.google_review_url || "");
  const [msg, setMsg] = useState("");
  const choices = items.filter((i) => i.available && !i.counter_only && i.price > 0);

  const save = async (patch, okText) => {
    const { error } = await supabaseBrowser().from("shops").update(patch).eq("id", shop.id);
    setMsg(error ? (error.message.includes("google_review_url") ? "The review link must start with https://" : error.message) : okText);
    if (!error) onChange();
  };

  return (
    <div className="card" style={{ display: "grid", gap: 14 }}>
      <label style={{ display: "grid", gap: 4 }}>
        <strong>Cart suggestion</strong>
        <span className="muted" style={{ fontSize: 14 }}>Shown in every cart before paying, e.g. &quot;Add Osmania biscuit for ₹10?&quot;</span>
        <select value={shop.upsell_item_id || ""} onChange={(e) => save({ upsell_item_id: e.target.value || null }, "Cart suggestion saved.")}>
          <option value="">Automatic (cheapest snack)</option>
          {choices.map((i) => <option key={i.id} value={i.id}>{i.name} · ₹{i.price}</option>)}
        </select>
      </label>
      <form onSubmit={(e) => { e.preventDefault(); save({ google_review_url: url.trim() || null }, "Google review link saved."); }} style={{ display: "grid", gap: 4 }}>
        <strong>Google review link</strong>
        <span className="muted" style={{ fontSize: 14 }}>
          Happy customers (👍) are asked to rate you here. Get it from Google Maps → your shop → &quot;Ask for reviews&quot; / Share review form.
        </span>
        <div className="row">
          <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://g.page/r/…/review" style={{ flex: "1 1 240px" }} />
          <button className="btn-red">Save</button>
        </div>
      </form>
      <label className="row" style={{ gap: 10, alignItems: "flex-start", flexWrap: "nowrap" }}>
        <input type="checkbox" checked={!!shop.show_on_website} style={{ minHeight: 24, width: 24, flex: "none" }}
          onChange={(e) => save({ show_on_website: e.target.checked }, e.target.checked ? "Your shop name will show on the Paytoken website. Settings saved." : "Hidden from the Paytoken website. Settings saved.")} />
        <span><strong>Show my shop on the Paytoken website</strong><br /><span className="muted" style={{ fontSize: 14 }}>Only your shop name appears, in the &quot;Shops collecting with Paytoken&quot; list. Turn off anytime.</span></span>
      </label>
      {msg && <p role="status" className={msg.endsWith("saved.") ? "okmsg" : "err"} style={{ margin: 0 }}>{msg}</p>}
    </div>
  );
}
