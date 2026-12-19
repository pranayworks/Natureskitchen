"use client";
import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import * as thermal from "@/lib/thermal";
import { testLines } from "@/lib/receipt";
import { useTr } from "@/components/owner/OwnerShell";

// Connect this phone or computer to a thermal receipt printer. Saved on this device only.
// compact: a one-line bar (KOT screen) that opens the setup when tapped.
export default function PrinterPanel({ compact = false, allowAuto = false }) {
  const tr = useTr();
  const [st, setSt] = useState(null);
  const [open, setOpen] = useState(!compact);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sup, setSup] = useState({});

  useEffect(() => {
    setSup(thermal.support());
    setSt(thermal.status());
    const off = thermal.onChange(setSt);
    if (thermal.saved().kind) thermal.reconnect().then(() => setSt(thermal.status()));
    return off;
  }, []);
  if (!st) return null;

  const run = async (fn, ok) => {
    setBusy(true); setMsg(null);
    try { await fn(); if (ok) setMsg({ ok: true, text: ok }); }
    catch (e) {
      const m = String(e?.message || e);
      setMsg({ ok: false, text: /cancel|chosen|No device selected/i.test(m) ? "No printer picked." : /not a printer|doesn't accept/i.test(m) ? m : "Could not connect. Turn the printer on, keep it close, and try again." });
    }
    setBusy(false); setSt(thermal.status());
  };
  const test = () => run(async () => { if (!(await thermal.printLines(testLines(st.paper)))) throw new Error("Printer not reachable"); }, "Test slip sent. Check the printer.");
  const none = !sup.bluetooth && !sup.usb && !sup.serial;

  const pill = (
    <span className={`prn-pill ${st.connected ? "on" : st.kind ? "away" : ""}`}>
      <Printer size={16} aria-hidden="true" />
      {st.connected ? tr("Printer: {name}", { name: st.name }) : st.kind ? tr("Printer: {name} (tap Reconnect)", { name: st.name }) : tr("No printer connected")}
    </span>
  );

  if (compact && !open) {
    return <button type="button" className="prn-bar" onClick={() => setOpen(true)}>{pill}<span className="ad-muted">{st.connected && st.auto && allowAuto ? tr("New orders print by themselves") : tr("Set up")}</span></button>;
  }
  return (
    <div className="card prn-panel">
      <div className="row" style={{ justifyContent: "space-between", gap: 8 }}>
        <h3 style={{ margin: 0 }}>{tr("Receipt printer")}</h3>
        {compact && <button type="button" className="btn-soft" onClick={() => setOpen(false)}>{tr("Close")}</button>}
      </div>
      {pill}
      {none ? (
        <p className="ad-muted" style={{ margin: 0 }}>{tr("This browser can't talk to printers directly. Use Chrome on an Android phone or a computer. On iPhone, the Print button opens the normal print screen instead.")}</p>
      ) : (
        <>
          <p className="ad-muted" style={{ margin: 0 }}>{tr("Works with 58 mm and 80 mm thermal printers. Bills and KOT slips print straight away, with no print screen. This is saved on this device only.")}</p>
          <div className="row" style={{ gap: 8 }}>
            {sup.bluetooth && <button type="button" className="btn btn-red" disabled={busy} onClick={() => run(() => thermal.connect("bluetooth"), "Printer connected.")}>{tr("Connect Bluetooth printer")}</button>}
            {sup.usb && <button type="button" className="btn-soft" disabled={busy} onClick={() => run(() => thermal.connect("usb"), "Printer connected.")}>{tr("USB printer")}</button>}
            {sup.serial && <button type="button" className="btn-soft" disabled={busy} onClick={() => run(() => thermal.connect("serial"), "Printer connected.")}>USB (serial)</button>}
            {st.kind && !st.connected && <button type="button" className="btn-soft" disabled={busy} onClick={() => run(async () => { if (!(await thermal.reconnect())) throw new Error("x"); }, "Printer connected.")}>{tr("Reconnect")}</button>}
          </div>
          <div className="row" style={{ gap: 14 }}>
            <label className="row" style={{ gap: 6 }}>{tr("Paper")}
              <select value={st.paper} onChange={(e) => thermal.save({ paper: Number(e.target.value) })}>
                <option value={58}>{tr("58 mm (small)")}</option><option value={80}>{tr("80 mm (wide)")}</option>
              </select>
            </label>
            {allowAuto && (
              <label className="row" style={{ gap: 6 }}>
                <input type="checkbox" checked={!!st.auto} onChange={(e) => thermal.save({ auto: e.target.checked })} style={{ width: 20, minHeight: 20 }} />
                {tr("Print new orders by themselves (KOT)")}
              </label>
            )}
          </div>
          {st.kind && (
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="btn-soft" disabled={busy} onClick={test}>{tr("Print test slip")}</button>
              <button type="button" className="btn-soft" disabled={busy} onClick={() => run(thermal.forget, "Printer removed from this device.")}>{tr("Forget printer")}</button>
            </div>
          )}
          <p className="ad-muted" style={{ margin: 0, fontSize: 13 }}>{tr("Tip: Bluetooth printers often show as a name like \"MTP-II\", \"RPP02\" or \"Printer001\". Turn on Bluetooth and location on the phone first.")}</p>
        </>
      )}
      {msg && <p role="status" style={{ margin: 0, color: msg.ok ? "var(--green, #15803d)" : "var(--red, #b91c1c)", fontWeight: 600 }}>{msg.text}</p>}
    </div>
  );
}
