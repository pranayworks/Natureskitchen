"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { indiaTime } from "@/lib/format";
import { playChime } from "@/lib/kotAlert";
import { useTr } from "@/components/owner/OwnerShell";

const WHAT = { waiter: "needs a waiter", water: "wants water", bill: "wants the bill" };
const ICON = { waiter: "🙋", water: "💧", bill: "🧾" };

// "Table 5 is calling" on the KOT screen: rings until staff tap Done.
// Calls older than 30 minutes drop off by themselves.
export default function WaiterCalls({ shopId }) {
  const tr = useTr();
  const [calls, setCalls] = useState([]);
  const [busy, setBusy] = useState("");
  const known = useRef(null);

  const load = useCallback(async () => {
    const since = new Date(Date.now() - 30 * 60000).toISOString();
    const { data, error } = await supabaseBrowser().from("waiter_calls").select("id, table_no, reason, created_at")
      .eq("shop_id", shopId).is("attended_at", null).gte("created_at", since).order("created_at");
    if (error) return; // database update not run yet: no calls panel
    const list = data || [];
    if (known.current && list.some((c) => !known.current.has(c.id))) playChime();
    known.current = new Set(list.map((c) => c.id));
    setCalls(list);
  }, [shopId]);

  useEffect(() => {
    load();
    const sb = supabaseBrowser();
    const channel = sb.channel(`calls-${shopId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "waiter_calls", filter: `shop_id=eq.${shopId}` }, load)
      .subscribe();
    const poll = setInterval(load, 10000); // backup if the live connection drops
    return () => { sb.removeChannel(channel); clearInterval(poll); };
  }, [shopId, load]);

  // Keep ringing every 20 seconds while a call is open.
  useEffect(() => {
    if (!calls.length) return undefined;
    const id = setInterval(playChime, 20000);
    return () => clearInterval(id);
  }, [calls.length]);

  const done = async (c) => {
    setBusy(c.id);
    await supabaseBrowser().rpc("attend_waiter_call", { p_call_id: c.id });
    setBusy("");
    load();
  };

  if (!calls.length) return null;
  return (
    <div className="waiter-calls" role="alert">
      {calls.map((c) => (
        <div key={c.id} className="waiter-call">
          <span>{ICON[c.reason] || "🙋"} {tr("Table {n}", { n: c.table_no })} {tr(WHAT[c.reason] || WHAT.waiter)}<small>{tr("Called at {time}", { time: indiaTime(c.created_at) })}</small></span>
          <button disabled={busy === c.id} onClick={() => done(c)}>{tr("Done ✓")}</button>
        </div>
      ))}
    </div>
  );
}
