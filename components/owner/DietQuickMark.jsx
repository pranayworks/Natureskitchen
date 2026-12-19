"use client";
import { useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import { guessDiet } from "@/lib/dietGuess";
import DietMark from "@/components/customer/DietMark";
import { useTr } from "@/components/owner/OwnerShell";

const CHOICES = [["veg", "Veg"], ["egg", "Egg"], ["nonveg", "Non-veg"]];

// Items without a veg / non-veg mark. Customers only see the Veg / Non-veg filter once items are marked.
// We pre-fill a guess from the name; the owner checks it and saves all at once.
export default function DietQuickMark({ items, onSaved }) {
  const tr = useTr();
  const unmarked = useMemo(() => items.filter((i) => !i.diet), [items]);
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  if (!unmarked.length || !("diet" in (items[0] || {}))) return null;

  const start = () => { setPick(Object.fromEntries(unmarked.map((i) => [i.id, guessDiet(i.name)]))); setOpen(true); setMsg(""); };
  const save = async () => {
    setBusy(true);
    const sb = supabaseBrowser();
    const groups = {};
    for (const i of unmarked) (groups[pick[i.id]] ||= []).push(i.id);
    let failed = false;
    for (const [diet, ids] of Object.entries(groups)) {
      const { error } = await sb.from("menu_items").update({ diet }).in("id", ids);
      if (error) failed = true;
    }
    setBusy(false);
    if (failed) return setMsg("Some items could not be saved. Please try again.");
    setOpen(false);
    onSaved?.();
  };

  if (!open) {
    return (
      <div className="card diet-quick">
        <div><strong>{tr("{n} items not marked veg or non-veg.", { n: unmarked.length })}</strong>
          <p className="ad-muted" style={{ margin: "2px 0 0" }}>{tr("Customers see the Veg / Non-veg filter after you mark your items.")}</p></div>
        <button type="button" className="btn btn-red" onClick={start}>{tr("Mark all now")}</button>
      </div>
    );
  }
  return (
    <div className="card diet-quick open">
      <strong>{tr("Check each item, then save")}</strong>
      <p className="ad-muted" style={{ margin: 0 }}>{tr("We guessed from the names. Please check carefully: veg customers trust this mark.")}</p>
      <div className="diet-quick-list">
        {unmarked.map((i) => (
          <div key={i.id} className="diet-quick-row">
            <span className="row" style={{ gap: 8 }}><DietMark diet={pick[i.id]} />{i.name}</span>
            <div className="diet-quick-pick" role="group" aria-label={`Veg or non-veg for ${i.name}`}>
              {CHOICES.map(([v, label]) => <button key={v} type="button" aria-pressed={pick[i.id] === v} onClick={() => setPick({ ...pick, [i.id]: v })}>{label}</button>)}
            </div>
          </div>
        ))}
      </div>
      <div className="row" style={{ gap: 8 }}>
        <button type="button" className="btn btn-red" disabled={busy} onClick={save}>{busy ? tr("Saving…") : tr("Save {n} items", { n: unmarked.length })}</button>
        <button type="button" className="btn-soft" disabled={busy} onClick={() => setOpen(false)}>{tr("Cancel")}</button>
      </div>
      {msg && <p role="alert" style={{ margin: 0, color: "#b91c1c", fontWeight: 600 }}>{msg}</p>}
    </div>
  );
}
