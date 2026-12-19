"use client";
import { useState } from "react";
import Sheet from "@/components/customer/Sheet";
import { optionsFor, cleanNotes, SPICE_LEVELS } from "@/lib/options";
import { rupees } from "@/lib/format";

// "How do you like it?": the choices that fit this item (tea, juice, tiffin, cake), and quantity.
export default function CustomizeSheet({ item, t, noteLabel, onAdd, onClose }) {
  const [notes, setNotes] = useState(item.spice ? ["Medium spicy"] : []);
  const [qty, setQty] = useState(1);
  const all = optionsFor(item.enCat ?? item.category, item.en ?? item.name, !!item.spice);
  const options = all.filter((n) => !SPICE_LEVELS.includes(n));
  const toggle = (n) => setNotes((cur) => cleanNotes(cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n], all));
  const setSpice = (n) => setNotes((cur) => cleanNotes([...cur.filter((x) => !SPICE_LEVELS.includes(x) && x !== "Less spicy"), n], all));

  return (
    <Sheet title={item.name} onClose={onClose} closeLabel={t.close}>
      {item.photo_url && <img className="sheet-photo" src={item.photo_url} alt={item.name} decoding="async" />}
      {item.description && <p className="muted" style={{ margin: "0 0 12px" }}>{item.description}</p>}
      {item.spice && (
        <fieldset className="spice-pick">
          <legend>{t.spiceLevel}</legend>
          {SPICE_LEVELS.map((n, i) => (
            <label key={n} className={notes.includes(n) ? "on" : ""}>
              <input type="radio" name="spice" checked={notes.includes(n)} onChange={() => setSpice(n)} />
              <span aria-hidden="true">{"🌶".repeat(i + 1)}</span> {noteLabel(n)}
            </label>
          ))}
        </fieldset>
      )}
      {options.filter((n) => !(item.spice && n === "Less spicy")).length > 0 && (
        <>
          <p style={{ margin: "0 0 10px", fontWeight: 600 }}>{t.customise}</p>
          <div className="row" style={{ gap: 8, marginBottom: 18 }}>
            {options.filter((n) => !(item.spice && n === "Less spicy")).map((n) => (
              <button key={n} className="note-chip" aria-pressed={notes.includes(n)} onClick={() => toggle(n)}>{noteLabel(n)}</button>
            ))}
          </div>
        </>
      )}
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 18 }}>
        <span style={{ fontWeight: 600 }}>{t.qty}</span>
        <div className="row" style={{ gap: 10 }}>
          <button className="btn-soft" style={{ width: 44, padding: 0, fontSize: 22 }} onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={t.less}>−</button>
          <span style={{ minWidth: 24, textAlign: "center", fontWeight: 800, fontSize: 20 }}>{qty}</span>
          <button className="btn-soft" style={{ width: 44, padding: 0, fontSize: 22 }} onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label={t.more}>+</button>
        </div>
      </div>
      <button className="btn-red" style={{ width: "100%", minHeight: 50, fontSize: 17 }} onClick={() => onAdd(notes, qty)}>
        {t.addToCart(rupees(qty * item.price))}
      </button>
    </Sheet>
  );
}
