"use client";
import { use, useEffect, useState } from "react";
import { useOwner } from "@/components/owner/useOwner";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import * as thermal from "@/lib/thermal";
import { billLines } from "@/lib/receipt";

const money = (n) => Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const when = (t) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

// The customer's bill for one table: restaurant details, items, CGST and SGST, total. Prints on 80 mm or A4.
export default function BillPage({ params }) {
  const { shopId, sessionId } = use(params);
  const user = useOwner();
  const [bill, setBill] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [direct, setDirect] = useState(false);
  useEffect(() => { setDirect(!!thermal.saved().kind && thermal.canDirect()); }, []);

  useEffect(() => {
    if (!user) return;
    supabaseBrowser().rpc("table_bill_data", { p_session: sessionId }).then(({ data, error: e }) => {
      if (e || !data) return setError("This bill was not found, or you don't have access to it.");
      setBill(data);
      if (new URLSearchParams(window.location.search).get("print") === "1") setTimeout(() => window.print(), 400);
    });
  }, [user, sessionId]);

  if (error) return <main className="wrap" style={{ padding: 40 }}><p>{error}</p></main>;
  if (!bill) return <main className="wrap" style={{ padding: 40 }}><p className="muted">Loading bill…</p></main>;
  const gstHalf = Number(bill.gst_percent) / 2;
  return (
    <main className="bill-page">
      <div className="bill-tools no-print">
        <a className="btn btn-soft" href={`/dashboard/${shopId}/tables`}>← Tables</a>
        {direct && <button className="btn btn-red" onClick={async () => setNote((await thermal.printLines(billLines(bill))) ? "Sent to the receipt printer." : "Receipt printer not reachable. Use Print bill, or set up the printer on the Tables or Live orders page.")}>🖨️ Receipt printer</button>}
        <button className={direct ? "btn btn-soft" : "btn btn-red"} onClick={() => window.print()}>Print bill</button>
        {note && <span role="status" style={{ fontWeight: 600 }}>{note}</span>}
      </div>
      <article className="bill" aria-label="Bill">
        <header>
          <h1>{bill.shop.name}</h1>
          {bill.shop.address && <p>{bill.shop.address}</p>}
          {bill.shop.phone && <p>Phone: {bill.shop.phone}</p>}
          {bill.shop.gstin && <p>GSTIN: {bill.shop.gstin}</p>}
          <p className="bill-kind">{Number(bill.gst_percent) > 0 ? "TAX INVOICE" : "BILL"}</p>
        </header>
        <div className="bill-meta">
          <span>Bill No: <strong>{bill.bill_no || "—"}</strong></span>
          <span>Table: <strong>{bill.table}</strong></span>
          <span>Date: {when(bill.billed_at || new Date().toISOString())}</span>
          {bill.guest_name && <span>Guest: {bill.guest_name}{bill.guests ? ` (${bill.guests})` : ""}</span>}
        </div>
        <table>
          <thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead>
          <tbody>
            {bill.items.map((i, k) => <tr key={k}><td>{i.name}</td><td>{i.qty}</td><td>{money(i.price)}</td><td>{money(i.amount)}</td></tr>)}
          </tbody>
        </table>
        <div className="bill-sum">
          <div><span>Item total</span><span>{money(bill.item_total)}</span></div>
          {Number(bill.gst_percent) > 0 && (
            <>
              <div><span>Taxable value{bill.prices_include_gst ? " (prices include GST)" : ""}</span><span>{money(bill.taxable)}</span></div>
              <div><span>CGST @ {gstHalf}%</span><span>{money(bill.cgst)}</span></div>
              <div><span>SGST @ {gstHalf}%</span><span>{money(bill.sgst)}</span></div>
            </>
          )}
          {Number(bill.round_off) !== 0 && <div><span>Round off</span><span>{money(bill.round_off)}</span></div>}
          <div className="bill-grand"><span>TOTAL</span><span>₹{money(bill.total)}</span></div>
          {bill.pay_method && <div><span>Paid by</span><span>{bill.pay_method.toUpperCase()}{bill.paid_at ? ` · ${when(bill.paid_at)}` : ""}</span></div>}
        </div>
        <footer>
          <p>{bill.shop.footer || "Thank you! Visit again."}</p>
          <p className="bill-by">Billing by Paytoken</p>
        </footer>
      </article>
    </main>
  );
}
