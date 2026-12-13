"use client";
import { useState } from "react";
import Sheet from "@/components/customer/Sheet";
import { optionsFor, cleanNotes } from "@/lib/options";
import { rupees } from "@/lib/format";

// "How do you like it?": the choices that fit this item (tea, juice, tiffin, cake), and quantity.
export default function CustomizeSheet({ item, t, noteLabel, onAdd, onClose }) {
  const [notes, setNotes] = useState([]);
  const [qty, setQty] = useState(1);
  const options = optionsFor(item.enCat ?? item.category, item.en ?? item.name);
  const toggle = (n) => setNotes((cur) => cleanNotes(cur.includes(n) ? cur.filter((x) => x !== n) : [...cur, n], options));

  return (
    <Sheet title={item.name} onClose={onClose} closeLabel={t.close}>
      <p style={{ margin: "0 0 10px", fontWeight: 600 }}>{t.customise}</p>
      <div className="row" style={{ gap: 8, marginBottom: 18 }}>
        {options.map((n) => (
          <button key={n} className="note-chip" aria-pressed={notes.includes(n)} onClick={() => toggle(n)}>{noteLabel(n)}</button>
        ))}
      </div>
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
