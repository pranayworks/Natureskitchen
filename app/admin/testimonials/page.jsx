"use client";
import { useCallback, useEffect, useState } from "react";
import { useOwner } from "@/components/owner/useOwner";
import OwnerHeader from "@/components/owner/OwnerHeader";
import AdminNav from "@/components/admin/AdminNav";
import { supabaseBrowser } from "@/lib/supabaseBrowser";

// Private page for the Paytoken team: add real words from real shop owners (with their
// permission) and choose which ones appear on the website.
export default function TestimonialsAdmin() {
  const user = useOwner();
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [f, setF] = useState({ personName: "", shopName: "", area: "", quote: "", rating: 5, approved: true });
  const [photo, setPhoto] = useState(null);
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

  // Shrinks the photo on the phone (max 480 px, JPEG) so uploads are small and fast.
  const shrink = (file) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 480 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read photo"))), "image/jpeg", 0.85);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => reject(new Error("Could not read photo"));
    img.src = URL.createObjectURL(file);
  });

  const uploadPhoto = async (id, file) => {
    const { data } = await supabaseBrowser().auth.getSession();
    const blob = await shrink(file);
    const r = await fetch(`/api/testimonials/photo?id=${id}`, {
      method: "POST", headers: { "Content-Type": "image/jpeg", Authorization: `Bearer ${data.session?.access_token || ""}` }, body: blob,
    });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Photo upload failed");
  };

  const add = async (e) => {
    e.preventDefault();
    const r = await api("POST", f);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return setMsg(j.error || "Could not save");
    try { if (photo && j.id) await uploadPhoto(j.id, photo); } catch (err) { setMsg(`Saved, but ${err.message}`); load(); return; }
    setF({ personName: "", shopName: "", area: "", quote: "", rating: 5, approved: true });
    setPhoto(null);
    e.target.reset();
    setMsg(f.approved ? "Saved and showing on the website (it can take up to a minute to appear)." : "Saved, hidden. Tap \"Show on website\" when it's ready.");
    load();
  };
  const changePhoto = async (t, file) => {
    if (!file) return;
    try { await uploadPhoto(t.id, file); setMsg("Photo updated."); } catch (err) { setMsg(err.message); }
    load();
  };
  const toggle = async (t) => { await api("PATCH", { id: t.id, approved: !t.approved }); load(); };
  const remove = async (t) => { if (confirm(`Delete the quote from ${t.person_name}?`)) { await api("DELETE", null, `?id=${t.id}`); load(); } };

  if (!user) return <main className="wrap" style={{ padding: 40 }}><p className="muted">Loading…</p></main>;
  return (
    <>
      <OwnerHeader email={user.email} />
      <main className="wrap" style={{ padding: "20px 16px 60px", display: "grid", gap: 16, maxWidth: 820 }}>
        <AdminNav current="/admin/testimonials" />
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h1 style={{ fontSize: 30 }}>Testimonials</h1>
          
        </div>
        <p className="muted" style={{ margin: 0 }}>Use real words from real shop owners, and ask their permission first, including for their photo. A clear face photo at their shop builds the most trust.</p>
        {error && <p className="err">{error}</p>}
        {!error && (
          <form onSubmit={add} className="card mk-form">
            <label>Owner's name<input required minLength={2} maxLength={60} value={f.personName} onChange={set("personName")} /></label>
            <label>Shop name<input required minLength={2} maxLength={80} value={f.shopName} onChange={set("shopName")} /></label>
            <label className="full">Area<input maxLength={60} value={f.area} onChange={set("area")} placeholder="e.g. Ameerpet, Hyderabad" /></label>
            <label>Stars<select value={f.rating} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}</select></label>
            <label>Owner's photo (optional)<input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} /></label>
            <label className="full row" style={{ gap: 8 }}><input type="checkbox" checked={f.approved} onChange={(e) => setF({ ...f, approved: e.target.checked })} style={{ width: 22, minHeight: 22 }} /> Show on the website now</label>
            <label className="full">What they said<textarea required minLength={10} maxLength={400} rows={3} value={f.quote} onChange={set("quote")} /></label>
            {msg && <p className="full muted" role="status" style={{ margin: 0 }}>{msg}</p>}
            <button className="btn-red full">Add testimonial</button>
          </form>
        )}
        {list && list.length === 0 && <p className="card muted">No testimonials yet. Until you add one, the website shows &quot;Be one of the first shops in your area&quot;.</p>}
        {(list || []).map((t) => (
          <div key={t.id} className="card" style={{ display: "grid", gap: 8 }}>
            <div className="row" style={{ flexWrap: "nowrap" }}>
              {t.photo_url ? <img src={t.photo_url} alt="" width={56} height={56} style={{ borderRadius: "50%", objectFit: "cover" }} />
                : <div className="avatar" aria-hidden="true">{t.person_name[0]}</div>}
              <span style={{ color: "#e0a100" }}>{"★".repeat(t.rating || 5)}</span>
            </div>
            <div>“{t.quote}”</div>
            <div className="muted">— {t.person_name}, {t.shop_name}{t.area ? `, ${t.area}` : ""}</div>
            <div className="row">
              <button className={t.approved ? "btn-ok" : "btn-soft"} onClick={() => toggle(t)}>{t.approved ? "✓ Showing on website" : "Show on website"}</button>
              <label className="btn btn-soft" style={{ cursor: "pointer" }}>📷 {t.photo_url ? "Change photo" : "Add photo"}
                <input type="file" accept="image/*" hidden onChange={(e) => changePhoto(t, e.target.files?.[0])} /></label>
              <button className="btn-soft" onClick={() => remove(t)}>Delete</button>
            </div>
          </div>
        ))}
      </main>
    </>
  );
}
