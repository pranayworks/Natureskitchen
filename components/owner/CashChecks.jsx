"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { rupees } from "@/lib/format";
import { useTr } from "@/components/owner/OwnerShell";

const when = (t) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// The owner's list of closing cash counts: who counted, what should have been there, short or extra.
export default function CashChecks({ shop, limit = 30, compact = false }) {
  const tr = useTr();
  const [rows, setRows] = useState(null);
  useEffect(() => {
    supabaseBrowser().from("cash_tallies").select("id, day, opening, counted, expected_sales, difference, note, by_name, by_role, created_at")
      .eq("shop_id", shop.id).order("created_at", { ascending: false }).limit(limit)
      .then(({ data, error }) => setRows(error ? [] : data || []));
  }, [shop.id, limit]);
  if (!rows) return null;
  const shortTotal = rows.filter((r) => r.difference < 0).reduce((s, r) => s - r.difference, 0);
  return (
    <div className="card" style={{ display: "grid", gap: 10 }}>
      <h3 style={{ margin: 0 }}>{tr("Cash checks")}</h3>
      {rows.length === 0 ? (
        <p className="ad-muted" style={{ margin: 0 }}>{tr("No cash counts yet. At closing, the cashier taps \"Count cash\" on the Live orders page.")}</p>
      ) : (
        <>
          {!compact && shortTotal > 0 && <p style={{ margin: 0, fontWeight: 700, color: "#b91c1c" }}>{tr("Short {amt} in total across these counts.", { amt: rupees(shortTotal) })}</p>}
          <ul className="cash-list">
            {rows.map((r) => (
              <li key={r.id}>
                <span><strong>{when(r.created_at)}</strong>{r.by_name ? ` · ${r.by_name}${r.by_role ? ` (${r.by_role})` : ""}` : ""}
                  <br /><span className="ad-muted" style={{ fontSize: 13 }}>{tr("Should be {exp} · counted {got}", { exp: rupees(r.opening + r.expected_sales), got: rupees(r.counted) })}{r.note ? ` · ${r.note}` : ""}</span></span>
                <span className={`cash-tag ${r.difference < 0 ? "short" : r.difference > 0 ? "extra" : "ok"}`}>{r.difference < 0 ? tr("{amt} short", { amt: rupees(-r.difference) }) : r.difference > 0 ? tr("{amt} extra", { amt: rupees(r.difference) }) : tr("Matches")}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
