"use client";
import { useCallback, useEffect, useState } from "react";
import { useOwner } from "@/components/owner/useOwner";
import OwnerHeader from "@/components/owner/OwnerHeader";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

// Private page for the Paytoken team: add real words from real shop owners (with their
// permission) and choose which ones appear on the website.
export default function TestimonialsAdmin() {
  const user = useOwner();
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [f, setF] = useState({ personName: "", shopName: "", area: "", quote: "" });
  const [msg, setMsg] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const api = useCallback(async (method, body, query = "") => {
    const { data } = await supabaseBrowser().auth.getSession();
    return fetch(`/api/testimonials${query}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token || ""}` },
      body: body ? JSON.stringify(body) : undefined,
    });
  }, []);

  const load = useCallback(async () => {
    const r = await api("GET");
    if (r.status === 403) return setError("This page is only for the Paytoken team.");
    if (!r.ok) return setError("Could not load.");
    setList((await r.json()).testimonials);
  }, [api]);
  useEffect(() => { if (user) load(); }, [user, load]);

  const add = async (e) => {
    e.preventDefault();
    const r = await api("POST", f);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(j.error || "Could not save");
    setF({ personName: "", shopName: "", area: "", quote: "" });
    setMsg("Saved. Turn on \"Show on website\" when it's ready.");
    load();
  };
  const toggle = async (t) => { await api("PATCH", { id: t.id, approved: !t.approved }); load(); };
  const remove = async (t) => { if (confirm(`Delete the quote from ${t.person_name}?`)) { await api("DELETE", null, `?id=${t.id}`); load(); } };

  if (!user) return <main className="wrap" style={{ padding: 40 }}><p className="muted">Loading…</p></main>;
  return (
    <>
      <OwnerHeader email={user.email} />
      <main className="wrap" style={{ padding: "24px 16px 60px", display: "grid", gap: 16, maxWidth: 820 }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h1 style={{ fontSize: 30 }}>Testimonials</h1>
          <a href="/admin/leads" className="btn btn-soft">← Demo requests</a>
        </div>
        <p className="muted" style={{ margin: 0 }}>Use real words from real shop owners, and ask their permission first. Customers trust real names and areas.</p>
        {error && <p className="err">{error}</p>}
        {!error && (
          <form onSubmit={add} className="card mk-form">
            <label>Owner's name<input required minLength={2} maxLength={60} value={f.personName} onChange={set("personName")} /></label>
            <label>Shop name<input required minLength={2} maxLength={80} value={f.shopName} onChange={set("shopName")} /></label>
            <label className="full">Area<input maxLength={60} value={f.area} onChange={set("area")} placeholder="e.g. Ameerpet, Hyderabad" /></label>
            <label className="full">What they said<textarea required minLength={10} maxLength={400} rows={3} value={f.quote} onChange={set("quote")} /></label>
            {msg && <p className="full muted" role="status" style={{ margin: 0 }}>{msg}</p>}
            <button className="btn-red full">Add testimonial</button>
          </form>
        )}
        {list && list.length === 0 && <p className="card muted">No testimonials yet. Until you add one, the website shows &quot;Be one of the first shops in your area&quot;.</p>}
        {(list || []).map((t) => (
          <div key={t.id} className="card" style={{ display: "grid", gap: 8 }}>
            <div>“{t.quote}”</div>
            <div className="muted">— {t.person_name}, {t.shop_name}{t.area ? `, ${t.area}` : ""}</div>
            <div className="row">
              <button className={t.approved ? "btn-ok" : "btn-soft"} onClick={() => toggle(t)}>{t.approved ? "✓ Showing on website" : "Show on website"}</button>
              <button className="btn-soft" onClick={() => remove(t)}>Delete</button>
            </div>
          </div>
        ))}
      </main>
    </>
  );
}
